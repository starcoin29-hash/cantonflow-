'use server'

import { db } from '@/db'
import { users } from '@/db/schema'
import { setCachedSessionUser } from '@/services/cache'
import { redis } from '@/lib/redis'
import { eq } from 'drizzle-orm'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

async function getSupabaseServerClient() {
  const cookieStore = await cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // The `setAll` method was called from a Server Component.
          }
        },
      },
    }
  )
}

export interface AuthResult {
  success: boolean
  error?: string
  user?: {
    id: string
    email: string
    role: 'BORROWER' | 'LENDER' | 'ADMIN'
    companyName: string
    createdAt: string
  }
  sessionToken?: string
}

/**
 * PRODUCTION SIGNUP ACTION: Registers account inside Supabase Auth,
 * inserts the user profile into PostgreSQL via Drizzle,
 * and caches the session inside Upstash Redis.
 */
export async function signUpAction(formData: {
  email: string
  password: string
  companyName: string
  role: 'BORROWER' | 'LENDER'
}): Promise<AuthResult> {
  const { email, password, companyName, role } = formData

  try {
    // 1. Register user inside Supabase Auth Dashboard using SSR server client
    const supabaseServer = await getSupabaseServerClient()
    const { data, error: signUpError } = await supabaseServer.auth.signUp({
      email,
      password,
      options: {
        data: {
          companyName,
          role,
        },
      },
    })

    if (signUpError || !data.user) {
      return {
        success: false,
        error: signUpError?.message || 'Failed to register account credentials on Supabase Auth.',
      }
    }

    const userId = data.user.id
    const userEmail = data.user.email || email
    const createdAtStr = new Date().toISOString()

    // 2. Persist the user profile inside our PostgreSQL database via Drizzle
    // Gracefully handle conflicts if the user profile already exists
    await db.insert(users).values({
      id: userId,
      email: userEmail,
      role,
      companyName,
    }).onConflictDoNothing()

    const userProfile = {
      id: userId,
      email: userEmail,
      role,
      companyName,
      createdAt: createdAtStr,
    }

    // 3. Cache the authenticated user session in Upstash Redis (15m TTL) to speed up APIs
    if (data.session?.access_token) {
      await setCachedSessionUser(data.session.access_token, userProfile)
    }

    return {
      success: true,
      user: userProfile,
      sessionToken: data.session?.access_token || undefined,
    }

  } catch (err: any) {
    console.error('Server signup action error:', err)
    return {
      success: false,
      error: err.message || 'Ledger registration failure.',
    }
  }
}

/**
 * PRODUCTION LOGIN ACTION: Authenticates credentials via Supabase,
 * fetches user profiles from Drizzle DB, and populates the Redis session cache.
 */
export async function signInAction(formData: {
  email: string
  password: string
}): Promise<AuthResult> {
  const { email, password } = formData

  try {
    // 1. Verify credentials via Supabase Auth using SSR server client
    const supabaseServer = await getSupabaseServerClient()
    const { data, error: signInError } = await supabaseServer.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError || !data.user) {
      return {
        success: false,
        error: signInError?.message || 'Invalid email or access key secret.',
      }
    }

    const userId = data.user.id
    const userEmail = data.user.email || email

    // 2. Retrieve their custom corporate profile details from Drizzle DB
    let profile = await db.query.users.findFirst({
      where: eq(users.id, userId),
    })

    // Fail-safe self-healing profile recovery
    if (!profile) {
      console.log(`Auth profile missing for ${userEmail}. Recovering and creating record...`)
      
      const userMetadata = data.user.user_metadata || {}
      const companyName = userMetadata.companyName || 'Default Corporate Inc.'
      const role = (userMetadata.role === 'LENDER' ? 'LENDER' : 'BORROWER') as 'BORROWER' | 'LENDER'
      
      try {
        await db.insert(users).values({
          id: userId,
          email: userEmail,
          role,
          companyName,
        }).onConflictDoNothing()

        // Fetch newly created profile
        profile = {
          id: userId,
          email: userEmail,
          role,
          companyName,
          createdAt: new Date(),
        }
      } catch (insertErr) {
        console.error('Failed to self-heal profile record:', insertErr)
      }
    }

    if (!profile) {
      return {
        success: false,
        error: 'Institutional profile not registered in the network database. Contact Admin.',
      }
    }

    const userProfile = {
      id: userId,
      email: userEmail,
      role: profile.role,
      companyName: profile.companyName,
      createdAt: profile.createdAt ? new Date(profile.createdAt).toISOString() : new Date().toISOString(),
    }

    // 3. Cache session token in Redis speed layer
    if (data.session?.access_token) {
      await setCachedSessionUser(data.session.access_token, userProfile)
    }

    return {
      success: true,
      user: userProfile,
      sessionToken: data.session?.access_token || undefined,
    }

  } catch (err: any) {
    console.error('Server login action error:', err)
    return {
      success: false,
      error: err.message || 'Secure auth verification failure.',
    }
  }
}

/**
 * LOGOUT ACTION: Revokes session in Supabase and deletes Redis session cache.
 * Both operations are best-effort — a network failure in one should not
 * cascade into the other or block the user from signing out.
 */
export async function signOutAction(sessionToken?: string): Promise<{ success: boolean }> {
  // 1. Revoke Supabase session (best-effort with timeout)
  try {
    const supabaseServer = await getSupabaseServerClient()
    await Promise.race([
      supabaseServer.auth.signOut(),
      new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Supabase signOut timed out after 5s')), 5000)
      ),
    ])
  } catch (err) {
    // Log but don't block — the local cookies will be cleared client-side regardless
    console.warn('Supabase signOut failed (non-blocking):', err instanceof Error ? err.message : err)
  }

  // 2. Purge Redis session cache (best-effort with timeout)
  if (sessionToken) {
    try {
      await Promise.race([
        redis.del(`session:${sessionToken}`),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error('Redis session delete timed out after 5s')), 5000)
        ),
      ])
    } catch (err) {
      // Redis session will expire naturally via TTL even if this fails
      console.warn('Redis session delete failed (non-blocking):', err instanceof Error ? err.message : err)
    }
  }

  // Always return success — the client-side session state will be cleared regardless
  return { success: true }
}
