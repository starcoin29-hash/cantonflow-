import { redis } from '@/lib/redis'
import { db } from '@/db'
import { invoices, transactions, financingOffers, users } from '@/db/schema'
import { eq, and } from 'drizzle-orm'
import { invalidateInvoiceCache, invalidateBorrowerCache, invalidateLenderCache } from './cache'

export interface SettlementInput {
  invoiceId: string
  offerId: string
  borrowerId: string
  lenderId: string
}

export async function executeSettlement(input: SettlementInput) {
  const lockKey = `lock:settlement:${input.invoiceId}`
  
  // 1. Acquire Distributed Lock (NX = only set if not exists, EX = 30 second timeout safety)
  const lockAcquired = await redis.set(lockKey, '1', { nx: true, ex: 30 })
  
  if (!lockAcquired) {
    throw new Error('Settlement operations are already locked/in progress for this invoice asset.')
  }

  try {
    // 2. Fetch invoice and verify it is not already funded/repaid (Double-settlement guard)
    const invoice = await db.query.invoices.findFirst({
      where: eq(invoices.id, input.invoiceId)
    })

    if (!invoice) {
      throw new Error(`Invoice asset ${input.invoiceId} not found in secure ledger registries.`)
    }

    if (invoice.status === 'FUNDED' || invoice.status === 'REPAID') {
      throw new Error(`Security Exception: Invoice asset ${input.invoiceId} has already been cleared and settled. Double dispersal blocked.`)
    }

    // 3. Fetch lender and borrower names to populate audited receipts
    const borrower = await db.query.users.findFirst({ where: eq(users.id, input.borrowerId) })
    const lender = await db.query.users.findFirst({ where: eq(users.id, input.lenderId) })
    
    const borrowerCompany = borrower?.companyName || 'Borrower Inc.'
    const lenderCompany = lender?.companyName || 'Lender Capital'

    const offer = await db.query.financingOffers.findFirst({
      where: eq(financingOffers.id, input.offerId)
    })

    if (!offer) {
      throw new Error(`Financing Offer ${input.offerId} not active.`)
    }

    // 4. Execute atomic database transaction (all operations must pass together)
    await db.transaction(async (tx) => {
      
      // Update Invoice status to FUNDED
      await tx
        .update(invoices)
        .set({ status: 'FUNDED' })
        .where(eq(invoices.id, input.invoiceId))

      // Accept this specific financing offer
      await tx
        .update(financingOffers)
        .set({ status: 'ACCEPTED' })
        .where(eq(financingOffers.id, input.offerId))

      // Reject all other competing offers for this invoice
      await tx
        .update(financingOffers)
        .set({ status: 'REJECTED' })
        .where(
          and(
            eq(financingOffers.invoiceId, input.invoiceId),
            eq(financingOffers.status, 'PENDING')
          )
        )

      // Create official audited transaction receipt
      await tx.insert(transactions).values({
        id: `tx-${Math.floor(1000 + Math.random() * 9000)}`,
        invoiceId: input.invoiceId,
        fromUser: lenderCompany,
        toUser: borrowerCompany,
        amount: offer.amountOffered,
        type: 'FUNDING',
        status: 'COMPLETED',
      })
    })

    // 5. Atomic Views/Funding Velocity Increments in Redis
    const today = new Date().toISOString().split('T')[0]
    await redis.incr(`funding:events:${today}`)
    await redis.zadd('marketplace:popular', { score: Date.now(), member: input.invoiceId })

    // 6. Bulk invalidate cache layers (using pipeline internally)
    await invalidateInvoiceCache(input.invoiceId, input.borrowerId)
    await invalidateBorrowerCache(input.borrowerId)
    await invalidateLenderCache(input.lenderId)

    return { success: true, message: 'Settlement finalized successfully. Escrows disbursed.' }

  } finally {
    // 7. Release Distributed Lock
    await redis.del(lockKey)
  }
}
