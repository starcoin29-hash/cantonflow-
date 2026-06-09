import { NextRequest, NextResponse } from 'next/server'
import { getCachedInvoice } from '@/services/cache'
import { checkRateLimit, generalRateLimiter } from '@/lib/ratelimit'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 1. Rate Limiting Guard
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(generalRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json({ error: 'Missing invoice asset ID.' }, { status: 400 })
    }

    // 2. Fetch cache-first from Redis/DB
    const { data, source, latency } = await getCachedInvoice(id)

    if (!data) {
      return NextResponse.json({ error: 'Invoice asset not found.' }, { status: 444 })
    }

    return NextResponse.json({
      success: true,
      data,
      metrics: { source, latency }
    })

  } catch (err) {
    console.error('Get Invoice API error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
