'use client'

import React, { useState, useEffect } from 'react'
import { Eye, EyeOff, Shield, Zap, RefreshCw, Cpu, Database } from 'lucide-react'
import { useFlowStore } from '@/store/flowStore'

// 1. Loading Skeleton Screen
export function Skeleton({ className, variant = 'rect' }: { className?: string; variant?: 'rect' | 'circle' | 'text' }) {
  return (
    <div
      className={`skeleton-shimmer ${
        variant === 'circle' ? 'rounded-full' : variant === 'text' ? 'rounded h-4 w-3/4' : 'rounded-lg'
      } ${className}`}
    />
  )
}

// 2. Premium Status Badge
export function StatusBadge({ status }: { status: string }) {
  const getStyle = () => {
    switch (status) {
      case 'DRAFT':
        return 'bg-zinc-800/80 text-zinc-400 border-zinc-700'
      case 'SUBMITTED':
        return 'bg-blue-950/40 text-blue-400 border-blue-900/60 shadow-[0_0_15px_rgba(59,130,246,0.1)]'
      case 'SCORING':
        return 'bg-purple-950/40 text-purple-400 border-purple-900/60 animate-pulse shadow-[0_0_15px_rgba(168,85,247,0.1)]'
      case 'UNDERWRITTEN':
        return 'bg-emerald-950/30 text-emerald-400 border-emerald-900/50 shadow-[0_0_15px_rgba(16,185,129,0.1)]'
      case 'FUNDED':
        return 'bg-teal-950/40 text-teal-300 border-teal-900/60'
      case 'REPAID':
        return 'bg-zinc-950 text-zinc-400 border-zinc-900 line-through'
      case 'LOW':
        return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60 font-semibold'
      case 'MEDIUM':
        return 'bg-amber-950/40 text-amber-400 border-amber-900/60 font-semibold'
      case 'HIGH':
        return 'bg-rose-950/40 text-rose-400 border-rose-900/60 font-semibold'
      case 'ACCEPTED':
        return 'bg-emerald-950/40 text-emerald-400 border-emerald-900/60'
      case 'PENDING':
        return 'bg-zinc-800/80 text-zinc-300 border-zinc-700'
      case 'REJECTED':
        return 'bg-rose-950/20 text-rose-400 border-rose-900/20'
      default:
        return 'bg-zinc-800 text-zinc-300 border-zinc-700'
    }
  }

  return (
    <span className={`px-2.5 py-1 rounded-full text-xs font-mono border tracking-wide uppercase ${getStyle()}`}>
      {status === 'SCORING' ? 'AI SCORING...' : status}
    </span>
  )
}

// 3. Selective Disclosure Masked Field
export function MaskedField({ 
  label, 
  value, 
  visibleTo, 
  isAuthorized 
}: { 
  label: string
  value: string
  visibleTo: 'BORROWER_ONLY' | 'LENDER_AUTHORIZED' | 'ALL'
  isAuthorized: boolean
}) {
  const [reveal, setReveal] = useState(false)

  const handleToggle = () => {
    if (!isAuthorized) return
    setReveal(!reveal)
  }

  return (
    <div className="border border-[#1f2229] bg-[#111317]/50 rounded-lg p-3.5 relative overflow-hidden transition-all duration-300 hover:border-zinc-800">
      <div className="flex items-center justify-between mb-1.5">
        <label className="text-xs text-[#8e929b] font-medium uppercase tracking-wider flex items-center gap-1.5">
          <Shield className="w-3 h-3 text-emerald-500" />
          {label}
        </label>
        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-zinc-900/80 text-zinc-500 border border-zinc-800/60">
          {visibleTo === 'BORROWER_ONLY' ? 'Borrower-only' : 'Lender-Authorized'}
        </span>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div className="font-mono text-sm break-all flex-1 pr-8">
          {!isAuthorized ? (
            <span className="text-zinc-600 select-none tracking-widest">••••••••••••••••</span>
          ) : reveal ? (
            <span className="text-zinc-200">{value}</span>
          ) : (
            <span className="text-zinc-500 select-none tracking-widest">••••••••••••••••</span>
          )}
        </div>

        {isAuthorized ? (
          <button
            onClick={handleToggle}
            type="button"
            className="text-zinc-400 hover:text-white transition-colors absolute right-3.5 bottom-3.5 p-1 rounded hover:bg-zinc-800/40"
          >
            {reveal ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        ) : (
          <div className="absolute right-3.5 bottom-3.5 p-1 text-zinc-600" title="Unauthorized Counterparty Access Locked">
            <EyeOff className="w-4 h-4 opacity-50" />
          </div>
        )}
      </div>
    </div>
  )
}

// 4. Latency & Performance Cache Bar (Redis Mandate)
export function LatencySimulator() {
  const { latencyMs, redisCacheHits, redisCacheMisses, redisQueueSize } = useFlowStore()
  const [triggerBlink, setTriggerBlink] = useState(false)

  useEffect(() => {
    setTriggerBlink(true)
    const t = setTimeout(() => setTriggerBlink(false), 300)
    return () => clearTimeout(t)
  }, [latencyMs, redisCacheHits, redisCacheMisses])

  const cacheEfficiency = Math.round((redisCacheHits / (redisCacheHits + redisCacheMisses || 1)) * 100)

  return (
    <div className="border border-[#1f2229] bg-[#0c0d10]/95 backdrop-blur-md rounded-xl p-4 w-full glass-card max-w-sm">
      <div className="flex items-center justify-between mb-3 border-b border-zinc-900 pb-2">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-emerald-400 fill-emerald-500/20" />
          <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-zinc-300">Redis Speed Layer</h4>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
          <span className="text-[10px] font-mono text-emerald-400">EDGE_OK</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5 mb-3 text-left">
        <div>
          <span className="text-[10px] text-zinc-500 font-mono block uppercase">Fetch Latency</span>
          <span className={`text-xl font-mono font-extrabold transition-all duration-300 ${
            latencyMs < 30 ? 'text-emerald-400 glow-text-emerald' : 'text-amber-400'
          } ${triggerBlink ? 'scale-105' : ''}`}>
            {latencyMs}ms
          </span>
        </div>
        <div>
          <span className="text-[10px] text-zinc-500 font-mono block uppercase">Cache Health</span>
          <span className="text-xl font-mono font-extrabold text-zinc-200">
            {cacheEfficiency}%
          </span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-zinc-900 pt-3 text-[10px] font-mono text-zinc-400">
        <div className="bg-[#111317] p-1.5 rounded border border-zinc-900 text-center">
          <span className="text-zinc-600 block text-[9px]">HITS (REDIS)</span>
          <span className="font-bold text-emerald-400">{redisCacheHits}</span>
        </div>
        <div className="bg-[#111317] p-1.5 rounded border border-zinc-900 text-center">
          <span className="text-zinc-600 block text-[9px]">MISS (DB)</span>
          <span className="font-bold text-amber-500">{redisCacheMisses}</span>
        </div>
        <div className="bg-[#111317] p-1.5 rounded border border-zinc-900 text-center">
          <span className="text-zinc-600 block text-[9px]">QUEUE SIZE</span>
          <span className={`font-bold ${redisQueueSize > 0 ? 'text-purple-400 animate-pulse' : 'text-zinc-500'}`}>
            {redisQueueSize}
          </span>
        </div>
      </div>
    </div>
  )
}
