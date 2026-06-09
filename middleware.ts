import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { checkRateLimit, generalRateLimiter, aiRateLimiter, settlementRateLimiter } from '@/lib/ratelimit'

// Defined Protected Routes
const PROTECTED_PREFIXES = ['/borrower', '/lender', '/settlement', '/invoice']

// Timeout helper — prevents middleware from hanging when external services are unreachable
const MIDDLEWARE_TIMEOUT_MS = 3000
function withTimeout<T>(promise: Promise<T>, fallback: T): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((resolve) =>
      setTimeout(() => resolve(fallback), MIDDLEWARE_TIMEOUT_MS)
    ),
  ])
}

export async function middleware(req: NextRequest) {
  const pathname = req.nextUrl.pathname
  const res = NextResponse.next()

  // Verify if Supabase URL has been configured by the developer
  const isSupabaseActive = 
    process.env.NEXT_PUBLIC_SUPABASE_URL && 
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')

  // =========================================================================
  // 1. EDGE-LEVEL UPSTASH RATE LIMITING GUARD (with timeout fail-open)
  // =========================================================================
  if (pathname.startsWith('/api/')) {
    const ip = req.headers.get('x-forwarded-for') || (req as any).ip || 'anonymous_client'
    
    // Multi-tier Rate Limiting interceptors
    if (pathname.startsWith('/api/ai/')) {
      const { success } = await withTimeout(
        checkRateLimit(aiRateLimiter, `rate:ai:${ip}`),
        { success: true, limit: 0, remaining: 0, reset: 0 }
      )
      if (!success) {
        return new NextResponse(
          JSON.stringify({ error: 'AI credit underwriting capacity limit reached. Please retry in 10s.' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        )
      }
    } else if (pathname.startsWith('/api/settlement/')) {
      const { success } = await withTimeout(
        checkRateLimit(settlementRateLimiter, `rate:settlement:${ip}`),
        { success: true, limit: 0, remaining: 0, reset: 0 }
      )
      if (!success) {
        return new NextResponse(
          JSON.stringify({ error: 'Critical settlement pipelines busy. Retrying in 10s.' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        )
      }
    } else {
      // General APIs rate limiting guard
      const { success } = await withTimeout(
        checkRateLimit(generalRateLimiter, `rate:general:${ip}`),
        { success: true, limit: 0, remaining: 0, reset: 0 }
      )
      if (!success) {
        return new NextResponse(
          JSON.stringify({ error: 'Too many API requests. Peak capacity protection active.' }),
          { status: 429, headers: { 'Content-Type': 'application/json' } }
        )
      }
    }
  }

  // =========================================================================
  // 2. SUPABASE ROUTE PROTECTION & SESSION REFRESH (with timeout fail-safe)
  // =========================================================================
  const isProtectedPath = PROTECTED_PREFIXES.some(prefix => pathname.startsWith(prefix))

  if (isProtectedPath && isSupabaseActive) {
    try {
      // Initialize server-side Supabase client to inspect active cookies
      const supabaseServer = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() {
              return req.cookies.getAll().map(({ name, value }) => ({ name, value }))
            },
            setAll(cookiesToSet) {
              cookiesToSet.forEach(({ name, value, options }) => {
                req.cookies.set(name, value)
              })
            },
          },
        }
      )

      // Refresh active user session with timeout — allow through if Supabase is unreachable
      const result = await withTimeout(
        supabaseServer.auth.getUser(),
        null
      )

      if (result) {
        const { data: { user } } = result
        // Redirect to Login if no valid user session is detected
        if (!user) {
          const loginUrl = req.nextUrl.clone()
          loginUrl.pathname = '/login'
          return NextResponse.redirect(loginUrl)
        }
      }
      // If result is null (timeout), fail-safe: allow the request through

    } catch (err) {
      console.error('Middleware auth refresh error, failing safe:', err)
    }
  }

  return res
}

// Enforce middleware matchers to optimize Next.js rendering speeds
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images/ (public static images)
     * - fonts/ (public font files)
     */
    '/((?!_next/static|_next/image|favicon.ico|images/|fonts/).*)',
  ],
}

