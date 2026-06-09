'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { 
  Shield, 
  Zap, 
  Layers, 
  FileText, 
  TrendingUp, 
  Globe, 
  User, 
  ChevronRight, 
  LogOut, 
  Cpu, 
  RotateCcw, 
  Play, 
  CheckCircle,
  Clock
} from 'lucide-react'
import { useFlowStore, isMockUserId } from '@/store/flowStore'
import { LatencySimulator } from '@/components/ui'
import { signOutAction } from '@/actions/auth'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { 
    currentUser, 
    setCurrentUser, 
    resetState,
    logoutAndClear,
    redisQueueSize, 
    processAIScoringQueue, 
    loadingStates,
    ledgerBlocks 
  } = useFlowStore()
  
  const [syncedBlock, setSyncedBlock] = useState(890212)

  // Determine if the current session is a real Supabase user or a demo mock user
  const isMockUser = isMockUserId(currentUser.id)

  // Hydrate actual database records cache-first on mount and enforce client-side auth
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const cachedSession = localStorage.getItem('cantonflow_user')
      if (cachedSession) {
        try {
          const parsedUser = JSON.parse(cachedSession)
          useFlowStore.setState({ currentUser: parsedUser })
          useFlowStore.getState().initializeDashboard(parsedUser.role)
          return
        } catch (err) {
          console.error('Failed to parse cached session, redirecting to login:', err)
          router.push('/login')
        }
      } else {
        // No active session in local storage, force redirect to secure gateway
        router.push('/login')
      }
    }
  }, [router])

  // Keep block height ticking
  useEffect(() => {
    if (ledgerBlocks.length > 0) {
      setSyncedBlock(ledgerBlocks[0].blockHeight)
    }
  }, [ledgerBlocks])

  const handleRoleToggle = (role: 'BORROWER' | 'LENDER') => {
    setCurrentUser(role)
    if (role === 'BORROWER') {
      router.push('/borrower')
    } else {
      router.push('/lender')
    }
  }

  const handleTriggerAI = async () => {
    await processAIScoringQueue()
  }

  const navItems = [
    {
      name: 'Borrower Deck',
      href: '/borrower',
      icon: FileText,
      roleRequired: 'BORROWER'
    },
    {
      name: 'Lender Marketplace',
      href: '/lender',
      icon: TrendingUp,
      roleRequired: 'ALL'
    },
    {
      name: 'Settlement Console',
      href: '/settlement',
      icon: Layers,
      roleRequired: 'ALL'
    }
  ]

  return (
    <div className="flex flex-1 min-h-screen bg-obsidian text-white font-sans flex-col md:flex-row">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-64 bg-[#0c0d10] border-b md:border-b-0 md:border-r border-[#1f2229]/60 flex flex-col justify-between shrink-0">
        
        {/* Top brand header */}
        <div className="flex flex-col gap-6 p-6">
          <Link href="/" className="flex items-center gap-2 group self-start">
            <div className="bg-[#111317] border border-emerald-500/40 w-8 h-8 rounded-lg flex items-center justify-center relative">
              <Shield className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-base font-bold font-mono tracking-tight text-white group-hover:text-emerald-400 transition-colors">
              Canton<span className="text-emerald-500 font-bold">Flow</span>
            </span>
          </Link>

          {/* Quick Role Switcher Dashboard Widget — ONLY for mock/demo accounts */}
          {isMockUser ? (
            <div className="bg-obsidian border border-[#1f2229] rounded-xl p-2.5 flex flex-col gap-1.5 text-left">
              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-wider block font-bold">
                DEMO ROLE SWITCHER
              </span>
              <div className="flex bg-[#111317] border border-zinc-900 rounded p-0.5 text-[10px] font-mono">
                <button
                  onClick={() => handleRoleToggle('BORROWER')}
                  className={`flex-1 py-1.5 rounded transition-all font-bold ${
                    currentUser.role === 'BORROWER'
                      ? 'bg-emerald-500 text-obsidian shadow'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  BORROWER
                </button>
                <button
                  onClick={() => handleRoleToggle('LENDER')}
                  className={`flex-1 py-1.5 rounded transition-all font-bold ${
                    currentUser.role === 'LENDER'
                      ? 'bg-emerald-500 text-obsidian shadow'
                      : 'text-zinc-500 hover:text-zinc-300'
                  }`}
                >
                  LENDER
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-obsidian border border-emerald-500/20 rounded-xl p-2.5 flex flex-col gap-1.5 text-left">
              <span className="text-[9px] font-mono text-emerald-500 uppercase tracking-wider block font-bold">
                LIVE NODE IDENTITY
              </span>
              <div className="flex items-center gap-2 bg-[#111317] border border-zinc-900 rounded px-2.5 py-2 text-[10px] font-mono">
                <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-emerald-400 font-bold">{currentUser.role}</span>
                <span className="text-zinc-600">|</span>
                <span className="text-zinc-400 truncate">{currentUser.email}</span>
              </div>
            </div>
          )}
        </div>

        {/* Mid navigation */}
        <nav className="flex-1 flex flex-col gap-1 px-4 py-2 text-left">
          <span className="text-[9px] font-mono text-zinc-600 uppercase tracking-wider px-3 mb-2 block">
            NETWORK DESKS
          </span>
          {navItems.map((item) => {
            const isActive = pathname === item.href
            const hasAccess = item.roleRequired === 'ALL' || currentUser.role === item.roleRequired
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-mono transition-all group ${
                  isActive
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : hasAccess
                      ? 'text-zinc-400 hover:text-zinc-200 hover:bg-[#111317]/50 border border-transparent'
                      : 'text-zinc-600 cursor-not-allowed border border-transparent'
                }`}
                onClick={(e) => {
                  if (!hasAccess) {
                    e.preventDefault() // Block unauthorized clicking
                  }
                }}
              >
                <div className="flex items-center gap-2.5">
                  <item.icon className={`w-4 h-4 ${isActive ? 'text-emerald-400' : 'text-zinc-500 group-hover:text-zinc-400'}`} />
                  <span>{item.name}</span>
                </div>
                {hasAccess ? (
                  <ChevronRight className={`w-3 h-3 text-zinc-600 group-hover:text-zinc-400 group-hover:translate-x-0.5 transition-all`} />
                ) : (
                  <Clock className="w-3 h-3 text-zinc-700" />
                )}
              </Link>
            )
          })}

          {/* AI worker trigger inside sidebar */}
          {redisQueueSize > 0 && (
            <div className="mt-6 mx-2 bg-purple-950/20 border border-purple-900/40 rounded-xl p-3 text-left">
              <div className="flex items-center justify-between gap-1 mb-1.5">
                <span className="text-[9px] font-mono text-purple-400 font-bold uppercase tracking-wider">
                  AI Job Queue
                </span>
                <span className="text-[9px] font-mono px-1 rounded bg-purple-900/40 text-purple-300">
                  {redisQueueSize} Pending
                </span>
              </div>
              <p className="text-[10px] text-zinc-500 leading-relaxed mb-2.5">
                Invoice submitted. Tap trigger to simulate cron-worker scoring.
              </p>
              <button
                onClick={handleTriggerAI}
                disabled={loadingStates['ai-score-inv-any'] || loadingStates['ai-score-inv-101']}
                className="w-full bg-purple-500 text-obsidian font-mono font-bold text-[10px] py-1.5 rounded flex items-center justify-center gap-1.5 hover:bg-purple-400 transition-colors"
              >
                <Cpu className="w-3.5 h-3.5" />
                TRIGGER AI WORKER
              </button>
            </div>
          )}
        </nav>

        {/* Bottom Profile card */}
        <div className="p-4 flex flex-col gap-4 border-t border-[#1f2229]/60">
          <div className="flex items-center gap-3 bg-[#111317]/50 border border-zinc-900 p-2.5 rounded-xl text-left">
            <div className="bg-zinc-800 w-8 h-8 rounded-lg flex items-center justify-center">
              <User className="w-4 h-4 text-zinc-400" />
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-mono font-bold text-zinc-200 truncate">
                {currentUser.companyName}
              </span>
              <span className="text-[9px] font-mono text-zinc-500 truncate">
                {currentUser.email}
              </span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={resetState}
              title="Reset Sandbox State"
              className="flex-1 border border-zinc-900 bg-zinc-950/40 hover:bg-zinc-900 text-zinc-500 hover:text-white transition-colors p-2 rounded-xl text-[10px] font-mono flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" /> RESET
            </button>
            <button
              onClick={async () => {
                const token = typeof window !== 'undefined' ? localStorage.getItem('cantonflow_token') || undefined : undefined
                logoutAndClear()
                try { await signOutAction(token) } catch {}
                router.push('/')
              }}
              title="Disconnect secure portal"
              className="border border-zinc-900 bg-zinc-950/40 hover:bg-rose-950/20 text-zinc-500 hover:text-rose-400 transition-colors p-2 rounded-xl text-[10px] font-mono flex items-center justify-center cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

      </aside>

      {/* Main Panel */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top header navigation indicators */}
        <header className="border-b border-[#1f2229]/60 px-6 lg:px-10 py-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-[#08090b]/80 backdrop-blur-md sticky top-0 z-40">
          <div className="flex items-center gap-3 text-left">
            <Globe className="w-4 h-4 text-emerald-400" />
            <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-500">
              <span>CANTON NODE NETWORK:</span>
              <span className="bg-emerald-950/40 text-emerald-400 border border-emerald-900/60 px-1.5 py-0.5 rounded font-bold">
                CONNECTED
              </span>
              <span className="hidden sm:inline text-zinc-700">|</span>
              <span className="hidden sm:inline">LEDGER_BLOCK:</span>
              <span className="hidden sm:inline bg-zinc-900 text-zinc-300 px-1.5 py-0.5 rounded font-bold border border-zinc-800">
                #{syncedBlock}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 self-end sm:self-auto text-xs">
            <span className="text-[10px] font-mono text-zinc-500">EDGE_CACHING_MONITOR:</span>
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse" />
          </div>
        </header>

        {/* Dashboard inner content area */}
        <main className="flex-1 p-6 lg:p-10 relative">
          <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none" />
          {children}
        </main>
      </div>
    </div>
  )
}
