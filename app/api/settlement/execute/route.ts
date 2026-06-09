import { NextRequest, NextResponse } from 'next/server'
import { executeSettlement } from '@/services/settlement'
import { checkRateLimit, settlementRateLimiter } from '@/lib/ratelimit'

export async function POST(req: NextRequest) {
  // 1. Settlement Rate Limiting Guard (10 requests / 10s)
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(settlementRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({
      error: 'Settlement clearing capacity reached. Peak validation logs propagating. Please wait 10 seconds.'
    }, { status: 429 })
  }

  try {
    const body = await req.json()
    const { invoiceId, offerId, borrowerId, lenderId } = body

    if (!invoiceId || !offerId || !borrowerId || !lenderId) {
      return NextResponse.json({ error: 'Missing smart contract clear parameters.' }, { status: 400 })
    }

    // 2. Execute Canton Smart Settlement with Redis Distributed Lock
    const result = await executeSettlement({
      invoiceId,
      offerId,
      borrowerId,
      lenderId
    })

    return NextResponse.json(result)

  } catch (err: any) {
    console.error('Settlement Execute API error:', err)
    
    // Check if the error was due to an active lock conflict
    if (err.message.includes('locked/in progress')) {
      return NextResponse.json({
        error: 'Double-funding transaction blocked. Settlement clears are already processing for this invoice.'
      }, { status: 409 })
    }

    return NextResponse.json({
      error: err.message || 'Settlement smart transaction reverted.'
    }, { status: 500 })
  }
}
