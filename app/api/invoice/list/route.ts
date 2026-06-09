import { NextRequest, NextResponse } from 'next/server'
import { getCachedBorrowerInvoices, getCachedMarketplace } from '@/services/cache'
import { checkRateLimit, generalRateLimiter } from '@/lib/ratelimit'

export async function GET(req: NextRequest) {
  // 1. Rate Limiting Guard
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(generalRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const borrowerId = searchParams.get('borrowerId')
    const page = parseInt(searchParams.get('page') || '1')
    const sortBy = searchParams.get('sortBy') || 'YIELD_DESC'
    const riskFilter = searchParams.get('riskFilter') || 'ALL'

    // 2. Borrower-specific fetch
    if (borrowerId) {
      const { data, source } = await getCachedBorrowerInvoices(borrowerId)
      return NextResponse.json({
        success: true,
        data,
        metrics: { source }
      })
    }

    // 3. General Marketplace fetch (with filters & caching)
    const { data, source } = await getCachedMarketplace(page, sortBy, riskFilter)
    
    return NextResponse.json({
      success: true,
      data,
      metrics: { source, page, sortBy, riskFilter }
    })

  } catch (err) {
    console.error('List Invoices API error:', err)
    return NextResponse.json({ error: 'Internal secure mempool error' }, { status: 500 })
  }
}
