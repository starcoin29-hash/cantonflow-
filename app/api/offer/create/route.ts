import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/db'
import { financingOffers } from '@/db/schema'
import { checkRateLimit, generalRateLimiter } from '@/lib/ratelimit'
import { invalidateLenderCache } from '@/services/cache'
import { redis } from '@/lib/redis'
import { nanoid } from 'nanoid'

export async function POST(req: NextRequest) {
  // 1. Rate Limiting Guard
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(generalRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const body = await req.json()
    const { invoiceId, lenderId, amountOffered, interestRate } = body

    if (!invoiceId || !lenderId || !amountOffered || !interestRate) {
      return NextResponse.json({ error: 'Missing active bid fields.' }, { status: 400 })
    }

    const offerId = `off-${nanoid(6)}`

    // 2. Insert offer to Drizzle SQL DB
    await db.insert(financingOffers).values({
      id: offerId,
      invoiceId,
      lenderId,
      amountOffered: parseFloat(amountOffered),
      interestRate: parseFloat(interestRate),
      status: 'PENDING',
    })

    // 3. Purge cached offers list & lender dashboards
    await redis.del(`offers:invoice:${invoiceId}`)
    await redis.del(`invoice:${invoiceId}`) // bust invoice cache so bidder sees their new bid
    await invalidateLenderCache(lenderId)

    return NextResponse.json({
      success: true,
      offerId,
      message: 'Financing bid successfully registered and indexed.'
    })

  } catch (err) {
    console.error('Create offer API error:', err)
    return NextResponse.json({ error: 'Failed to submit credit bid.' }, { status: 500 })
  }
}
