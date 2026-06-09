import { Ratelimit } from '@upstash/ratelimit'
import { redis } from './redis'

// Multi-Tier Rate Limiters powered by Upstash Sliding Window

// 1. AI Scoring Limiters (Expensive AI Operations)
// Max 5 requests per 10 seconds
export const aiRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, '10 s'),
  analytics: true,
  prefix: 'ratelimit:ai',
})

// 2. Settlement Limiters (Critical Transaction Executions)
// Max 10 requests per 10 seconds
export const settlementRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '10 s'),
  analytics: true,
  prefix: 'ratelimit:settlement',
})

// 3. General API Limiters (Marketplace reading, listings, profile)
// Max 30 requests per 10 seconds
export const generalRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(30, '10 s'),
  analytics: true,
  prefix: 'ratelimit:general',
})

// 4. Authentication Limiters (Login, signup, role-switching verification)
// Max 10 requests per 60 seconds
export const authRateLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, '60 s'),
  analytics: true,
  prefix: 'ratelimit:auth',
})

/**
 * Standard utility to verify IP or anonymous client keys against a specific limiter.
 * Returns { success, limit, remaining, reset }
 */
export async function checkRateLimit(
  limiter: Ratelimit,
  identifier: string
) {
  try {
    return await limiter.limit(identifier)
  } catch (error) {
    // Fail-open strategy to avoid blocking valid traffic if Redis experiences service breaks
    console.error('Rate Limiter failed, failing open:', error)
    return { success: true, limit: 0, remaining: 0, reset: 0 }
  }
}
