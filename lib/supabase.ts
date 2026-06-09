import { createClient as createSupabaseClient } from '@supabase/supabase-js'
import { redis } from './redis'
import { getCachedSessionUser, setCachedSessionUser } from '@/services/cache'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://placeholder-project.supabase.co'
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'placeholder-anon-key'

// 1. Standard Client Singleton for client-side / public queries
export const supabase = createSupabaseClient(supabaseUrl, supabaseAnonKey)

// 2. High-Performance Session Auth Cacher (Redis bypass)
export async function getSessionUser(sessionToken: string) {
  if (!sessionToken) return null

  // Check Upstash Redis Session Cache First
  const cachedUser = await getCachedSessionUser(sessionToken)
  if (cachedUser) {
    return { user: cachedUser, source: 'REDIS_SESSION_CACHE_HIT' }
  }

  try {
    // Database fallback lookup
    const { data: { user }, error } = await supabase.auth.getUser(sessionToken)
    
    if (error || !user) {
      return null
    }

    // Cache user session details in Redis for 15 minutes (900 seconds)
    await setCachedSessionUser(sessionToken, user)

    return { user, source: 'SUPABASE_NETWORK_FALLBACK_MISS' }

  } catch (err) {
    console.error('Supabase session fallback verification failed:', err)
    return null
  }
}

// 3. Clear Session Auth Cache (Bust on Logout)
export async function invalidateSessionCache(sessionToken: string) {
  try {
    await redis.del(`session:${sessionToken}`)
  } catch (err) {
    console.error('Session cache del error:', err)
  }
}
