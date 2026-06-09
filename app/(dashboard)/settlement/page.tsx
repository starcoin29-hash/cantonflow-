'use client'

import React, { useState, useEffect } from 'react'
import { 
  Layers, 
  Database, 
  CheckCircle, 
  Clock, 
  ShieldCheck, 
  ArrowRight, 
  Zap,
  Activity,
  User,
  ExternalLink
} from 'lucide-react'
import { useFlowStore } from '@/store/flowStore'
import { StatusBadge } from '@/components/ui'

export default function SettlementConsole() {
  const { ledgerBlocks, invoices, transactions } = useFlowStore()
  
  // Calculate total transactions volume
  const totalVolume = transactions.reduce((sum, tx) => sum + tx.amount, 0)
  
  const [activeStep, setActiveStep] = useState(0)

  // Determine the active pipeline step based on the newest block in propagating/committed state
  useEffect(() => {
    if (ledgerBlocks.length === 0) {
      setActiveStep(0)
      return
    }

    const latestBlock = ledgerBlocks[0]
    if (latestBlock.action.includes('Created')) {
      setActiveStep(1)
    } else if (latestBlock.action.includes('Escrow Contract Initialized')) {
      setActiveStep(2)
    } else if (latestBlock.action.includes('Funds Escrow locked')) {
      setActiveStep(3)
    } else if (latestBlock.action.includes('Settlement Complete') || latestBlock.action.includes('Repayment')) {
      setActiveStep(4)
    } else {
      setActiveStep(0)
    }
  }, [ledgerBlocks])

  const pipelineSteps = [
    {
      title: '1. Offer Selected',
      desc: 'Borrower signs and matches financing bid terms.',
    },
    {
      title: '2. Ledger Lock Established',
      desc: 'Smart contract lock prevents double-settlement fraud.',
    },
    {
      title: '3. Cryptographic Key Swap',
      desc: 'Selective disclosure profiles sync private data keys.',
    },
    {
      title: '4. Escrow Deposit Confirmed',
      desc: 'Lender capital locked inside validation clearing escrow.',
    },
    {
      title: '5. Atomic Dispersal Sealed',
      desc: 'Canton ledger finalizes transfers. Asset sheet sealed.',
    }
  ]

  return (
    <div className="flex flex-col gap-8 text-left max-w-6xl mx-auto">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold font-sans">Canton Ledger Smart Settlement</h1>
        <p className="text-xs text-zinc-500 font-mono mt-1">
          SIMULATED CANTON LEDGER NODE SYSTEM // PRIVATE AUDIT PORTAL
        </p>
      </div>

      {/* Stats Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-[#1d2027] border border-zinc-800 w-11 h-11 rounded-xl flex items-center justify-center text-zinc-400 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Ledger Height</span>
            <span className="text-xl font-bold font-mono text-white">
              #{ledgerBlocks.length > 0 ? ledgerBlocks[0].blockHeight : '890212'}
            </span>
          </div>
        </div>

        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-emerald-950/20 border border-emerald-900/40 w-11 h-11 rounded-xl flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Clearing Finality</span>
            <span className="text-xl font-bold font-mono text-emerald-400 glow-text-emerald">
              ATOMIC (100%)
            </span>
          </div>
        </div>

        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-purple-950/20 border border-purple-900/40 w-11 h-11 rounded-xl flex items-center justify-center text-purple-400 shrink-0">
            <Activity className="w-5 h-5 text-purple-400" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Transactions Vol.</span>
            <span className="text-xl font-bold font-mono text-purple-400">
              ${totalVolume.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Canton Pipeline Stepper */}
      <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl p-6 lg:p-8">
        <div className="border-b border-zinc-900 pb-4 mb-6">
          <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
            Atomic Escrow Smart Pipeline Status
          </h3>
          <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
            REAL-TIME CONTRACT TRANSITION INDICATORS
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {pipelineSteps.map((step, idx) => {
            const isCompleted = idx < activeStep
            const isActive = idx === activeStep
            const isFuture = idx > activeStep

            return (
              <div 
                key={idx} 
                className={`border rounded-2xl p-4.5 transition-all duration-500 text-left flex flex-col gap-2 relative ${
                  isActive 
                    ? 'border-emerald-500 bg-emerald-500/5 glow-border shadow-[0_0_20px_rgba(16,185,129,0.08)]' 
                    : isCompleted
                      ? 'border-emerald-500/30 bg-[#111317]/30 opacity-70'
                      : 'border-zinc-900 bg-[#0c0d10]/40 opacity-40'
                }`}
              >
                {/* Visual Status Indicator Glow Circle */}
                <div className="flex items-center justify-between">
                  <span className={`w-2 h-2 rounded-full ${
                    isCompleted ? 'bg-emerald-500' :
                    isActive ? 'bg-emerald-400 animate-ping' : 'bg-zinc-800'
                  }`} />
                  <span className="text-[9px] font-mono text-zinc-500">STAGE {idx+1}</span>
                </div>

                <h4 className={`text-xs font-mono font-bold uppercase mt-1 ${
                  isActive ? 'text-emerald-400' : isCompleted ? 'text-zinc-300' : 'text-zinc-500'
                }`}>
                  {step.title}
                </h4>
                
                <p className="text-[10px] text-zinc-500 leading-relaxed font-sans">
                  {step.desc}
                </p>

                {isActive && (
                  <div className="absolute -bottom-1.5 -right-1.5 bg-emerald-500 text-obsidian rounded-full p-0.5 animate-bounce">
                    <Zap className="w-3.5 h-3.5 fill-emerald-500/20" />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Split section: Left Block Commits explorer // Right Audit transaction records */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Col: Blocks explorer */}
        <div className="lg:col-span-2 bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-zinc-900 flex items-center justify-between">
            <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
              Canton Block Commits Explorer
            </h3>
            <span className="text-[10px] font-mono text-emerald-400 animate-pulse flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5" /> LIVE MEMPOOL VERIFIED
            </span>
          </div>

          <div className="p-6 flex flex-col gap-4 overflow-y-auto max-h-[480px]">
            {ledgerBlocks.map((block) => (
              <div 
                key={block.blockHeight} 
                className="bg-obsidian border border-[#1f2229]/80 rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 text-xs font-mono hover:border-zinc-800 transition-all text-left"
              >
                <div className="flex gap-4.5 items-start">
                  <div className="bg-[#111317] border border-zinc-900 rounded-lg p-2.5 text-center min-w-[75px] text-zinc-300">
                    <span className="text-[8px] text-zinc-600 block leading-none">BLOCK</span>
                    <span className="font-bold text-xs mt-1 block">#{block.blockHeight}</span>
                  </div>
                  
                  <div className="flex flex-col gap-1 pr-4">
                    <span className="text-zinc-200 font-bold leading-relaxed">{block.action}</span>
                    <div className="flex items-center gap-3 text-[10px] text-zinc-500">
                      <span>Timestamp: {block.timestamp.replace('T', ' ').split('.')[0]}</span>
                      <span className="hidden sm:inline text-zinc-700">|</span>
                      <span>Asset: {block.invoiceId}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:items-end justify-between gap-2.5">
                  <span className="text-[9px] px-2 py-0.5 rounded bg-zinc-950 text-zinc-500 border border-zinc-900 font-mono truncate max-w-[130px]" title={block.hash}>
                    HASH: {block.hash}
                  </span>
                  
                  <span className={`text-[9px] font-bold py-0.5 px-2 rounded uppercase border w-max ${
                    block.status === 'SEALED' 
                      ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/60 shadow-[0_0_12px_rgba(16,185,129,0.06)]'
                      : block.status === 'PROPAGATING'
                        ? 'bg-amber-950/20 text-amber-400 border-amber-900/60 animate-pulse'
                        : 'bg-blue-950/20 text-blue-400 border-blue-900/60'
                  }`}>
                    {block.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Col: Transactions Audits */}
        <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl overflow-hidden flex flex-col">
          <div className="p-6 border-b border-zinc-900">
            <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
              Clearing Settlements Audits
            </h3>
            <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
              SETTLED BANK LEDGER ENTRIES
            </span>
          </div>

          <div className="p-6 flex flex-col gap-4 overflow-y-auto max-h-[480px]">
            {transactions.length === 0 ? (
              <div className="py-16 text-center text-xs font-mono text-zinc-650 flex flex-col items-center gap-2">
                <Clock className="w-8 h-8 text-zinc-850" />
                <span>No ledger transactions completed yet.</span>
              </div>
            ) : (
              transactions.map((tx) => (
                <div key={tx.id} className="bg-obsidian border border-[#1f2229]/60 rounded-xl p-4.5 flex flex-col gap-3.5 text-xs text-left">
                  <div className="flex justify-between items-start border-b border-zinc-900 pb-2">
                    <div>
                      <span className="text-[9px] text-zinc-600 font-mono block">TRANSFER ID</span>
                      <span className="font-mono font-bold text-zinc-300">{tx.id}</span>
                    </div>
                    <span className={`text-[10px] font-mono font-bold ${
                      tx.type === 'FUNDING' ? 'text-emerald-400' : 'text-purple-400'
                    }`}>
                      {tx.type}
                    </span>
                  </div>

                  <div className="flex flex-col gap-2 font-sans text-[11px] text-zinc-400">
                    <div className="flex justify-between">
                      <span className="text-zinc-600 font-mono text-[10px]">DEBTIOR SOURCE:</span>
                      <span className="text-zinc-300 font-bold truncate max-w-[150px]">{tx.fromUser}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-600 font-mono text-[10px]">RECEIVER DEST:</span>
                      <span className="text-zinc-300 font-bold truncate max-w-[150px]">{tx.toUser}</span>
                    </div>
                    <div className="flex justify-between border-t border-zinc-900/60 pt-2 mt-1">
                      <span className="text-zinc-600 font-mono text-[10px]">NET LIQUIDITY:</span>
                      <span className="text-white font-mono font-bold">${tx.amount.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] font-mono text-zinc-550 pt-1">
                    <span>Finality Sealed:</span>
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5 fill-emerald-500/10 text-emerald-400" /> COMPLETE
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  )
}
