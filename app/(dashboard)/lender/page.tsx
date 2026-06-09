'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { 
  TrendingUp, 
  DollarSign, 
  Award, 
  SlidersHorizontal, 
  Search, 
  ArrowRight, 
  Cpu, 
  Activity, 
  Percent, 
  FileText,
  BadgeAlert
} from 'lucide-react'
import { useFlowStore } from '@/store/flowStore'
import { StatusBadge } from '@/components/ui'
import { 
  ResponsiveContainer, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  PieChart, 
  Pie, 
  Cell 
} from 'recharts'

export default function LenderDashboard() {
  const { 
    currentUser, 
    invoices, 
    offers, 
    transactions,
    viewsLeaderboard
  } = useFlowStore()

  // Filter States
  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] = useState<'ALL' | 'LOW' | 'MEDIUM' | 'HIGH'>('ALL')
  const [amountFilter, setAmountFilter] = useState<'ALL' | 'UNDER_250K' | 'ABOVE_250K'>('ALL')
  const [sortBy, setSortBy] = useState<'YIELD_DESC' | 'AMOUNT_DESC' | 'DUEDATE_ASC'>('YIELD_DESC')

  // Calculate Lender's portfolio stats
  // We assume the lender has accepted offers
  const lenderAcceptedOffers = offers.filter(o => o.lenderId === currentUser.id && o.status === 'ACCEPTED')
  
  // Portfolios value
  const portfolioValue = lenderAcceptedOffers.reduce((sum, o) => sum + o.amountOffered, 0)
  
  // Weighted APR
  const totalWeight = lenderAcceptedOffers.reduce((sum, o) => sum + (o.amountOffered * o.interestRate), 0)
  const weightedAPR = portfolioValue > 0 ? (totalWeight / portfolioValue) : 4.2 // Fallback to market average

  const activeFundedCount = lenderAcceptedOffers.length

  // Filter marketplace invoices (Only status UNDERWRITTEN invoices are open for bids)
  const marketplaceInvoices = invoices.filter(inv => {
    // Keep only open underwritten invoices
    if (inv.status !== 'UNDERWRITTEN') return false
    
    // Search
    const matchesSearch = inv.id.toLowerCase().includes(search.toLowerCase()) || 
      (inv.aiSummary && inv.aiSummary.toLowerCase().includes(search.toLowerCase()))
    
    // Risk Filter
    const matchesRisk = riskFilter === 'ALL' || inv.riskCategory === riskFilter
    
    // Amount Filter
    const matchesAmount = amountFilter === 'ALL' || 
      (amountFilter === 'UNDER_250K' ? inv.amount <= 250000 : inv.amount > 250000)

    return matchesSearch && matchesRisk && matchesAmount
  })

  // Sort marketplace
  const sortedMarketplace = [...marketplaceInvoices].sort((a, b) => {
    if (sortBy === 'YIELD_DESC') {
      // Approximate APR from risk score: low risk = 3.5%, high risk = 8.5%
      const yieldA = a.riskScore ? (3 + (a.riskScore / 15)) : 4
      const yieldB = b.riskScore ? (3 + (b.riskScore / 15)) : 4
      return yieldB - yieldA
    }
    if (sortBy === 'AMOUNT_DESC') {
      return b.amount - a.amount
    }
    if (sortBy === 'DUEDATE_ASC') {
      return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime()
    }
    return 0
  })

  // Outstanding bids placed by this lender
  const lenderBids = offers.filter(o => o.lenderId === currentUser.id)

  // Recharts Mock Analytics Data
  const yieldHistory = [
    { month: 'Jan', yield: 3.8 },
    { month: 'Feb', yield: 4.0 },
    { month: 'Mar', yield: 4.1 },
    { month: 'Apr', yield: 4.3 },
    { month: 'May', yield: weightedAPR },
  ]

  const riskDistribution = [
    { name: 'Low Risk', value: invoices.filter(i => i.riskCategory === 'LOW').length, color: '#10b981' },
    { name: 'Medium Risk', value: invoices.filter(i => i.riskCategory === 'MEDIUM').length, color: '#f59e0b' },
    { name: 'High Risk', value: invoices.filter(i => i.riskCategory === 'HIGH').length, color: '#ef4444' },
  ]

  return (
    <div className="flex flex-col gap-8 text-left">
      {/* Title Header */}
      <div>
        <h1 className="text-2xl font-bold font-sans">Institutional Credit Board</h1>
        <p className="text-xs text-zinc-500 font-mono mt-1">
          LENDER_NODE // {currentUser.companyName.toUpperCase()}
        </p>
      </div>

      {/* Aggregate Yield Widgets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-emerald-950/20 border border-emerald-900/40 w-11 h-11 rounded-xl flex items-center justify-center text-emerald-400 shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Active Capital Deployed</span>
            <span className="text-xl font-bold font-mono text-emerald-400 glow-text-emerald">
              ${portfolioValue.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-purple-950/20 border border-purple-900/40 w-11 h-11 rounded-xl flex items-center justify-center text-purple-400 shrink-0">
            <Percent className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Weighted Portfolio Yield</span>
            <span className="text-xl font-bold font-mono text-purple-400">
              {weightedAPR.toFixed(2)}% APR
            </span>
          </div>
        </div>

        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-zinc-900 border border-zinc-800 w-11 h-11 rounded-xl flex items-center justify-center text-zinc-400 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Funded Invoices Count</span>
            <span className="text-xl font-bold font-mono text-white">
              {activeFundedCount} Assets
            </span>
          </div>
        </div>
      </div>

      {/* Visual Recharts Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Yield Area Chart */}
        <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl p-6 lg:col-span-2 text-left flex flex-col justify-between min-h-[300px]">
          <div className="mb-4">
            <h4 className="text-xs font-mono font-bold text-zinc-450 uppercase tracking-wider">
              Historical Portfolio Yield Growth
            </h4>
            <span className="text-[10px] text-zinc-550 font-mono block mt-0.5">
              5-MONTH MOVING AVERAGE APR %
            </span>
          </div>
          
          <div className="h-44 w-full text-xs">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={yieldHistory} margin={{ top: 5, right: 10, left: -25, bottom: 0 }}>
                <defs>
                  <linearGradient id="yieldGlow" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="month" stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} />
                <YAxis stroke="#4b5563" fontSize={10} tickLine={false} axisLine={false} domain={[2, 6]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#0c0d10', borderColor: '#1f2229', color: '#fff' }}
                  labelClassName="font-mono text-zinc-500"
                />
                <Area type="monotone" dataKey="yield" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#yieldGlow)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Risk Distribution Pie Chart */}
        <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl p-6 text-left flex flex-col justify-between min-h-[300px]">
          <div>
            <h4 className="text-xs font-mono font-bold text-zinc-450 uppercase tracking-wider">
              Asset Registry Risk Grades
            </h4>
            <span className="text-[10px] text-zinc-550 font-mono block mt-0.5">
              MOCK UNDERWRITING DENSITY
            </span>
          </div>

          <div className="h-36 w-full flex items-center justify-center relative">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={riskDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={36}
                  outerRadius={50}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {riskDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#0c0d10', borderColor: '#1f2229', color: '#fff' }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl font-bold font-mono">{invoices.length}</span>
              <span className="text-[8px] text-zinc-500 font-mono uppercase">Total Assets</span>
            </div>
          </div>

          <div className="flex justify-around text-[10px] font-mono border-t border-zinc-900/60 pt-4">
            {riskDistribution.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-zinc-400">{item.name}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Invoice Marketplace */}
      <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl overflow-hidden flex flex-col gap-6">
        
        {/* Marketplace filters header */}
        <div className="p-6 border-b border-zinc-900 flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
                Private Invoice Marketplace
              </h3>
              <span className="text-[10px] font-mono text-zinc-500">
                Browse privacy-sealed invoice factoring opportunities.
              </span>
            </div>
            
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search index or keywords..."
                className="w-full bg-[#0c0d10] border border-[#1f2229] rounded-xl pl-9 pr-4 py-2 text-xs focus:outline-none focus:border-emerald-500 font-mono text-zinc-350"
              />
            </div>
          </div>

          {/* Advanced Sliders / Toggles bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-900/60 pt-4">
            <div className="flex flex-wrap items-center gap-3.5 text-[11px] font-mono">
              <div className="flex items-center gap-1 text-zinc-500 uppercase">
                <SlidersHorizontal className="w-3.5 h-3.5 text-zinc-500" />
                <span>RISK GRADE:</span>
              </div>
              <div className="flex bg-[#0c0d10] border border-zinc-900 rounded p-0.5">
                {(['ALL', 'LOW', 'MEDIUM', 'HIGH'] as const).map(cat => (
                  <button
                    key={cat}
                    onClick={() => setRiskFilter(cat)}
                    className={`px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
                      riskFilter === cat
                        ? 'bg-emerald-500 text-obsidian'
                        : 'text-zinc-500 hover:text-zinc-300'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5 ml-2">
                <span className="text-zinc-500 uppercase">AMOUNT:</span>
                <select
                  value={amountFilter}
                  onChange={(e) => setAmountFilter(e.target.value as any)}
                  className="bg-[#0c0d10] border border-[#1f2229] rounded p-1 text-[10px] text-zinc-300 focus:outline-none"
                >
                  <option value="ALL">ALL SIZES</option>
                  <option value="UNDER_250K">&lt; $250k</option>
                  <option value="ABOVE_250K">&gt; $250k</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] font-mono">
              <span className="text-zinc-500">SORT BY:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="bg-[#0c0d10] border border-[#1f2229] rounded p-1 text-[10px] text-zinc-300 focus:outline-none"
              >
                <option value="YIELD_DESC">EST. YIELD (APR)</option>
                <option value="AMOUNT_DESC">LIQUID VALUE</option>
                <option value="DUEDATE_ASC">MATURITY DATE</option>
              </select>
            </div>
          </div>
        </div>

        {/* Marketplace Invoices Table */}
        {sortedMarketplace.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center gap-3">
            <Activity className="w-10 h-10 text-zinc-700" />
            <p className="text-xs text-zinc-500 font-mono">No matching underwriting invoice assets found.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-900/80 text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                  <th className="p-4.5 pl-6">ASSET ID</th>
                  <th className="p-4.5">LIQUID AMOUNT</th>
                  <th className="p-4.5">MATURITY DATE</th>
                  <th className="p-4.5">EST. APR YIELD</th>
                  <th className="p-4.5">RISK GRADE</th>
                  <th className="p-4.5">POPULARITY</th>
                  <th className="p-4.5 pr-6 text-right">EVALUATION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {sortedMarketplace.map((invoice) => {
                  const estYield = invoice.riskScore ? (3 + (invoice.riskScore / 15)).toFixed(2) : '4.20'
                  const views = viewsLeaderboard[invoice.id] || invoice.views
                  
                  return (
                    <tr key={invoice.id} className="hover:bg-zinc-900/25 transition-colors">
                      <td className="p-4.5 pl-6 font-mono font-bold text-zinc-200">
                        {invoice.id}
                      </td>
                      <td className="p-4.5 font-mono font-bold text-zinc-200">
                        {invoice.amount.toLocaleString()} {invoice.currency}
                      </td>
                      <td className="p-4.5 text-zinc-400 font-mono">
                        {invoice.dueDate}
                      </td>
                      <td className="p-4.5 font-mono text-emerald-400 font-bold">
                        {estYield}%
                      </td>
                      <td className="p-4.5">
                        <StatusBadge status={invoice.riskCategory || 'LOW'} />
                      </td>
                      <td className="p-4.5 text-zinc-500 font-mono">
                        {views} views
                      </td>
                      <td className="p-4.5 pr-6 text-right">
                        <Link
                          href={`/invoice/${invoice.id}`}
                          className="bg-emerald-500 hover:bg-emerald-400 text-obsidian px-3.5 py-2 rounded-lg font-mono text-[10px] font-bold flex items-center gap-1.5 justify-center ml-auto w-max transition-all shadow-[0_4px_15px_rgba(16,185,129,0.15)] active:scale-95"
                        >
                          EVALUATE ASSET <ArrowRight className="w-3 h-3 stroke-[2.5]" />
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Lender Current Placed Bids Panel */}
      <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-zinc-900 flex items-center justify-between">
          <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
            Your Outstanding Financing Bids
          </h3>
          <span className="text-[10px] font-mono text-zinc-500">
            {lenderBids.length} CAPITAL OFFERS OUTSTANDING
          </span>
        </div>

        {lenderBids.length === 0 ? (
          <div className="py-12 text-center text-xs text-zinc-500 font-mono">
            No active bids placed. Submit offers on available assets above to earn yield.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-900/80 text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                  <th className="p-4.5 pl-6">BID ID</th>
                  <th className="p-4.5">INVOICE TARGET</th>
                  <th className="p-4.5">CAPITAL OFFERED</th>
                  <th className="p-4.5">PROPOSED APR</th>
                  <th className="p-4.5">PLACED DATE</th>
                  <th className="p-4.5 pr-6 text-right">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {lenderBids.map((bid) => (
                  <tr key={bid.id} className="hover:bg-zinc-900/25 transition-colors">
                    <td className="p-4.5 pl-6 font-mono font-bold text-zinc-200">
                      {bid.id}
                    </td>
                    <td className="p-4.5">
                      <Link href={`/invoice/${bid.invoiceId}`} className="font-mono text-emerald-400 hover:underline">
                        {bid.invoiceId}
                      </Link>
                    </td>
                    <td className="p-4.5 font-mono text-zinc-200">
                      ${bid.amountOffered.toLocaleString()}
                    </td>
                    <td className="p-4.5 font-mono text-zinc-350">
                      {bid.interestRate.toFixed(2)}% APR
                    </td>
                    <td className="p-4.5 text-zinc-500 font-mono">
                      {bid.createdAt.split('T')[0]}
                    </td>
                    <td className="p-4.5 pr-6 text-right">
                      <StatusBadge status={bid.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  )
}
