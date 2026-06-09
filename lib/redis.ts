import { Redis } from '@upstash/redis'

const url = process.env.UPSTASH_REDIS_REST_URL
const token = process.env.UPSTASH_REDIS_REST_TOKEN

const isRedisConfigured = !!(url && token)

if (!isRedisConfigured && typeof window === 'undefined') {
  console.warn(
    '\x1b[33m⚠ [REDIS] UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN is missing. ' +
    'Redis calls will use a placeholder and silently fail. ' +
    'Ensure .env is loaded correctly.\x1b[0m'
  )
}

// Fallback to placeholder credentials during build-time compilation if variables are absent
export const redis = isRedisConfigured
  ? new Redis({ url: url!, token: token! })
  : new Redis({ url: 'https://placeholder.upstash.io', token: 'placeholder' })

