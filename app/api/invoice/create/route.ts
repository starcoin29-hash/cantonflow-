import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { invoices } from '@/db/schema'
import { redis } from '@/lib/redis'
import { checkRateLimit, generalRateLimiter } from '@/lib/ratelimit'
import { invalidateBorrowerCache } from '@/services/cache'
import { nanoid } from 'nanoid'

export async function POST(req: NextRequest) {
  // 1. Rate Limiting Guard
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(generalRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests. Peak network load protection active.' }, { status: 429 })
  }

  try {
    const body = await req.json()
    const { borrowerId, amount, currency, dueDate, encryptedCounterpartyData } = body

    if (!borrowerId || !amount || !dueDate || !encryptedCounterpartyData) {
      return NextResponse.json({ error: 'Missing mandatory invoice asset fields.' }, { status: 400 })
    }

    const invoiceId = `inv-${nanoid(6)}`

    // 2. Persist to Drizzle SQL DB
    await db.insert(invoices).values({
      id: invoiceId,
      borrowerId,
      amount: parseFloat(amount),
      currency: currency || 'USD',
      dueDate,
      encryptedCounterpartyData,
      status: 'SCORING', // Immediately set state to scoring
      views: 0,
    })

    // 3. Push AI scoring task to Upstash Redis List Queue
    const queuePayload = JSON.stringify({
      invoiceId,
      borrowerId,
      amount,
      currency,
      dueDate,
      encryptedCounterpartyData,
      timestamp: Date.now()
    })

    await redis.lpush('queue:ai-scoring', queuePayload)

    // 4. Invalidate borrower lists cache
    await invalidateBorrowerCache(borrowerId)

    return NextResponse.json({
      success: true,
      invoiceId,
      message: 'Invoice asset encrypted & stored. Underwriting queued successfully.'
    })

  } catch (err) {
    console.error('Invoice creation API error:', err)
    return NextResponse.json({ error: 'Internal secure ledger error.' }, { status: 500 })
  }
}
