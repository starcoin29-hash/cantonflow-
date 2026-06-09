'use client'

import React from 'react'
import Link from 'next/link'
import { Shield, Zap, Lock, Cpu } from 'lucide-react'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 min-h-screen bg-obsidian text-white font-sans flex-col md:flex-row relative">
      {/* Absolute backdrop glow */}
      <div className="absolute top-1/4 left-1/4 w-72 h-72 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none" />

      {/* Left Column: Visual Showcase */}
      <div className="hidden md:flex md:w-1/2 bg-[#0c0d10] border-r border-[#1f2229]/60 flex-col justify-between p-12 relative overflow-hidden">
        {/* Grid pattern overlay */}
        <div className="absolute inset-0 bg-grid-overlay opacity-30 pointer-events-none" />
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 relative z-10 self-start group">
          <div className="bg-[#111317] border border-emerald-500/40 w-9 h-9 rounded-lg flex items-center justify-center relative">
            <Shield className="w-5 h-5 text-emerald-400" />
          </div>
          <span className="text-xl font-bold font-mono tracking-tight text-white group-hover:text-emerald-400 transition-colors">
            Canton<span className="text-emerald-500 font-extrabold">Flow</span>
          </span>
        </Link>

        {/* Dynamic Presentation info */}
        <div className="my-auto flex flex-col gap-8 relative z-10 max-w-md">
          <h2 className="text-3xl font-bold tracking-tight font-sans leading-tight">
            The Privacy Ledger built for <span className="text-emerald-400">Institutional Yield</span>.
          </h2>
          <p className="text-sm text-zinc-400 leading-relaxed">
            Authorized borrower credentials securely unlock access to private balance sheets while shielding strategic financial data from market scrapers.
          </p>

          <div className="flex flex-col gap-4.5">
            <div className="flex gap-4 items-start">
              <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-lg text-emerald-400 mt-1">
                <Lock className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-mono font-bold uppercase text-zinc-200">Selective Credentials</h4>
                <p className="text-xs text-zinc-500 leading-relaxed">Only authorized bidders see physical purchase records.</p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-lg text-purple-400 mt-1">
                <Cpu className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-mono font-bold uppercase text-zinc-200">AI Risk Scoring</h4>
                <p className="text-xs text-zinc-500 leading-relaxed">Continuous fraud and credit analytics cached via Upstash Redis.</p>
              </div>
            </div>

            <div className="flex gap-4 items-start">
              <div className="bg-zinc-900 border border-zinc-800 p-2.5 rounded-lg text-emerald-400 mt-1">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs font-mono font-bold uppercase text-zinc-200">Sub-100ms Perceived Loading</h4>
                <p className="text-xs text-zinc-500 leading-relaxed">Aggressive edge caching delivers responsive dashboard aggregates.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-[10px] font-mono text-zinc-600 relative z-10">
          CantonFlow v1.0.0 // SECURE NODE STABILIZED
        </div>
      </div>

      {/* Right Column: Active Auth Form */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12 bg-obsidian">
        <div className="w-full max-w-md flex flex-col gap-8">
          {/* Logo on small screens */}
          <Link href="/" className="flex md:hidden items-center gap-2 self-center group mb-4">
            <div className="bg-[#111317] border border-emerald-500/40 w-9 h-9 rounded-lg flex items-center justify-center relative">
              <Shield className="w-5 h-5 text-emerald-400" />
            </div>
            <span className="text-xl font-bold font-mono tracking-tight text-white">
              Canton<span className="text-emerald-500 font-extrabold">Flow</span>
            </span>
          </Link>

          {children}
        </div>
      </div>
    </div>
  )
}
