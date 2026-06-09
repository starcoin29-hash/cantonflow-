import { NextRequest, NextResponse } from 'next/server'
import { scoreInvoice } from '@/services/ai-scoring'
import { checkRateLimit, aiRateLimiter } from '@/lib/ratelimit'

export async function POST(req: NextRequest) {
  // 1. Strict AI Rate Limiting Guard (5 requests / 10s)
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(aiRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({
      error: 'AI underwriter capacity limit reached. Please wait 10 seconds before requesting another audit.'
    }, { status: 429 })
  }

  try {
    const body = await req.json()
    const { invoiceId, amount, currency, dueDate, debtorName, borrowerCompanyName, rawMetadata } = body

    if (!invoiceId || !amount || !dueDate || !debtorName || !borrowerCompanyName) {
      return NextResponse.json({ error: 'Missing credit metrics inputs.' }, { status: 400 })
    }

    // 2. Perform score computation (handles caching and fallbacks internally)
    const result = await scoreInvoice(invoiceId, {
      amount: parseFloat(amount),
      currency: currency || 'USD',
      dueDate,
      debtorName,
      borrowerCompanyName,
      rawMetadata,
    })

    return NextResponse.json({
      success: true,
      result
    })

  } catch (err) {
    console.error('AI risk score API error:', err)
    return NextResponse.json({ error: 'Failed to underwrite credit risk.' }, { status: 500 })
  }
}
