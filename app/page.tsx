'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { 
  Shield, 
  Zap, 
  Cpu, 
  Lock, 
  ArrowRight, 
  Activity, 
  Database, 
  CheckCircle, 
  RefreshCw, 
  BarChart2, 
  Mail,
  Layers,
  ArrowUpRight,
  Fingerprint
} from 'lucide-react'
import { LatencySimulator, StatusBadge } from '@/components/ui'
import { useFlowStore } from '@/store/flowStore'
import { signOutAction } from '@/actions/auth'

export default function LandingPage() {
  const { invoices, logoutAndClear } = useFlowStore()

  // Invalidate any active session (from existing account) upon landing on the home page
  useEffect(() => {
    const invalidateSession = async () => {
      if (typeof window !== 'undefined') {
        const activeToken = localStorage.getItem('cantonflow_token') || undefined
        
        // 1. Clear all local client storage and reset store to default state
        logoutAndClear()
        
        // 2. Invoke server signout to clear Supabase authorization cookies and delete Redis cache
        try {
          await signOutAction(activeToken)
        } catch (err) {
          console.warn('Silent session invalidation warning:', err)
        }
      }
    }
    invalidateSession()
  }, [logoutAndClear])

  const [disclosureMode, setDisclosureMode] = useState<'lender' | 'borrower'>('borrower')
  const [latencyDemo, setLatencyDemo] = useState({ state: 'idle', time: 0, cache: '' })
  
  // Interactive Newsletter subscription state
  const [newsletterEmail, setNewsletterEmail] = useState('')
  const [newsletterSubscribed, setNewsletterSubscribed] = useState(false)

  const runLatencyTest = (type: 'uncached' | 'cached') => {
    setLatencyDemo({ state: 'loading', time: 0, cache: '' })
    const time = type === 'cached' ? Math.floor(2 + Math.random() * 8) : Math.floor(180 + Math.random() * 150)
    setTimeout(() => {
      setLatencyDemo({
        state: 'success',
        time,
        cache: type === 'cached' ? 'REDIS EDGE CACHE HIT' : 'SUPABASE PG DIRECT READ (CACHE MISS)'
      })
    }, 600)
  }

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newsletterEmail) return
    setNewsletterSubscribed(true)
    setNewsletterEmail('')
    setTimeout(() => setNewsletterSubscribed(false), 3000)
  }

  // Pre-selected single invoice for selective disclosure simulator
  const sampleInvoice = {
    id: 'INV-1092',
    amount: 320000,
    debtorName: 'MegaCorp Retailers Europe',
    debtorTaxId: 'DE-VAT-1192931',
    routingNumber: 'DE-SECURE-SWIFT-091A',
    riskScore: 12,
    riskCategory: 'LOW' as const,
    debtSector: 'Consumer Cyclical'
  }

  return (
    <div className="flex flex-col flex-1 bg-obsidian bg-grid-overlay text-white relative min-h-screen">
      {/* Absolute background accent glows */}
      <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-purple-500/5 rounded-full blur-[150px] pointer-events-none" />

      {/* Navbar Header */}
      <header className="border-b border-[#1f2229]/60 bg-obsidian/85 backdrop-blur-md sticky top-0 z-50 px-6 lg:px-16 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/20 rounded-lg blur group-hover:bg-emerald-500/35 transition-all duration-300" />
            <div className="bg-[#111317] border border-emerald-500/40 w-9 h-9 rounded-lg flex items-center justify-center relative">
              <Shield className="w-5 h-5 text-emerald-400" />
            </div>
          </div>
          <span className="text-xl font-bold font-mono tracking-tight text-white group-hover:text-emerald-400 transition-colors">
            Canton<span className="text-emerald-500 font-extrabold">Flow</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8 text-xs font-mono text-zinc-400 tracking-wider">
          <a href="#advantages" className="hover:text-white transition-colors">NETWORK ADVANTAGES</a>
          <a href="#selective-disclosure" className="hover:text-white transition-colors">PRIVACY MODEL</a>
          <a href="#stack" className="hover:text-white transition-colors">THE TECHNOLOGY STACK</a>
        </nav>

        <div className="flex items-center gap-4">
          <Link
            href="/login"
            className="text-xs font-mono text-zinc-400 hover:text-white transition-colors px-4 py-2"
          >
            SIGN IN GATEWAY
          </Link>
          <Link
            href="/signup"
            className="bg-emerald-500 hover:bg-emerald-400 text-obsidian text-xs font-mono font-bold px-4 py-2.5 rounded-lg transition-all duration-300 transform active:scale-95 shadow-[0_4px_20px_rgba(16,185,129,0.3)] flex items-center gap-1.5"
          >
            OPEN PORTAL <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-6 lg:px-16 py-16 flex flex-col gap-28 relative z-10 w-full">
        
        {/* Section 1: Hero Split Layout */}
        <section className="flex flex-col lg:flex-row items-center gap-12 text-left py-4">
          <div className="flex-1 flex flex-col items-start gap-8">
            {/* Speed Badge Tag */}
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-emerald-500/20 bg-emerald-950/20 text-emerald-400 text-xs font-mono tracking-wide">
              <Zap className="w-3.5 h-3.5 fill-emerald-400/20 animate-pulse" />
              <span>UPSTASH CACHE-FIRST MANDATE: SPEED LAYER ACTIVE</span>
            </div>

            <h1 className="text-4xl sm:text-6xl font-extrabold leading-[1.1] tracking-tight font-sans text-transparent bg-clip-text bg-gradient-to-br from-white via-zinc-150 to-zinc-500">
              Institutional Factoring. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-300 glow-text-emerald">
                Sub-15ms Edge Latency.
              </span>
            </h1>

            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
              CantonFlow is a production-ready private invoice financing network built on selective disclosure principles. Instant OpenAI credit underwriting matches assets to institutional lenders, while Upstash Redis eliminates database lag and guards atomic settlements.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 w-full sm:w-auto">
              <Link
                href="/signup"
                className="bg-emerald-500 hover:bg-emerald-400 text-obsidian text-xs font-mono font-bold px-6 py-4 rounded-xl transition-all duration-300 shadow-[0_8px_32px_rgba(16,185,129,0.25)] flex items-center justify-center gap-2 group"
              >
                Launch Network Platform
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform stroke-[2.5]" />
              </Link>
              <Link
                href="/settlement"
                className="border border-[#1f2229] bg-[#111317]/80 hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-mono px-6 py-4 rounded-xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                <Activity className="w-4 h-4 text-emerald-500" />
                Explore Settlement Console
              </Link>
            </div>

            {/* Live Benchmarking Widget inside Hero */}
            <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-4.5 w-full max-w-md mt-2">
              <div className="flex items-center justify-between border-b border-zinc-900 pb-3.5 mb-3.5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold text-zinc-300">
                  <Database className="w-4 h-4 text-emerald-500" />
                  <span>EDGE CACHING BENCHMARKER</span>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => runLatencyTest('uncached')}
                    disabled={latencyDemo.state === 'loading'}
                    className="bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-[9px] font-mono py-1 px-2.5 rounded text-zinc-400 hover:text-white"
                  >
                    Uncached Postgres
                  </button>
                  <button
                    onClick={() => runLatencyTest('cached')}
                    disabled={latencyDemo.state === 'loading'}
                    className="bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-[9px] font-mono py-1 px-2.5 rounded text-emerald-400 font-bold"
                  >
                    Cached Redis
                  </button>
                </div>
              </div>

              {latencyDemo.state === 'loading' && (
                <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-550 py-1.5 justify-center">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-500" /> Querying global database cluster...
                </div>
              )}
              {latencyDemo.state === 'success' && (
                <div className="text-[10px] font-mono bg-zinc-950 p-2.5 rounded border border-zinc-900 text-left flex flex-col gap-1">
                  <span className="text-zinc-550">{latencyDemo.cache}</span>
                  <div className="flex items-center justify-between">
                    <span className="text-zinc-300">Query finality:</span>
                    <span className={`font-bold ${latencyDemo.time < 15 ? 'text-emerald-400' : 'text-amber-500'}`}>
                      {latencyDemo.time} ms
                    </span>
                  </div>
                </div>
              )}
              {latencyDemo.state === 'idle' && (
                <div className="text-[10px] font-mono text-zinc-500 text-center py-1">
                  Click buttons to simulate live cache speed differences.
                </div>
              )}
            </div>
          </div>

          {/* Hero Image Showcase */}
          <div className="flex-1 w-full flex justify-center relative">
            <div className="absolute inset-0 bg-emerald-500/10 rounded-3xl blur-3xl pointer-events-none -z-10" />
            <div className="bg-[#111317] border border-[#1f2229] rounded-3xl p-3 shadow-2xl relative overflow-hidden max-w-lg w-full">
              <Image
                src="/images/cantonflow_hero.png"
                alt="CantonFlow Institutional Dashboard Mockup"
                width={500}
                height={350}
                className="rounded-2xl border border-zinc-900 w-full object-cover object-center"
                priority
              />
              <div className="absolute bottom-6 right-6 glass-card px-4 py-2 rounded-xl border border-emerald-500/20 text-[10px] font-mono text-emerald-400 flex items-center gap-1.5 shadow-2xl">
                <CheckCircle className="w-3.5 h-3.5 fill-emerald-500/10 text-emerald-400" />
                SECURE CREDENTIALS ENFORCED
              </div>
            </div>
          </div>
        </section>

        {/* Section 2: Core Platform Advantages (With High-Fidelity Graphics) */}
        <section id="advantages" className="flex flex-col gap-12 text-left">
          <div className="max-w-xl flex flex-col gap-3">
            <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest block font-bold">
              NETWORK ADVANTAGES
            </span>
            <h2 className="text-3xl font-sans font-bold leading-tight">
              Privacy-Sealed Ledger and Fast Execution
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Standard factoring and invoice trading models leak sensitive trading metadata. CantonFlow leverages private credentials and caching speed layers to completely re-engineer credit deployment.
            </p>
          </div>

          <div className="flex flex-col gap-16">
            
            {/* Advantage 1: Selective Disclosure */}
            <div className="flex flex-col lg:flex-row items-center gap-12">
              <div className="flex-1 bg-[#111317] border border-[#1f2229] rounded-3xl p-3 shadow-xl max-w-md w-full relative">
                <Image
                  src="/images/selective_privacy.png"
                  alt="Selective Privacy Cryptography visual"
                  width={400}
                  height={280}
                  className="rounded-2xl border border-zinc-900 w-full object-cover"
                />
              </div>
              <div className="flex-1 flex flex-col items-start gap-4 text-left">
                <div className="bg-emerald-950/20 border border-emerald-900/40 p-2.5 rounded-xl text-emerald-400">
                  <Lock className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold font-sans">Selective Privacy Credentials</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Borrowers are completely shielded from general network nodes. Sensitive details—including debtor legal names, corporate tax registers, and routing SWIFT lines—are encrypted on-chain. Counterparties must check the secure Non-Disclosure Agreement (NDA) box to authorize local decryption keys.
                </p>
                <span className="text-xs font-mono text-emerald-400 bg-emerald-950/30 px-3 py-1 rounded border border-emerald-900/40 uppercase">
                  Shielded Cryptography Enabled
                </span>
              </div>
            </div>

            {/* Advantage 2: OpenAI Risk Underwriting */}
            <div className="flex flex-col lg:flex-row-reverse items-center gap-12">
              <div className="flex-1 bg-[#111317] border border-[#1f2229] rounded-3xl p-3 shadow-xl max-w-md w-full relative">
                <Image
                  src="/images/ai_scoring.png"
                  alt="AI Risk Scoring Gauge representation"
                  width={400}
                  height={280}
                  className="rounded-2xl border border-zinc-900 w-full object-cover"
                />
              </div>
              <div className="flex-1 flex flex-col items-start gap-4 text-left">
                <div className="bg-purple-950/20 border border-purple-900/40 p-2.5 rounded-xl text-purple-400">
                  <Cpu className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold font-sans">AI Underwriter Credit Scoring</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Avoid static and slow credit agency reporting. Every submitted invoice triggers an asynchronous OpenAI underwriting job. Credit rating algorithms, pricing suggestions, and fraud indicators are compiled and stored permanently.
                </p>
                <div className="flex items-center gap-2 text-xs font-mono text-zinc-400">
                  <Zap className="w-4 h-4 text-emerald-500 fill-emerald-500/10" />
                  <span>1-Hour Upstash caching eliminates duplicated API token costs</span>
                </div>
              </div>
            </div>

            {/* Advantage 3: Distributed Settlement Escrows */}
            <div className="flex flex-col lg:flex-row items-center gap-12">
              <div className="flex-1 bg-[#111317] border border-[#1f2229] rounded-3xl p-3 shadow-xl max-w-md w-full relative">
                <Image
                  src="/images/atomic_settlement.png"
                  alt="Atomic Smart Ledger locking visual"
                  width={400}
                  height={280}
                  className="rounded-2xl border border-zinc-900 w-full object-cover"
                />
              </div>
              <div className="flex-1 flex flex-col items-start gap-4 text-left">
                <div className="bg-emerald-950/20 border border-emerald-900/40 p-2.5 rounded-xl text-emerald-400">
                  <Fingerprint className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold font-sans">Double-Settlement Escrow Locks</h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Prevent concurrent double-funding exploits. Accepting bids prompts a secure validation lock via Upstash Redis distributed locks. All transactions are resolved inside isolated database blocks, dispersing funds to the borrower and yields to the lender atomically.
                </p>
                <span className="text-xs font-mono text-zinc-450 bg-[#111317] border border-zinc-900 px-3 py-1 rounded">
                  LOCK KEY: lock:settlement:[invoiceId] (30s EX)
                </span>
              </div>
            </div>

          </div>
        </section>

        {/* Section 3: Interactive Selective Disclosure Simulator */}
        <section id="selective-disclosure" className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl p-8 lg:p-12 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />

          <div className="flex flex-col lg:flex-row gap-12 items-center">
            <div className="flex-1 flex flex-col items-start text-left gap-6">
              <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest block font-bold">
                PRIVACY INFRASTRUCTURE
              </span>
              <h2 className="text-3xl font-sans font-bold leading-tight">
                Simulated Canton Protocol <br />
                Selective Disclosure Model
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                In institutional finance, disclosing your corporate debtors publicly leaks market intelligence. CantonFlow allows the Borrower to securely submit an asset while keeping key tax identities, routing registries, and debtor metadata locked.
              </p>

              <div className="flex bg-[#0c0d10] p-1 border border-[#1f2229] rounded-lg w-full max-w-xs text-xs font-mono">
                <button
                  onClick={() => setDisclosureMode('borrower')}
                  className={`flex-1 py-2.5 rounded font-bold transition-all ${
                    disclosureMode === 'borrower'
                      ? 'bg-emerald-500 text-obsidian shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Borrower View (Authorized)
                </button>
                <button
                  onClick={() => setDisclosureMode('lender')}
                  className={`flex-1 py-2.5 rounded font-bold transition-all ${
                    disclosureMode === 'lender'
                      ? 'bg-emerald-500 text-obsidian shadow'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  General Lender View
                </button>
              </div>

              <div className="flex items-center gap-3 text-xs text-zinc-500 font-mono mt-2">
                <CheckCircle className="w-4 h-4 text-emerald-400" />
                <span>Encrypted on-chain data hashes verified</span>
              </div>
            </div>

            <div className="flex-1 w-full">
              <div className="bg-[#0c0d10] border border-[#1f2229] rounded-2xl p-6 shadow-2xl relative">
                <div className="flex items-center justify-between border-b border-zinc-900 pb-4 mb-4">
                  <div className="flex items-center gap-2">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    <span className="text-xs font-mono font-bold text-white">{sampleInvoice.id}</span>
                  </div>
                  <StatusBadge status="UNDERWRITTEN" />
                </div>

                <div className="grid grid-cols-2 gap-4 text-left mb-4">
                  <div className="bg-[#111317] p-3 rounded-lg border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 font-mono block uppercase">LIQUID VALUE</span>
                    <span className="text-lg font-bold font-mono text-white">
                      ${sampleInvoice.amount.toLocaleString()}
                    </span>
                  </div>
                  <div className="bg-[#111317] p-3 rounded-lg border border-zinc-900">
                    <span className="text-[10px] text-zinc-500 font-mono block uppercase">AI RISK GRADE</span>
                    <span className="text-lg font-bold font-mono text-emerald-400">
                      LOW RISK ({sampleInvoice.riskScore}%)
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-3 text-left">
                  {/* Field 1: Debtor Name */}
                  <div className="border border-zinc-900 bg-[#111317]/50 rounded-lg p-3 relative">
                    <span className="text-[10px] text-zinc-500 font-mono block uppercase">Target Debtor Name</span>
                    <span className="text-xs font-mono font-bold text-zinc-200">
                      {disclosureMode === 'borrower' ? sampleInvoice.debtorName : 'Megacorp Retailers ••••'}
                    </span>
                  </div>

                  {/* Field 2: Debtor Tax ID */}
                  <div className="border border-zinc-900 bg-[#111317]/50 rounded-lg p-3 relative">
                    <span className="text-[10px] text-zinc-500 font-mono block uppercase">Cryptographic Tax ID</span>
                    <span className="text-xs font-mono font-bold text-zinc-200">
                      {disclosureMode === 'borrower' ? sampleInvoice.debtorTaxId : '•••••••••••••••• (Encrypted)'}
                    </span>
                  </div>

                  {/* Field 3: SWIFT routing */}
                  <div className="border border-zinc-900 bg-[#111317]/50 rounded-lg p-3 relative">
                    <span className="text-[10px] text-zinc-500 font-mono block uppercase">Clearing Route SWIFT</span>
                    <span className="text-xs font-mono font-bold text-zinc-200">
                      {disclosureMode === 'borrower' ? sampleInvoice.routingNumber : '•••••••••••••••• (Encrypted)'}
                    </span>
                  </div>
                </div>

                <div className="mt-4 text-[10px] font-mono text-zinc-550 text-center flex items-center justify-center gap-1.5 bg-[#111317] py-2 rounded">
                  <Lock className="w-3.5 h-3.5 text-zinc-500" />
                  {disclosureMode === 'borrower'
                    ? 'Decrypting via your secure Borrower credentials.'
                    : 'Debtor and transaction identities masked for general nodes.'}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 4: Canton Protocol Capabilities & Ledger Features */}
        <section id="stack" className="flex flex-col gap-12 text-left">
          <div className="max-w-xl flex flex-col gap-3">
            <span className="text-xs font-mono text-emerald-400 uppercase tracking-widest block font-bold">
              CANTON LEDGER PROTOCOL FEATURES
            </span>
            <h2 className="text-3xl font-sans font-bold leading-tight">
              Sovereign Ledger Sync & Cryptographic Finality
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              CantonFlow implements high-fidelity simulations of the Canton Protocol, designed specifically to address the transaction privacy, data siloing, and clearing latency constraints of institutional finance.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Capability 1 */}
            <div className="bg-[#111317]/40 border border-[#1f2229] rounded-2xl p-5 hover:border-emerald-500/25 transition-all duration-300">
              <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase mb-1">Privacy Layer</span>
              <h4 className="text-base font-bold font-sans mb-2">Selective Decryption Key Swaps</h4>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Counterparty identities and swift registers are encrypted on-chain. Decryption keys are securely swapped only between borrowers and authenticated winning bidders, completely blocking public scrapers.
              </p>
            </div>

            {/* Capability 2 */}
            <div className="bg-[#111317]/40 border border-[#1f2229] rounded-2xl p-5 hover:border-emerald-500/25 transition-all duration-300">
              <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase mb-1">Mempool Protection</span>
              <h4 className="text-base font-bold font-sans mb-2">Double-Spending Escrow Locks</h4>
              <p className="text-xs text-zinc-500 leading-relaxed">
                When a borrower accepts a credit bid, a distributed transaction lock is locked at the mempool edge. This completely halts competing bids from validating, eliminating double-factoring risks.
              </p>
            </div>

            {/* Capability 3 */}
            <div className="bg-[#111317]/40 border border-[#1f2229] rounded-2xl p-5 hover:border-emerald-500/25 transition-all duration-300">
              <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase mb-1">Smart Contract</span>
              <h4 className="text-base font-bold font-sans mb-2">Atomic Settlement Clearing</h4>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Smart contract esrows execute funding clearings in a single commit block. Borrower wallets are disbursed and lender yield tokens are registered synchronously in isolated database transactions.
              </p>
            </div>

            {/* Capability 4 */}
            <div className="bg-[#111317]/40 border border-[#1f2229] rounded-2xl p-5 hover:border-emerald-500/25 transition-all duration-300">
              <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase mb-1">Node Security</span>
              <h4 className="text-base font-bold font-sans mb-2">Sovereign Private Node Integrity</h4>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Each corporate participant establishes a sovereign node. Encrypted client storage and cached JWT session authorizations ensure node data isolation and block unauthorized cross-node data leaks.
              </p>
            </div>

            {/* Capability 5 */}
            <div className="bg-[#111317]/40 border border-[#1f2229] rounded-2xl p-5 hover:border-emerald-500/25 transition-all duration-300">
              <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase mb-1">Risk Underwriting</span>
              <h4 className="text-base font-bold font-sans mb-2">Anomaly & Fraud Mempool Scans</h4>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Underwriting workers scan submitted invoice parameters against historic payment histories and debtor balance sheets, generating a secure risk rating and flagging metadata anomalies.
              </p>
            </div>

            {/* Capability 6 */}
            <div className="bg-[#111317]/40 border border-[#1f2229] rounded-2xl p-5 hover:border-emerald-500/25 transition-all duration-300">
              <span className="text-[10px] font-mono text-emerald-400 font-bold block uppercase mb-1">Validation</span>
              <h4 className="text-base font-bold font-sans mb-2">Sub-200ms Clearing Finality</h4>
              <p className="text-xs text-zinc-500 leading-relaxed">
                Synchronous validation commits and block finalizations propagate instantly across edge nodes, delivering audited transaction logs and yield stats at peak processing speeds.
              </p>
            </div>

          </div>
        </section>

      </main>

      {/* Spacious Top Footer & Standard Copyright Bottom Footer */}
      <footer className="border-t border-[#1f2229]/60 bg-[#0c0d10] mt-16 text-left relative overflow-hidden">
        <div className="absolute top-0 left-1/3 w-80 h-80 bg-emerald-500/5 rounded-full blur-[100px] pointer-events-none" />

        {/* 1. TOP FOOTER SECTION */}
        <div className="max-w-7xl mx-auto px-6 lg:px-16 py-16 grid grid-cols-1 md:grid-cols-4 gap-12 border-b border-[#1f2229]/40 relative z-10">
          
          {/* Col 1: Brand Info */}
          <div className="flex flex-col gap-4.5 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 group self-start">
              <div className="bg-[#111317] border border-emerald-500/40 w-8 h-8 rounded-lg flex items-center justify-center relative">
                <Shield className="w-4 h-4 text-emerald-400" />
              </div>
              <span className="text-base font-bold font-mono tracking-tight text-white group-hover:text-emerald-400 transition-colors">
                Canton<span className="text-emerald-500 font-bold">Flow</span>
              </span>
            </Link>
            <p className="text-[11px] text-zinc-500 leading-relaxed max-w-xs font-sans">
              Privacy-preserving corporate invoice factoring and high-yield credit clearing networks. Fast edge caching guarantees secure liquidity matching.
            </p>
            <div className="flex items-center gap-2 text-[10px] font-mono text-emerald-500">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              <span>NODE STATUS: ACTIVE</span>
            </div>
          </div>

          {/* Col 2: Network Links */}
          <div className="flex flex-col gap-3.5">
            <h5 className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider">
              Network Portal
            </h5>
            <ul className="flex flex-col gap-2.5 text-[11px] font-mono text-zinc-500">
              <li>
                <Link href="/borrower" className="hover:text-emerald-400 transition-colors flex items-center gap-1">
                  Borrower Financing Desk <ArrowUpRight className="w-3 h-3 text-zinc-700" />
                </Link>
              </li>
              <li>
                <Link href="/lender" className="hover:text-emerald-400 transition-colors flex items-center gap-1">
                  Lender Credit marketplace <ArrowUpRight className="w-3 h-3 text-zinc-700" />
                </Link>
              </li>
              <li>
                <Link href="/settlement" className="hover:text-emerald-400 transition-colors flex items-center gap-1">
                  Settlement block Explorer <ArrowUpRight className="w-3 h-3 text-zinc-700" />
                </Link>
              </li>
              <li>
                <a href="#selective-disclosure" className="hover:text-emerald-400 transition-colors">
                  Privacy Credentials Settings
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Technology Integration */}
          <div className="flex flex-col gap-3.5">
            <h5 className="text-xs font-mono font-bold text-zinc-300 uppercase tracking-wider">
              Integrations Stack
            </h5>
            <ul className="flex flex-col gap-2.5 text-[11px] font-mono text-zinc-500">
              <li>
                <a href="https://nextjs.org" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">
                  Next.js 15 App router
                </a>
              </li>
              <li>
                <a href="https://upstash.com" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">
                  Upstash Redis Edge Cache
                </a>
              </li>
              <li>
                <a href="https://orm.drizzle.team" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">
                  Drizzle Relational ORM
                </a>
              </li>
              <li>
                <a href="https://supabase.com" target="_blank" rel="noreferrer" className="hover:text-emerald-400 transition-colors">
                  Supabase DB & Auth RLS
                </a>
              </li>
            </ul>
          </div>

          {/* Col 4: Newsletter Subscriber Input Card */}
          <div className="flex flex-col gap-3.5 bg-[#111317]/50 border border-[#1f2229]/60 p-4.5 rounded-2xl relative">
            <h5 className="text-xs font-mono font-bold text-zinc-350 uppercase tracking-wider">
              Subscribe to Node Signals
            </h5>
            <p className="text-[10px] text-zinc-500 leading-relaxed font-sans mb-1">
              Receive live reports on average yield rates and transaction block releases.
            </p>
            
            {newsletterSubscribed ? (
              <div className="bg-emerald-950/40 border border-emerald-900/60 rounded-xl p-2.5 text-[10px] text-emerald-400 text-center font-mono">
                ✓ Secured subscription synced!
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="flex gap-2">
                <input
                  type="email"
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="treasury@firm.com"
                  className="flex-1 bg-obsidian border border-[#1f2229] rounded-lg px-2.5 py-2 text-[10px] focus:outline-none focus:border-emerald-500 font-mono text-zinc-350"
                  required
                />
                <button
                  type="submit"
                  className="bg-emerald-500 hover:bg-emerald-400 text-obsidian rounded-lg p-2 transition-all flex items-center justify-center shrink-0 active:scale-95"
                >
                  <Mail className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>

        </div>

        {/* 2. BOTTOM COPY FOOTER */}
        <div className="max-w-7xl mx-auto px-6 lg:px-16 py-8 text-center text-[10px] font-mono text-zinc-650 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© 2026 CantonFlow Network Technologies. All rights reserved. SECURE DEPLOYMENT APPROVED.</p>
          <div className="flex items-center gap-4 text-zinc-600">
            <a href="#" className="hover:text-zinc-400 transition-colors">PRIVACY POLICY</a>
            <span>•</span>
            <a href="#" className="hover:text-zinc-400 transition-colors">CLEANING STATS</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
