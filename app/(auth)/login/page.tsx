'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShieldAlert, ArrowRight, Lock, Mail, RefreshCw, Info } from 'lucide-react'
import { useFlowStore, UserRole, MOCK_USERS } from '@/store/flowStore'
import { signInAction } from '@/actions/auth'

export default function LoginPage() {
  const router = useRouter()
  const { setCurrentUser, setLoading, loadingStates } = useFlowStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('BORROWER')
  const [error, setError] = useState('')
  const [isDemoMode, setIsDemoMode] = useState(false)

  // Verify if Supabase URL has been populated by the user
  const isSupabaseConfigured = 
    process.env.NEXT_PUBLIC_SUPABASE_URL && 
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsDemoMode(false)
    
    if (!email) {
      setError('Please provide a secure account email.')
      return
    }

    setLoading('login', true)

    // Check if we use live Supabase integration or local mock fallback
    if (isSupabaseConfigured) {
      try {
        const result = await signInAction({ email, password })
        
        if (!result.success || !result.user) {
          setError(result.error || 'Failed to authenticate secure session.')
          setLoading('login', false)
          return
        }

        // Live success: sync state and redirect
        useFlowStore.setState({ currentUser: result.user })
        localStorage.setItem('cantonflow_user', JSON.stringify(result.user))
        
        // Save session token in client storage if needed
        if (result.sessionToken) {
          localStorage.setItem('cantonflow_token', result.sessionToken)
        }

        setLoading('login', false)
        if (result.user.role === 'BORROWER') {
          router.push('/borrower')
        } else {
          router.push('/lender')
        }

      } catch (err: any) {
        setLoading('login', false)
        setError(err.message || 'Supabase authentication failed.')
      }
    } else {
      // Local Sandbox Mock Mode
      await new Promise(resolve => setTimeout(resolve, 800))
      
      try {
        const mockUser = MOCK_USERS.find(u => u.role === role) || MOCK_USERS[0]
        setCurrentUser(role)
        localStorage.setItem('cantonflow_user', JSON.stringify(mockUser))
        
        setIsDemoMode(true)
        setLoading('login', false)
        
        if (role === 'BORROWER') {
          router.push('/borrower')
        } else {
          router.push('/lender')
        }
      } catch (err) {
        setLoading('login', false)
        setError('Failed to authenticate credentials in local mempool.')
      }
    }
  }

  const handleQuickFill = (selectedRole: UserRole) => {
    setRole(selectedRole)
    if (selectedRole === 'BORROWER') {
      setEmail('treasury@apexcorp.com')
    } else {
      setEmail('capital@blackrock.com')
    }
  }

  const isLoading = loadingStates['login']

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-left">
        <h2 className="text-2xl font-bold font-sans tracking-tight">Access Secure Gateway</h2>
        <p className="text-sm text-zinc-400">
          Enter your authorized institutional key credentials to connect.
        </p>
      </div>

      {!isSupabaseConfigured && (
        <div className="bg-[#111317]/85 border border-[#1f2229] rounded-xl p-3 flex items-start gap-2.5 text-[10px] text-zinc-400 text-left">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          <span>
            <strong>Local Sandbox Mode Active</strong>: Supabase URL placeholder detected in `.env`. The gateway will simulate secure logins using our client-side state engine.
          </span>
        </div>
      )}

      {error && (
        <div className="bg-rose-950/40 border border-rose-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-400 text-left">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="flex flex-col gap-4 text-left">
        {/* Role Selector Box */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
            Authorization Role
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => handleQuickFill('BORROWER')}
              className={`p-3 rounded-xl border text-xs font-mono font-bold transition-all flex flex-col items-center gap-1 ${
                role === 'BORROWER'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                  : 'border-[#1f2229] bg-[#111317]/50 text-zinc-400 hover:border-zinc-800'
              }`}
            >
              <span>BORROWER</span>
              <span className="text-[9px] font-normal text-zinc-500">Apex Logistics</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill('LENDER')}
              className={`p-3 rounded-xl border text-xs font-mono font-bold transition-all flex flex-col items-center gap-1 ${
                role === 'LENDER'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                  : 'border-[#1f2229] bg-[#111317]/50 text-zinc-400 hover:border-zinc-800'
              }`}
            >
              <span>INST. LENDER</span>
              <span className="text-[9px] font-normal text-zinc-500">BlackRock Yield</span>
            </button>
          </div>
        </div>

        {/* Email Address */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
            Corporate Email
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#111317] border border-[#1f2229] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
              placeholder="treasury@corporate.com"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
              Access Key Secret
            </label>
            <a href="#" className="text-[10px] font-mono text-emerald-500 hover:text-emerald-400 hover:underline">
              FORGOT KEY?
            </a>
          </div>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#111317] border border-[#1f2229] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200 tracking-widest"
              placeholder="••••••••"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={isLoading}
          className="bg-emerald-500 hover:bg-emerald-400 text-obsidian font-mono font-bold text-sm py-3.5 rounded-xl transition-all duration-300 mt-2 flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              VERIFYING CREDENTIALS...
            </>
          ) : (
            <>
              CONNECT SECURE NODE
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </>
          )}
        </button>
      </form>

      <div className="text-xs font-mono text-zinc-500 text-center mt-2">
        Don&apos;t have an institutional node key?{' '}
        <Link href="/signup" className="text-emerald-500 hover:underline">
          Request Access
        </Link>
      </div>
    </div>
  )
}
