import { NextRequest, NextResponse } from 'next/server'
import { getCachedAIRisk } from '@/services/cache'
import { db } from '@/db'
import { aiRiskLogs } from '@/db/schema'
import { eq } from 'drizzle-orm'
import { checkRateLimit, generalRateLimiter } from '@/lib/ratelimit'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ invoiceId: string }> }
) {
  // 1. Rate Limiting Guard
  const identifier = req.headers.get('x-forwarded-for') || 'anonymous_ip'
  const { success } = await checkRateLimit(generalRateLimiter, identifier)
  if (!success) {
    return NextResponse.json({ error: 'Too many requests' }, { status: 429 })
  }

  try {
    const { invoiceId } = await params

    if (!invoiceId) {
      return NextResponse.json({ error: 'Missing target invoice ID.' }, { status: 400 })
    }

    // 2. Try speed layer cache check
    const cached = await getCachedAIRisk(invoiceId)
    if (cached) {
      return NextResponse.json({
        success: true,
        data: cached,
        source: 'REDIS_CACHE_HIT'
      })
    }

    // 3. Fallback to SQL DB logs
    const dbRecord = await db.query.aiRiskLogs.findFirst({
      where: eq(aiRiskLogs.invoiceId, invoiceId)
    })

    if (!dbRecord) {
      return NextResponse.json({ error: 'Underwriting logs not found for this asset.' }, { status: 444 })
    }

    const data = {
      score: dbRecord.score,
      category: dbRecord.score < 25 ? 'LOW' : dbRecord.score < 60 ? 'MEDIUM' : 'HIGH',
      explanation: dbRecord.explanation,
      suggestedApr: 3 + (dbRecord.score / 15),
      fraudFlag: dbRecord.score > 80,
      modelVersion: dbRecord.modelVersion,
    }

    return NextResponse.json({
      success: true,
      data,
      source: 'DB_READ_CACHE_MISS'
    })

  } catch (err) {
    console.error('Fetch AI Risk log error:', err)
    return NextResponse.json({ error: 'Internal audit lookup failure.' }, { status: 500 })
  }
}
