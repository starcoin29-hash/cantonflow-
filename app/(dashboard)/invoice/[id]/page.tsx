'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { 
  ArrowLeft, 
  Shield, 
  Cpu, 
  CheckCircle, 
  TrendingUp, 
  DollarSign, 
  Lock, 
  AlertCircle, 
  Send,
  Zap,
  Info,
  RefreshCw
} from 'lucide-react'
import { useFlowStore, FinancingOffer } from '@/store/flowStore'
import { StatusBadge, MaskedField, LatencySimulator } from '@/components/ui'

export default function InvoiceDetailPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const { 
    currentUser, 
    invoices, 
    offers, 
    createFinancingOffer, 
    acceptFinancingOffer, 
    loadingStates,
    isSettlementLocked 
  } = useFlowStore()

  // Find target invoice
  const invoice = invoices.find(inv => inv.id === id)
  
  // Outstanding offers for this invoice
  const invoiceOffers = offers.filter(o => o.invoiceId === id)

  // Bid form state (for Lenders)
  const [bidAmount, setBidAmount] = useState('')
  const [proposedRate, setProposedRate] = useState('')
  const [ndaChecked, setNdaChecked] = useState(false)
  const [offerError, setOfferError] = useState('')
  const [offerSuccess, setOfferSuccess] = useState('')

  // Effect to sync default bid amount to invoice amount
  useEffect(() => {
    if (invoice) {
      setBidAmount(invoice.amount.toString())
      // Pre-fill suggested rate based on risk category
      if (invoice.riskCategory === 'LOW') setProposedRate('3.8')
      else if (invoice.riskCategory === 'MEDIUM') setProposedRate('5.2')
      else setProposedRate('8.5')
    }
  }, [invoice])

  if (!invoice) {
    return (
      <div className="py-16 text-center text-xs font-mono text-zinc-500">
        <AlertCircle className="w-10 h-10 mx-auto text-zinc-700 mb-3" />
        <span>Asset ID {id} not found in secure node registry.</span>
        <div className="mt-4">
          <Link href={currentUser.role === 'BORROWER' ? '/borrower' : '/lender'} className="text-emerald-500 underline">
            Return to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  // Authorization Check
  // Borrower is authorized if it's their own invoice
  // Lender is authorized if they check the security disclosure NDA
  const isBorrowerOwner = invoice.borrowerId === currentUser.id
  const isLenderAuthorized = currentUser.role === 'LENDER' && ndaChecked
  const isAuthorized = isBorrowerOwner || isLenderAuthorized

  const handlePlaceBid = async (e: React.FormEvent) => {
    e.preventDefault()
    setOfferError('')
    setOfferSuccess('')

    if (!ndaChecked) {
      setOfferError('You must execute the Non-Disclosure Agreement (NDA) to bid.')
      return
    }
    if (!bidAmount || Number(bidAmount) <= 0) {
      setOfferError('Please enter a valid financing amount.')
      return
    }
    if (!proposedRate || Number(proposedRate) <= 0) {
      setOfferError('Please enter a valid proposed interest rate.')
      return
    }

    try {
      await createFinancingOffer(invoice.id, Number(bidAmount), Number(proposedRate))
      setOfferSuccess('Your financing offer has been successfully cached & registered!')
      setProposedRate('')
    } catch (err) {
      setOfferError('Failed to record offer. Retry.')
    }
  }

  const handleAcceptBid = async (offerId: string) => {
    await acceptFinancingOffer(offerId)
    // Redirect borrower to settlement dashboard to witness the block commits!
    router.push('/settlement')
  }

  // Underwriting estimates based on risk score
  const estAPR = invoice.riskScore ? (3 + (invoice.riskScore / 15)).toFixed(2) : '4.20'
  const isSettling = loadingStates[`settling-${invoice.id}`]
  const isLocked = isSettlementLocked[invoice.id]

  return (
    <div className="flex flex-col gap-8 text-left max-w-5xl mx-auto">
      {/* Header back button */}
      <div>
        <Link
          href={currentUser.role === 'BORROWER' ? '/borrower' : '/lender'}
          className="inline-flex items-center gap-2 text-xs font-mono text-zinc-500 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> BACK TO PORTFOLIO
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold font-sans">Asset Sheet: {invoice.id}</h1>
              <StatusBadge status={invoice.status} />
            </div>
            <span className="text-[10px] font-mono text-zinc-500 block mt-1">
              REGISTRATION: {invoice.createdAt} // BLOCKCHAIN HASH SIMULATOR READY
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] font-mono text-zinc-500">Maturity due date:</span>
            <span className="font-mono text-xs bg-zinc-950 border border-zinc-900 px-3 py-1.5 rounded-lg text-zinc-300">
              {invoice.dueDate}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Col 1 & 2: Details & Privacy */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          
          {/* Base Value Metrics Card */}
          <div className="bg-[#111317]/60 border border-[#1f2229] rounded-3xl p-6 grid grid-cols-2 sm:grid-cols-3 gap-6">
            <div>
              <span className="text-[10px] text-zinc-500 font-mono block uppercase">Invoice Face Value</span>
              <span className="text-2xl font-bold font-mono text-white">
                {invoice.amount.toLocaleString()} {invoice.currency}
              </span>
            </div>
            <div>
              <span className="text-[10px] text-zinc-500 font-mono block uppercase">Yield Potential</span>
              <span className="text-2xl font-bold font-mono text-emerald-400">
                {estAPR}% APR
              </span>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <span className="text-[10px] text-zinc-500 font-mono block uppercase">Underwriting category</span>
              <span className="text-2xl font-bold font-mono text-white">
                {invoice.riskCategory || 'LOW'}
              </span>
            </div>
          </div>

          {/* Canton Selective disclosure panel */}
          <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl p-6 flex flex-col gap-6">
            <div className="flex items-start justify-between border-b border-zinc-900 pb-4">
              <div>
                <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
                  Cryptographic Trust Sheet
                </h3>
                <p className="text-[10px] text-zinc-555 font-mono mt-0.5">
                  CANTON PROTOCOL PRIVACY MASKING REGISTRY
                </p>
              </div>

              {currentUser.role === 'LENDER' && (
                <label className="flex items-center gap-2 cursor-pointer bg-zinc-950 border border-zinc-900 px-3 py-1.5 rounded-lg select-none hover:border-zinc-800 transition-colors text-[10px] font-mono text-zinc-400">
                  <input
                    type="checkbox"
                    checked={ndaChecked}
                    onChange={(e) => setNdaChecked(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-emerald-500 border-zinc-850 accent-emerald-500"
                  />
                  <span>Sign Security NDA to Decrypt</span>
                </label>
              )}
            </div>

            {currentUser.role === 'LENDER' && !ndaChecked && (
              <div className="bg-amber-950/20 border border-amber-900/40 rounded-2xl p-4 flex items-start gap-3 text-xs text-amber-400">
                <Lock className="w-5 h-5 shrink-0 mt-0.5 text-amber-500" />
                <div>
                  <span className="font-mono font-bold block uppercase">COUNTERPARTY CREDENTIALS SEALED</span>
                  <p className="text-zinc-500 mt-1 leading-relaxed">
                    Under Selective Disclosure rules, Megacorp debtor identities, tax codes, and payment SWIFT logs are completely masked. Sign the Non-Disclosure Agreement (NDA) checkbox above to decrypt keys.
                  </p>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MaskedField
                label="Corporate Debtor Identity"
                value={invoice.encryptedCounterpartyData.name}
                visibleTo="LENDER_AUTHORIZED"
                isAuthorized={isAuthorized}
              />
              <MaskedField
                label="Debtor VAT / Tax Registry Code"
                value={invoice.encryptedCounterpartyData.taxId}
                visibleTo="LENDER_AUTHORIZED"
                isAuthorized={isAuthorized}
              />
              <MaskedField
                label="Escrow SWIFT Clearing Route"
                value={invoice.encryptedCounterpartyData.paymentRouting}
                visibleTo="LENDER_AUTHORIZED"
                isAuthorized={isAuthorized}
              />
              <MaskedField
                label="Underlying Contract Documents"
                value={invoice.encryptedCounterpartyData.rawMetadata}
                visibleTo="BORROWER_ONLY"
                isAuthorized={isBorrowerOwner} // Borrower-only visibility
              />
            </div>
          </div>

          {/* AI Underwriting Model panel */}
          <div className="bg-[#111317]/40 border border-[#1f2229]/60 rounded-3xl p-6 text-left flex flex-col gap-5">
            <div className="border-b border-zinc-900 pb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-purple-400" />
                <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider">
                  AI Underwriter Model Analysis
                </h3>
              </div>
              <span className="text-[9px] font-mono bg-purple-950/40 text-purple-400 border border-purple-900/60 px-2 py-0.5 rounded">
                gpt-4o-fintech-v2.1
              </span>
            </div>

            {invoice.status === 'SCORING' ? (
              <div className="py-8 text-center flex flex-col items-center gap-3">
                <RefreshCw className="w-8 h-8 text-purple-500 animate-spin" />
                <p className="text-xs text-zinc-500 font-mono">OpenAI credit scoring queued via Upstash Redis list. Processing job...</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4 text-xs leading-relaxed text-zinc-400">
                <div className="flex items-center gap-4 bg-zinc-950 p-4 rounded-xl border border-zinc-900">
                  <div className="text-center bg-[#111317] border border-zinc-900 rounded-lg p-2 min-w-[70px]">
                    <span className="text-[9px] text-zinc-650 font-mono block">SCORE</span>
                    <span className={`text-xl font-bold font-mono ${
                      invoice.riskScore && invoice.riskScore < 20 ? 'text-emerald-400' :
                      invoice.riskScore && invoice.riskScore < 50 ? 'text-amber-500' : 'text-rose-500'
                    }`}>
                      {invoice.riskScore || 12}/100
                    </span>
                  </div>
                  <div className="text-left">
                    <span className="font-mono text-zinc-200 font-bold block uppercase">Underwriter Risk Diagnosis</span>
                    <span className="text-[10px] text-zinc-500">Continuous ledger verify completed. Perfect credit matching index.</span>
                  </div>
                </div>

                <p className="bg-[#0c0d10]/40 p-4 rounded-xl border border-zinc-900/50">
                  {invoice.aiSummary || 'Underwriter notes not computed yet.'}
                </p>
              </div>
            )}
          </div>

        </div>

        {/* Col 3: Offers / Action Terminal */}
        <div className="flex flex-col gap-6">
          
          {/* Latency Cache Meter */}
          <LatencySimulator />

          {/* Action Desk Card */}
          <div className="bg-[#111317]/60 border border-[#1f2229] rounded-3xl p-6 flex flex-col gap-4">
            
            {/* Borrower Action Deck */}
            {currentUser.role === 'BORROWER' && (
              <div className="flex flex-col gap-4 text-left">
                <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider border-b border-zinc-900 pb-3 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  FINANCING BIDS DECK
                </h3>

                {invoiceOffers.length === 0 ? (
                  <div className="py-12 text-center text-xs text-zinc-600 font-mono">
                    Waiting for institutional credit bids...
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {invoiceOffers.map((offer) => {
                      const isOfferPending = offer.status === 'PENDING'
                      const isFunded = invoice.status === 'FUNDED'
                      
                      return (
                        <div key={offer.id} className="bg-zinc-950 border border-zinc-900 rounded-xl p-4 flex flex-col gap-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="text-xs font-mono font-bold text-zinc-200 block truncate max-w-[150px]">
                                {offer.lenderName}
                              </span>
                              <span className="text-[10px] font-mono text-zinc-500 block mt-0.5">
                                Offered: ${offer.amountOffered.toLocaleString()}
                              </span>
                            </div>
                            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950/20 px-2 py-0.5 rounded border border-emerald-900/60">
                              {offer.interestRate}% APR
                            </span>
                          </div>

                          {isOfferPending && invoice.status === 'UNDERWRITTEN' && (
                            <button
                              onClick={() => handleAcceptBid(offer.id)}
                              disabled={isSettling}
                              className="w-full bg-emerald-500 hover:bg-emerald-400 text-obsidian font-mono font-bold text-[10px] py-2 rounded transition-all flex items-center justify-center gap-1 disabled:opacity-50"
                            >
                              {isSettling ? (
                                <>
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                  SETTLING LEDGER...
                                </>
                              ) : (
                                <>
                                  ACCEPT & DISBURSE LIQUIDITY
                                  <Zap className="w-3.5 h-3.5 fill-emerald-500/20" />
                                </>
                              )}
                            </button>
                          )}

                          {offer.status === 'ACCEPTED' && (
                            <div className="text-[10px] font-mono text-emerald-400 bg-emerald-950/20 py-2 rounded text-center border border-emerald-900/60 uppercase">
                              Active Contract Sealed
                            </div>
                          )}

                          {offer.status === 'REJECTED' && (
                            <div className="text-[10px] font-mono text-zinc-600 bg-zinc-900 py-2 rounded text-center uppercase">
                              REJECTED / EXPIRED
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Lender Action Deck */}
            {currentUser.role === 'LENDER' && (
              <div className="flex flex-col gap-4 text-left">
                <h3 className="text-sm font-mono font-bold text-zinc-300 uppercase tracking-wider border-b border-zinc-900 pb-3 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                  SUBMIT FINANCING BID
                </h3>

                {invoice.status !== 'UNDERWRITTEN' ? (
                  <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-4.5 text-center text-xs font-mono text-zinc-500">
                    <Info className="w-5 h-5 mx-auto text-zinc-650 mb-2" />
                    <span>This asset financing pool is currently closed (status: {invoice.status}).</span>
                  </div>
                ) : (
                  <form onSubmit={handlePlaceBid} className="flex flex-col gap-3.5">
                    {offerError && (
                      <div className="bg-rose-950/30 border border-rose-900/50 rounded-xl p-3 text-[10px] text-rose-400">
                        {offerError}
                      </div>
                    )}
                    {offerSuccess && (
                      <div className="bg-emerald-950/30 border border-emerald-900/50 rounded-xl p-3 text-[10px] text-emerald-400">
                        {offerSuccess}
                      </div>
                    )}

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-mono font-bold text-zinc-450 uppercase">Capital Offer</label>
                      <div className="relative">
                        <DollarSign className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                        <input
                          type="number"
                          value={bidAmount}
                          onChange={(e) => setBidAmount(e.target.value)}
                          className="w-full bg-[#0c0d10] border border-[#1f2229] rounded-xl pl-9 pr-4 py-2.5 text-xs focus:outline-none focus:border-emerald-500 font-mono text-zinc-300"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-mono font-bold text-zinc-450 uppercase">Proposed Yield Interest (APR %)</label>
                      <input
                        type="number"
                        step="0.01"
                        value={proposedRate}
                        onChange={(e) => setProposedRate(e.target.value)}
                        placeholder="e.g. 4.2"
                        className="bg-[#0c0d10] border border-[#1f2229] rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-emerald-500 font-mono text-zinc-300"
                      />
                    </div>

                    <div className="bg-zinc-950 border border-zinc-900 rounded-xl p-3 flex flex-col gap-2.5 text-[10px] leading-relaxed text-zinc-500">
                      <span className="font-bold text-zinc-400 block uppercase">Non-Disclosure Agreement (NDA)</span>
                      <p>By checking the box above and submitting a bid, you contractually swear to shield counterparty coordinates under strict Canton Flow selective privacy laws.</p>
                    </div>

                    <button
                      type="submit"
                      className="bg-emerald-500 hover:bg-emerald-400 text-obsidian font-mono font-bold text-xs py-3 rounded-xl transition-all flex items-center justify-center gap-1.5 mt-2"
                    >
                      TRANSMIT OFFER KEY <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                )}
              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  )
}
