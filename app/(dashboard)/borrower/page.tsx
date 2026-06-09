'use client'

import React, { useState } from 'react'
import { 
  Plus, 
  FileText, 
  DollarSign, 
  Tag, 
  Calendar, 
  Eye, 
  Lock, 
  AlertCircle, 
  RefreshCw, 
  ArrowRight, 
  Check, 
  ShieldAlert,
  Send,
  Building
} from 'lucide-react'
import { useFlowStore } from '@/store/flowStore'
import { StatusBadge, Skeleton } from '@/components/ui'
import Link from 'next/link'

export default function BorrowerDashboard() {
  const { 
    currentUser, 
    invoices, 
    offers, 
    createInvoice, 
    repayInvoice, 
    loadingStates,
    redisQueueSize
  } = useFlowStore()

  // State for Create Invoice Wizard
  const [wizardOpen, setWizardOpen] = useState(false)
  const [wizardStep, setWizardStep] = useState(1)
  
  // Form fields
  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [dueDate, setDueDate] = useState('2026-08-30')
  const [debtorName, setDebtorName] = useState('')
  const [debtorTaxId, setDebtorTaxId] = useState('')
  const [paymentRouting, setPaymentRouting] = useState('')
  const [rawMetadata, setRawMetadata] = useState('')
  
  // Privacy preferences
  const [maskTaxId, setMaskTaxId] = useState(true)
  const [maskDebtorName, setMaskDebtorName] = useState(true)
  const [maskRouting, setMaskRouting] = useState(true)

  const [formError, setFormError] = useState('')

  // Filter borrower's own invoices
  const borrowerInvoices = invoices.filter(inv => inv.borrowerId === currentUser.id)
  
  // Summary Aggregates
  const totalInvoiced = borrowerInvoices.reduce((sum, inv) => sum + inv.amount, 0)
  const totalFunded = borrowerInvoices.filter(i => i.status === 'FUNDED' || i.status === 'REPAID').reduce((sum, inv) => sum + inv.amount, 0)
  const pendingOffersCount = offers.filter(o => {
    const parentInv = invoices.find(inv => inv.id === o.invoiceId)
    return parentInv?.borrowerId === currentUser.id && o.status === 'PENDING'
  }).length

  const handleOpenWizard = () => {
    setAmount('')
    setDebtorName('')
    setDebtorTaxId('')
    setPaymentRouting('')
    setRawMetadata('')
    setWizardStep(1)
    setFormError('')
    setWizardOpen(true)
  }

  const handleNextStep = () => {
    if (wizardStep === 1) {
      if (!amount || Number(amount) <= 0) {
        setFormError('Please enter a valid invoice amount.')
        return
      }
      if (!debtorName) {
        setFormError('Please specify the target debtor legal entity.')
        return
      }
      setFormError('')
    }
    if (wizardStep === 2) {
      if (!debtorTaxId) {
        setFormError('debtor tax identification code is mandatory for private ledger encryption.')
        return
      }
      if (!paymentRouting) {
        setFormError('Verified transaction routing clearing coordinates required.')
        return
      }
      setFormError('')
    }
    setWizardStep(prev => prev + 1)
  }

  const handlePrevStep = () => {
    setFormError('')
    setWizardStep(prev => Math.max(1, prev - 1))
  }

  const handleSubmitInvoice = async () => {
    setFormError('')
    const numAmount = Number(amount)
    
    try {
      await createInvoice({
        amount: numAmount,
        currency,
        dueDate,
        encryptedCounterpartyData: {
          name: debtorName,
          taxId: debtorTaxId,
          paymentRouting,
          rawMetadata: rawMetadata || `Secured invoice PO entry from borrower: ${currentUser.companyName}`
        }
      })
      setWizardOpen(false)
    } catch (err) {
      setFormError('Cryptographic credential hashing failed. Please try again.')
    }
  }

  const handleRepay = async (invId: string) => {
    await repayInvoice(invId)
  }

  return (
    <div className="flex flex-col gap-8 text-left">
      {/* Page Title & Add asset button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-sans">Corporate Factoring desk</h1>
          <p className="text-xs text-zinc-500 font-mono mt-1">
            BORROWER_NODE // {currentUser.companyName.toUpperCase()}
          </p>
        </div>

        <button
          onClick={handleOpenWizard}
          className="bg-emerald-500 hover:bg-emerald-400 text-obsidian text-xs font-mono font-bold px-4 py-3 rounded-xl transition-all duration-300 shadow-[0_4px_20px_rgba(16,185,129,0.2)] flex items-center gap-2 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[3]" /> NEW FINANCING REQUEST
        </button>
      </div>

      {/* Stats Cards Section */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-[#1d2027] border border-zinc-800 w-11 h-11 rounded-xl flex items-center justify-center text-zinc-400 shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Total Active Invoiced</span>
            <span className="text-xl font-bold font-mono text-white">${totalInvoiced.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-emerald-950/20 border border-emerald-900/40 w-11 h-11 rounded-xl flex items-center justify-center text-emerald-400 shrink-0">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Disbursed Liquidity</span>
            <span className="text-xl font-bold font-mono text-emerald-400 glow-text-emerald">${totalFunded.toLocaleString()}</span>
          </div>
        </div>

        <div className="bg-[#111317]/60 border border-[#1f2229] rounded-2xl p-5 flex items-center gap-4">
          <div className="bg-purple-950/20 border border-purple-900/40 w-11 h-11 rounded-xl flex items-center justify-center text-purple-400 shrink-0">
            <Tag className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] text-zinc-500 font-mono block uppercase">Pending Bids / Offers</span>
            <span className="text-xl font-bold font-mono text-purple-400">{pendingOffersCount} Active</span>
          </div>
        </div>
      </div>

      {/* AI scoring alert status banner if any invoice is scoring */}
      {redisQueueSize > 0 && (
        <div className="bg-purple-950/25 border border-purple-900/40 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
          <div className="flex gap-3 text-left">
            <div className="w-2.5 h-2.5 bg-purple-400 rounded-full animate-ping mt-1 sm:mt-0" />
            <div>
              <span className="font-mono text-purple-400 font-bold block">AI UNDERWRITING TASK IN QUEUE</span>
              <span className="text-zinc-500">Your submitted invoice metadata has been successfully cached and sent to the background queue worker.</span>
            </div>
          </div>
          <span className="text-[10px] font-mono text-purple-400 bg-purple-950 px-2.5 py-1 rounded border border-purple-900/60 uppercase animate-pulse">
            Scoring in Progress
          </span>
        </div>
      )}

      {/* Invoices List Card */}
      <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl overflow-hidden">
        <div className="p-6 border-b border-zinc-900 flex items-center justify-between">
          <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
            Your Invoice Assets List
          </h3>
          <span className="text-[10px] font-mono text-zinc-500">
            SHOWING {borrowerInvoices.length} ENTRIES
          </span>
        </div>

        {borrowerInvoices.length === 0 ? (
          <div className="py-16 text-center flex flex-col items-center gap-3">
            <FileText className="w-10 h-10 text-zinc-700" />
            <p className="text-xs text-zinc-500 font-mono">No invoice assets uploaded for financing yet.</p>
            <button
              onClick={handleOpenWizard}
              className="text-xs text-emerald-400 hover:text-emerald-300 font-mono underline mt-1"
            >
              Submit your first request
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-zinc-900/80 text-[10px] font-mono text-zinc-500 uppercase tracking-wider">
                  <th className="p-4.5 pl-6">ASSET ID</th>
                  <th className="p-4.5">LIQUID AMOUNT</th>
                  <th className="p-4.5">TARGET DUE DATE</th>
                  <th className="p-4.5">PRIVACY TYPE</th>
                  <th className="p-4.5">AI RISK GRADE</th>
                  <th className="p-4.5">STATUS</th>
                  <th className="p-4.5 pr-6 text-right">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {borrowerInvoices.map((invoice) => {
                  const isRepaying = loadingStates[`repaying-${invoice.id}`]
                  return (
                    <tr key={invoice.id} className="hover:bg-zinc-900/25 transition-colors">
                      <td className="p-4.5 pl-6 font-mono font-bold text-zinc-200">
                        {invoice.id}
                      </td>
                      <td className="p-4.5 font-mono text-zinc-200">
                        {invoice.amount.toLocaleString()} {invoice.currency}
                      </td>
                      <td className="p-4.5 text-zinc-400 font-mono">
                        {invoice.dueDate}
                      </td>
                      <td className="p-4.5">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-zinc-400 border border-zinc-900">
                          Selective Disclosure
                        </span>
                      </td>
                      <td className="p-4.5">
                        {invoice.status === 'SCORING' ? (
                          <div className="flex items-center gap-1.5 text-purple-400 animate-pulse font-mono text-[10px]">
                            <RefreshCw className="w-3 h-3 animate-spin" />
                            ANALYZING...
                          </div>
                        ) : invoice.riskScore !== null ? (
                          <div className="flex items-center gap-2">
                            <span className={`w-2 h-2 rounded-full ${
                              invoice.riskCategory === 'LOW' ? 'bg-emerald-500' :
                              invoice.riskCategory === 'MEDIUM' ? 'bg-amber-500' : 'bg-rose-500'
                            }`} />
                            <span className="font-mono text-zinc-300">
                              {invoice.riskCategory} ({invoice.riskScore}%)
                            </span>
                          </div>
                        ) : (
                          <span className="text-zinc-600 font-mono">PENDING</span>
                        )}
                      </td>
                      <td className="p-4.5">
                        <StatusBadge status={invoice.status} />
                      </td>
                      <td className="p-4.5 pr-6 text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          <Link
                            href={`/invoice/${invoice.id}`}
                            className="bg-zinc-900 border border-zinc-800 hover:bg-zinc-800 text-zinc-300 px-3 py-1.5 rounded-lg font-mono text-[10px] flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5" /> SECURITY SHEET
                          </Link>
                          
                          {invoice.status === 'FUNDED' && (
                            <button
                              onClick={() => handleRepay(invoice.id)}
                              disabled={isRepaying}
                              className="bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 text-emerald-400 px-3 py-1.5 rounded-lg font-mono text-[10px] flex items-center gap-1 disabled:opacity-50"
                            >
                              {isRepaying ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                              REPAY ESCROW
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Multi-Step Creation Wizard Modal Backdrop */}
      {wizardOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0c0d10] border border-[#1f2229] w-full max-w-xl rounded-3xl overflow-hidden shadow-2xl relative flex flex-col max-h-[90vh]">
            
            {/* Header */}
            <div className="p-6 border-b border-zinc-900 flex items-center justify-between text-left">
              <div>
                <h3 className="text-base font-bold font-sans">New Invoice Financing Request</h3>
                <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
                  STEP {wizardStep} OF 4 // CANTON ENCRYPTION PIPELINE
                </span>
              </div>
              <button
                onClick={() => setWizardOpen(false)}
                className="text-zinc-500 hover:text-white font-mono text-xs p-1"
              >
                CLOSE [X]
              </button>
            </div>

            {formError && (
              <div className="mx-6 mt-6 bg-rose-950/40 border border-rose-900/60 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-rose-400 text-left">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span>{formError}</span>
              </div>
            )}

            {/* Steps Scroll Body */}
            <div className="p-6 overflow-y-auto flex-1 text-left">
              {wizardStep === 1 && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-start gap-3 bg-zinc-900/40 border border-zinc-800 p-3.5 rounded-2xl mb-2 text-xs">
                    <FileText className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-zinc-400 leading-relaxed">
                      Enter the base financial values of your invoice. Keep in mind that base amount and due dates are disclosed to prospective financing entities to match bids.
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="col-span-2 flex flex-col gap-2">
                      <label className="text-xs font-mono font-bold uppercase text-zinc-400">Invoice Amount</label>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="bg-[#111317] border border-[#1f2229] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
                        placeholder="e.g. 250000"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-mono font-bold uppercase text-zinc-400">Currency</label>
                      <select
                        value={currency}
                        onChange={(e) => setCurrency(e.target.value)}
                        className="bg-[#111317] border border-[#1f2229] rounded-xl px-3 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-300"
                      >
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-mono font-bold uppercase text-zinc-400">Invoice Maturity Due Date</label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="w-full bg-[#111317] border border-[#1f2229] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-mono font-bold uppercase text-zinc-400">Target Debtor Enterprise</label>
                    <div className="relative">
                      <Building className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                      <input
                        type="text"
                        value={debtorName}
                        onChange={(e) => setDebtorName(e.target.value)}
                        className="w-full bg-[#111317] border border-[#1f2229] rounded-xl pl-10 pr-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
                        placeholder="e.g. Megacorp Holdings SA"
                      />
                    </div>
                  </div>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="flex flex-col gap-4">
                  <div className="flex items-start gap-3 bg-zinc-900/40 border border-zinc-800 p-3.5 rounded-2xl mb-2 text-xs">
                    <Lock className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                    <p className="text-zinc-400 leading-relaxed">
                      Canton selective disclosure shields corporate counterparty metadata. Enter the private details below. They will be encrypted on-chain and kept masked unless explicitly shared.
                    </p>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-mono font-bold uppercase text-zinc-400">Debtor Tax ID / VAT Code</label>
                    <input
                      type="text"
                      value={debtorTaxId}
                      onChange={(e) => setDebtorTaxId(e.target.value)}
                      className="bg-[#111317] border border-[#1f2229] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
                      placeholder="e.g. US-TAX-99827A"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-mono font-bold uppercase text-zinc-400">Verified Payment SWIFT/Routing Routing</label>
                    <input
                      type="text"
                      value={paymentRouting}
                      onChange={(e) => setPaymentRouting(e.target.value)}
                      className="bg-[#111317] border border-[#1f2229] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-mono text-zinc-200"
                      placeholder="e.g. SWIFT-NY-BANK-SECURE"
                    />
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-mono font-bold uppercase text-zinc-400">Additional Private Transaction Context (Optional)</label>
                    <textarea
                      rows={3}
                      value={rawMetadata}
                      onChange={(e) => setRawMetadata(e.target.value)}
                      className="bg-[#111317] border border-[#1f2229] rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-emerald-500 font-sans text-zinc-300"
                      placeholder="Enter contract IDs, purchase order tags, shipping logs..."
                    />
                  </div>
                </div>
              )}

              {wizardStep === 3 && (
                <div className="flex flex-col gap-5">
                  <h4 className="text-xs font-mono font-bold uppercase text-zinc-400">
                    Canton Cryptographic Masking Settings
                  </h4>

                  <div className="flex flex-col gap-3">
                    <label className="flex items-center justify-between bg-zinc-950 border border-zinc-900 p-4.5 rounded-xl cursor-pointer hover:border-zinc-800 transition-all">
                      <div className="flex flex-col gap-1 pr-6">
                        <span className="text-xs font-mono font-bold text-zinc-300">Mask Target Debtor Entity</span>
                        <p className="text-[10px] text-zinc-500">Conceal the name of Megacorp on the general market index.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={maskDebtorName}
                        onChange={(e) => setMaskDebtorName(e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-500 border-zinc-850 accent-emerald-500"
                      />
                    </label>

                    <label className="flex items-center justify-between bg-zinc-950 border border-zinc-900 p-4.5 rounded-xl cursor-pointer hover:border-zinc-800 transition-all">
                      <div className="flex flex-col gap-1 pr-6">
                        <span className="text-xs font-mono font-bold text-zinc-300">Mask debtor Tax Credentials</span>
                        <p className="text-[10px] text-zinc-500">Encrypt debtor tax registration identifiers to block search matching.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={maskTaxId}
                        onChange={(e) => setMaskTaxId(e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-500 border-zinc-850 accent-emerald-500"
                      />
                    </label>

                    <label className="flex items-center justify-between bg-zinc-950 border border-zinc-900 p-4.5 rounded-xl cursor-pointer hover:border-zinc-800 transition-all">
                      <div className="flex flex-col gap-1 pr-6">
                        <span className="text-xs font-mono font-bold text-zinc-300">Mask Settlement SWIFT Coordinates</span>
                        <p className="text-[10px] text-zinc-500">Restrict routing registers only to accepted bidders.</p>
                      </div>
                      <input
                        type="checkbox"
                        checked={maskRouting}
                        onChange={(e) => setMaskRouting(e.target.checked)}
                        className="w-4 h-4 rounded text-emerald-500 border-zinc-850 accent-emerald-500"
                      />
                    </label>
                  </div>
                </div>
              )}

              {wizardStep === 4 && (
                <div className="flex flex-col gap-4 text-xs">
                  <div className="flex items-start gap-3 bg-emerald-950/20 border border-emerald-900/40 p-4.5 rounded-2xl text-xs text-emerald-400">
                    <Check className="w-5 h-5 shrink-0 mt-0.5 text-emerald-400" />
                    <div>
                      <span className="font-mono font-bold block uppercase">READY TO COMPILE NODE</span>
                      <p className="text-zinc-400 mt-1 leading-relaxed">
                        Submitting this asset will push an underwriting job to our simulated Redis queue. If offline, the deterministic score engine will provide structural grades instantly.
                      </p>
                    </div>
                  </div>

                  <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4.5 flex flex-col gap-2.5 font-mono">
                    <div className="flex justify-between border-b border-zinc-900 pb-2">
                      <span className="text-zinc-500">REQUEST VALUE:</span>
                      <span className="text-white font-bold">{Number(amount).toLocaleString()} {currency}</span>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-2">
                      <span className="text-zinc-500">DUE MATURITY:</span>
                      <span className="text-zinc-300">{dueDate}</span>
                    </div>
                    <div className="flex justify-between border-b border-zinc-900 pb-2">
                      <span className="text-zinc-500">DEBTOR ENTITY:</span>
                      <span className="text-zinc-300">{debtorName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-zinc-500">MASK PRIVACY STAGE:</span>
                      <span className="text-emerald-400 font-bold">
                        {maskDebtorName && maskTaxId && maskRouting ? 'SEALED & LOCK' : 'PARTIAL DISCLOSURE'}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Buttons */}
            <div className="p-6 border-t border-zinc-900 bg-obsidian flex justify-between gap-4">
              {wizardStep > 1 ? (
                <button
                  onClick={handlePrevStep}
                  className="border border-[#1f2229] hover:bg-zinc-800 text-zinc-300 font-mono text-xs px-4 py-3 rounded-xl transition-all"
                >
                  PREVIOUS
                </button>
              ) : (
                <div />
              )}

              {wizardStep < 4 ? (
                <button
                  onClick={handleNextStep}
                  className="bg-emerald-500 hover:bg-emerald-400 text-obsidian font-mono font-bold text-xs px-5 py-3 rounded-xl transition-all flex items-center gap-1.5"
                >
                  NEXT STEP <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                </button>
              ) : (
                <button
                  onClick={handleSubmitInvoice}
                  className="bg-emerald-500 hover:bg-emerald-400 text-obsidian font-mono font-bold text-xs px-6 py-3 rounded-xl transition-all flex items-center gap-1.5"
                >
                  TRANSMIT & QUEUE AI RISK <Send className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

          </div>
        </div>
      )}
    </div>
  )
}
