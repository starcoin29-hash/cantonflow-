'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShieldCheck, ArrowRight, Lock, Mail, Building, RefreshCw, Info } from 'lucide-react'
import { useFlowStore, UserRole } from '@/store/flowStore'
import { signUpAction } from '@/actions/auth'

export default function SignupPage() {
  const router = useRouter()
  const { setCurrentUser, setLoading, loadingStates } = useFlowStore()
  
  const [role, setRole] = useState<'BORROWER' | 'LENDER'>('BORROWER')
  const [companyName, setCompanyName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [error, setError] = useState('')

  // Verify if Supabase URL has been populated by the user
  const isSupabaseConfigured = 
    process.env.NEXT_PUBLIC_SUPABASE_URL && 
    !process.env.NEXT_PUBLIC_SUPABASE_URL.includes('placeholder')

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')

    if (!companyName) {
      setError('Please provide your legal institutional company name.')
      return
    }
    if (!email) {
      setError('Please specify a secure corporate email.')
      return
    }
    if (!password || password.length < 6) {
      setError('Secure access key secret must be at least 6 characters.')
      return
    }

    setLoading('signup', true)

    if (isSupabaseConfigured) {
      // Live Supabase Integration
      try {
        const result = await signUpAction({
          email,
          password,
          companyName,
          role,
        })

        if (!result.success || !result.user) {
          setError(result.error || 'Failed to establish private ledger contract.')
          setLoading('signup', false)
          return
        }

        // Live success: sync state and redirect
        useFlowStore.setState({ currentUser: result.user })
        localStorage.setItem('cantonflow_user', JSON.stringify(result.user))
        
        if (result.sessionToken) {
          localStorage.setItem('cantonflow_token', result.sessionToken)
        }

        setSuccessMsg('Private Ledger Node Registered! Syncing block data...')
        setLoading('signup', false)

        setTimeout(() => {
          if (result.user?.role === 'BORROWER') {
            router.push('/borrower')
          } else {
            router.push('/lender')
          }
        }, 1000)

      } catch (err: any) {
        setLoading('signup', false)
        setError(err.message || 'Supabase node registration failed.')
      }
    } else {
      // Local Sandbox Mock Fallback Mode
      await new Promise(resolve => setTimeout(resolve, 1200))

      try {
        // Mock session register
        const mockUser = {
          id: `b-${Math.floor(100 + Math.random()*900)}`,
          email,
          role,
          companyName,
          createdAt: new Date().toISOString()
        }
        
        useFlowStore.setState({ currentUser: mockUser })
        localStorage.setItem('cantonflow_user', JSON.stringify(mockUser))
        
        setSuccessMsg('Sandbox private node registered! Syncing blocks...')
        setLoading('signup', false)

        setTimeout(() => {
          if (role === 'BORROWER') {
            router.push('/borrower')
          } else {
            router.push('/lender')
          }
        }, 1000)

      } catch (err) {
        setLoading('signup', false)
        setError('Failed to establish local private node.')
      }
    }
  }

  const isLoading = loadingStates['signup']

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2 text-left">
        <h2 className="text-2xl font-bold font-sans tracking-tight">Register Private Node</h2>
        <p className="text-sm text-zinc-400">
          Establish your privacy-preserving credentials in the CantonFlow network.
        </p>
      </div>

      {!isSupabaseConfigured && (
        <div className="bg-[#111317]/85 border border-[#1f2229] rounded-xl p-3 flex items-start gap-2.5 text-[10px] text-zinc-400 text-left">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          <span>
            <strong>Local Sandbox Mode Active</strong>: Supabase URL placeholder detected in `.env`. The registration will run in memory using our client-side state engine.
          </span>
        </div>
      )}

      {error && (
        <div className="bg-rose-950/40 border border-rose-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-400 text-left">
          <Mail className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="bg-emerald-950/40 border border-emerald-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-emerald-400 text-left">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400 animate-bounce" />
          <span>{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSignup} className="flex flex-col gap-4 text-left">
        {/* Role Selector Box */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
            Network Access Role
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setRole('BORROWER')}
              className={`p-3.5 rounded-xl border text-xs font-mono font-bold transition-all flex flex-col items-center gap-1 ${
                role === 'BORROWER'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                  : 'border-[#1f2229] bg-[#111317]/50 text-zinc-400 hover:border-zinc-800'
              }`}
            >
              <span>BORROWER</span>
              <span className="text-[9px] font-normal text-zinc-500">Sell Invoices</span>
            </button>
            <button
              type="button"
              onClick={() => setRole('LENDER')}
              className={`p-3.5 rounded-xl border text-xs font-mono font-bold transition-all flex flex-col items-center gap-1 ${
                role === 'LENDER'
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400'
                  : 'border-[#1f2229] bg-[#111317]/50 text-zinc-400 hover:border-zinc-800'
              }`}
            >
              <span>INST. LENDER</span>
              <span className="text-[9px] font-normal text-zinc-500">Deploy Yield</span>
            </button>
          </div>
        </div>

        {/* Company Name */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
            Legal Entity Name
          </label>
          <div className="relative">
            <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full bg-[#111317] border border-[#1f2229] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
              placeholder="e.g. Apex Holdings Corp"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Email Address */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
            Corporate Email Registry
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-[#111317] border border-[#1f2229] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
              placeholder="treasury@apexholdings.com"
              disabled={isLoading}
            />
          </div>
        </div>

        {/* Password */}
        <div className="flex flex-col gap-2">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-400">
            Access Key Secret
          </label>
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
              DEPLOYING PRIVATE CREDENTIALS...
            </>
          ) : (
            <>
              INITIALIZE SECURE LEDGER NODE
              <ArrowRight className="w-4 h-4 stroke-[2.5]" />
            </>
          )}
        </button>
      </form>

      <div className="text-xs font-mono text-zinc-500 text-center mt-2">
        Already registered?{' '}
        <Link href="/login" className="text-emerald-500 hover:underline">
          Sign In Gateway
        </Link>
      </div>
    </div>
  )
}
