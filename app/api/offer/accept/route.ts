import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { financingOffers, invoices } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { executeSettlement } from '@/services/settlement'
import { checkRateLimit, settlementRateLimiter } from '@/lib/ratelimit'

export async function POST(req: NextRequest) {
  // 1. Guard via settlement limiter
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(settlementRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const body = await req.json()
    const { offerId } = body

    if (!offerId) {
      return NextResponse.json({ error: 'Missing financing offer ID.' }, { status: 400 })
    }

    // 2. Fetch offer and invoice to verify counterparty references
    const offer = await db.query.financingOffers.findFirst({
      where: eq(financingOffers.id, offerId)
    })

    if (!offer) {
      return NextResponse.json({ error: 'Offer not found.' }, { status: 404 })
    }

    const invoice = await db.query.invoices.findFirst({
      where: eq(invoices.id, offer.invoiceId)
    })

    if (!invoice) {
      return NextResponse.json({ error: 'Associated invoice not found.' }, { status: 404 })
    }

    // 3. Delegate to settlement engine (acquires Redis distributed lock internally)
    const result = await executeSettlement({
      invoiceId: invoice.id,
      offerId: offer.id,
      borrowerId: invoice.borrowerId,
      lenderId: offer.lenderId
    })

    return NextResponse.json(result)

  } catch (err: any) {
    console.error('Accept offer API error:', err)
    return NextResponse.json({ error: err.message || 'Failed to accept offer.' }, { status: 500 })
  }
}
