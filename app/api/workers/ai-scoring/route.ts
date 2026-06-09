import { NextRequest, NextResponse } from 'next/server'
import { redis } from '@/lib/redis'
import { db } from '@/db'
import { users } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { scoreInvoice } from '@/services/ai-scoring'
import { checkRateLimit, generalRateLimiter } from '@/lib/ratelimit'

export async function GET(req: NextRequest) {
  // 1. Rate Limiting Guard
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(generalRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    // 2. Pop first pending underwriting job from Redis List Queue (FIFO order via RPOP)
    const rawJob = await redis.rpop('queue:ai-scoring')

    if (!rawJob) {
      return NextResponse.json({
        success: true,
        message: 'Redis Mempool Underwriting Queue is empty. 0 jobs processed.'
      })
    }

    const job = typeof rawJob === 'string' ? JSON.parse(rawJob) : rawJob
    const { invoiceId, borrowerId, amount, currency, dueDate, encryptedCounterpartyData } = job

    // 3. Fetch borrower company name
    const borrower = await db.query.users.findFirst({
      where: eq(users.id, borrowerId)
    })

    const borrowerCompanyName = borrower?.companyName || 'Borrower Company'

    // 4. Trigger OpenAI / Fallback Underwriter Scoring
    // scoreInvoice automatically caches results in Redis (1hr) and inserts records into ai_risk_logs SQL DB
    const riskResult = await scoreInvoice(invoiceId, {
      amount: parseFloat(amount),
      currency: currency || 'USD',
      dueDate,
      debtorName: encryptedCounterpartyData.name,
      borrowerCompanyName,
      rawMetadata: encryptedCounterpartyData.rawMetadata,
    })

    return NextResponse.json({
      success: true,
      processedJob: {
        invoiceId,
        score: riskResult.score,
        category: riskResult.category,
      },
      message: 'Background AI Scoring completed. Invoice database updated and caches warmed.'
    })

  } catch (err) {
    console.error('AI scoring queue worker error:', err)
    return NextResponse.json({ error: 'Background queue process failed.' }, { status: 500 })
  }
}
