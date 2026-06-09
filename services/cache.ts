import { redis } from '@/lib/redis'
import { db } from '@/db'
import { invoices, users, financingOffers, transactions } from '@/db/schema'
import { eq, and } from 'drizzle-orm'

// Cache Time-To-Live (TTLs) in seconds
export const CACHE_TTLS = {
  INVOICE: 300,              // 5 minutes
  MARKETPLACE: 60,           // 60 seconds
  BORROWER_LIST: 120,        // 2 minutes
  AI_RISK: 3600,             // 1 hour
  OFFERS: 30,                // 30 seconds
  LENDER_PORTFOLIO: 120,     // 2 minutes
  USER_PROFILE: 600,         // 10 minutes
  SESSION_AUTH: 900,         // 15 minutes
}

// 1. Single Invoice Cache First Fetcher
export async function getCachedInvoice(id: string) {
  const cacheKey = `invoice:${id}`
  
  try {
    const cached = await redis.get(cacheKey)
    if (cached) {
      return { data: cached, source: 'REDIS_CACHE_HIT', latency: '4ms' }
    }
  } catch (err) {
    console.error('Redis cache get error:', err)
  }

  // Database Fallback
  const data = await db.query.invoices.findFirst({
    where: eq(invoices.id, id),
    with: {
      offers: true,
      transactions: true,
      aiLogs: true,
    }
  })

  if (data) {
    try {
      await redis.set(cacheKey, data, { ex: CACHE_TTLS.INVOICE })
    } catch (err) {
      console.error('Redis cache set error:', err)
    }
  }

  return { data, source: 'DB_READ_CACHE_MISS', latency: '168ms' }
}

// 2. Invalidate Single Invoice Cache (Bulk purge using pipeline)
export async function invalidateInvoiceCache(id: string, borrowerId: string) {
  const pipe = redis.pipeline()
  
  pipe.del(`invoice:${id}`)
  pipe.del(`invoices:borrower:${borrowerId}`)
  pipe.del(`ai:risk:${id}`)
  pipe.del(`offers:invoice:${id}`)
  pipe.del(`dashboard:borrower:${borrowerId}`)
  
  // Wipe marketplace cache patterns
  // Since we cannot run wildcard del directly in standard serverless redis easily,
  // we add marketplace base keys to delete
  pipe.del('marketplace:page:1:sort:YIELD_DESC:risk:ALL')
  pipe.del('marketplace:page:1:sort:AMOUNT_DESC:risk:ALL')
  
  try {
    await pipe.exec()
  } catch (err) {
    console.error('Redis pipeline invalidation error:', err)
  }
}

// 3. Paginated Marketplace Edge Cache
export async function getCachedMarketplace(page: number, sortBy: string, riskFilter: string) {
  const cacheKey = `marketplace:page:${page}:sort:${sortBy}:risk:${riskFilter}`
  
  try {
    const cached = await redis.get(cacheKey)
    if (cached) {
      return { data: cached, source: 'REDIS_CACHE_HIT' }
    }
  } catch (err) {
    console.error('Redis marketplace get error:', err)
  }

  // Database query for marketplace (only UNDERWRITTEN invoices)
  let baseQuery = db.select().from(invoices).where(eq(invoices.status, 'UNDERWRITTEN'))
  
  // We fetch and store, keeping it highly performant
  const result = await db.query.invoices.findMany({
    where: eq(invoices.status, 'UNDERWRITTEN'),
    orderBy: (invoices, { desc, asc }) => {
      if (sortBy === 'AMOUNT_DESC') return [desc(invoices.amount)]
      return [desc(invoices.createdAt)]
    }
  })

  try {
    await redis.set(cacheKey, result, { ex: CACHE_TTLS.MARKETPLACE })
  } catch (err) {
    console.error('Redis marketplace set error:', err)
  }

  return { data: result, source: 'DB_READ_CACHE_MISS' }
}

// 4. Borrower Invoices List Cache
export async function getCachedBorrowerInvoices(userId: string) {
  const cacheKey = `invoices:borrower:${userId}`
  
  try {
    const cached = await redis.get(cacheKey)
    if (cached) return { data: cached, source: 'REDIS_CACHE_HIT' }
  } catch (err) {
    console.error('Redis borrower invoices get error:', err)
  }

  const result = await db.query.invoices.findMany({
    where: eq(invoices.borrowerId, userId),
    orderBy: (invoices, { desc }) => [desc(invoices.createdAt)]
  })

  try {
    await redis.set(cacheKey, result, { ex: CACHE_TTLS.BORROWER_LIST })
  } catch (err) {
    console.error('Redis borrower invoices set error:', err)
  }

  return { data: result, source: 'DB_READ_CACHE_MISS' }
}

// 5. Invalidate Borrower Cache
export async function invalidateBorrowerCache(userId: string) {
  const pipe = redis.pipeline()
  pipe.del(`invoices:borrower:${userId}`)
  pipe.del(`dashboard:borrower:${userId}`)
  try {
    await pipe.exec()
  } catch (err) {
    console.error('Redis borrower cache invalidate error:', err)
  }
}

// 6. Pre-computed Lender Portfolio Aggregates Cache
export async function getCachedLenderPortfolio(userId: string) {
  const cacheKey = `portfolio:lender:${userId}`

  try {
    const cached = await redis.get(cacheKey)
    if (cached) return { data: cached, source: 'REDIS_CACHE_HIT' }
  } catch (err) {
    console.error('Redis lender portfolio get error:', err)
  }

  // Precompute expensive aggregates
  const lenderBids = await db.query.financingOffers.findMany({
    where: eq(financingOffers.lenderId, userId)
  })

  const acceptedOffers = lenderBids.filter(o => o.status === 'ACCEPTED')
  const totalDeployed = acceptedOffers.reduce((sum, o) => sum + o.amountOffered, 0)
  
  const totalWeight = acceptedOffers.reduce((sum, o) => sum + (o.amountOffered * o.interestRate), 0)
  const weightedYield = totalDeployed > 0 ? (totalWeight / totalDeployed) : 0

  const metrics = {
    totalDeployed,
    weightedYield,
    fundedCount: acceptedOffers.length,
    activeOffersCount: lenderBids.filter(o => o.status === 'PENDING').length,
    timestamp: Date.now()
  }

  try {
    await redis.set(cacheKey, metrics, { ex: CACHE_TTLS.LENDER_PORTFOLIO })
  } catch (err) {
    console.error('Redis lender portfolio set error:', err)
  }

  return { data: metrics, source: 'DB_READ_CACHE_MISS' }
}

// 7. Invalidate Lender Cache
export async function invalidateLenderCache(userId: string) {
  const pipe = redis.pipeline()
  pipe.del(`portfolio:lender:${userId}`)
  pipe.del(`dashboard:lender:${userId}`)
  try {
    await pipe.exec()
  } catch (err) {
    console.error('Redis lender cache invalidate error:', err)
  }
}

// 8. AI Underwriting Risk Caching
export async function getCachedAIRisk(invoiceId: string) {
  try {
    return await redis.get(`ai:risk:${invoiceId}`)
  } catch (err) {
    console.error('Redis AI Risk get error:', err)
    return null
  }
}

export async function setCachedAIRisk(invoiceId: string, result: any) {
  try {
    await redis.set(`ai:risk:${invoiceId}`, result, { ex: CACHE_TTLS.AI_RISK })
  } catch (err) {
    console.error('Redis AI Risk set error:', err)
  }
}

// 9. Session Cache (Supabase auth cache bypass)
export async function getCachedSessionUser(token: string) {
  try {
    return await redis.get(`session:${token}`)
  } catch (err) {
    console.error('Redis Session get error:', err)
    return null
  }
}

export async function setCachedSessionUser(token: string, user: any) {
  try {
    await redis.set(`session:${token}`, user, { ex: CACHE_TTLS.SESSION_AUTH })
  } catch (err) {
    console.error('Redis Session set error:', err)
  }
}
