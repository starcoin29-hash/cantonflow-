import { db } from './index'
import { redis } from '../lib/redis'
import { users, invoices, financingOffers, transactions, aiRiskLogs } from './schema'
import { invalidateInvoiceCache, CACHE_TTLS } from '../services/cache'

async function seed() {
  console.log('--- STARTING SECURE LEDGER SEEDING & CACHE PRE-WARMING ---')

  try {
    // 1. Clean existing records (Cascade delete handles child relations)
    console.log('Purging local database tables...')
    await db.delete(transactions)
    await db.delete(aiRiskLogs)
    await db.delete(financingOffers)
    await db.delete(invoices)
    await db.delete(users)

    console.log('Purging Redis cache keys...')
    await redis.flushdb() // Wipe Redis to start completely fresh!

    // 2. Insert Users
    console.log('Seeding corporate participants...')
    const seedUsers = [
      { id: 'b-1', email: 'treasury@apexcorp.com', role: 'BORROWER' as const, companyName: 'Apex Logistics Inc.' },
      { id: 'b-2', email: 'finance@novatech.io', role: 'BORROWER' as const, companyName: 'NovaTech Solutions' },
      { id: 'b-3', email: 'operations@bioglobe.org', role: 'BORROWER' as const, companyName: 'BioGlobe Pharma' },
      { id: 'l-1', email: 'capital@blackrock.com', role: 'LENDER' as const, companyName: 'BlackRock Institutional Yield' },
      { id: 'l-2', email: 'alpha@sequoia.com', role: 'LENDER' as const, companyName: 'Sequoia Credit Partners' },
    ]
    await db.insert(users).values(seedUsers)

    // 3. Insert Invoices
    console.log('Seeding corporate invoice assets...')
    const seedInvoices = [
      {
        id: 'inv-101',
        borrowerId: 'b-1',
        amount: 250000,
        currency: 'USD',
        dueDate: '2026-07-15',
        status: 'UNDERWRITTEN' as const,
        encryptedCounterpartyData: {
          name: 'Global Retailers Group',
          taxId: 'TX-990-2811A',
          paymentRouting: 'ACH-SECURE-00912',
          rawMetadata: 'Purchase Order #PO-88290-A, Warehouse logistics clearance signed.'
        },
        riskScore: 12,
        riskCategory: 'LOW' as const,
        aiSummary: 'Invoice demonstrates extremely high safety parameters. The debtor is a Fortune 500 company with a perfect 36-month payment behavior index. Industry sectors have robust defensive liquidity. Recommended discount rates: 3.5% - 4.5% APR.'
      },
      {
        id: 'inv-102',
        borrowerId: 'b-2',
        amount: 500000,
        currency: 'USD',
        dueDate: '2026-08-01',
        status: 'UNDERWRITTEN' as const,
        encryptedCounterpartyData: {
          name: 'Omni Media Holdings',
          taxId: 'TX-551-8729P',
          paymentRouting: 'WIRE-INST-8827',
          rawMetadata: 'Annual Licensing Contract Renewal #ALC-2026'
        },
        riskScore: 35,
        riskCategory: 'MEDIUM' as const,
        aiSummary: 'Solid commercial asset backed by established media licensing. Standard cyclical risk noted. Credit evaluation reflects steady repayment history from the borrower company, though due diligence on media advertising trends suggests conservative positioning. Suggested rate: 5.2% APR.'
      },
      {
        id: 'inv-103',
        borrowerId: 'b-1',
        amount: 120000,
        currency: 'EUR',
        dueDate: '2026-06-30',
        status: 'FUNDED' as const,
        encryptedCounterpartyData: {
          name: 'EuroTrans Logistics',
          taxId: 'VAT-DE-99281',
          paymentRouting: 'SEPA-CR-9921',
          rawMetadata: 'Cross-border transport manifest #EUMAN-1002'
        },
        riskScore: 8,
        riskCategory: 'LOW' as const,
        aiSummary: 'Exceptionally low default probability. Fully collateralized via verified physical bill of lading. Zero historical invoice delays.'
      },
      {
        id: 'inv-104',
        borrowerId: 'b-3',
        amount: 750000,
        currency: 'USD',
        dueDate: '2026-09-10',
        status: 'UNDERWRITTEN' as const,
        encryptedCounterpartyData: {
          name: 'MediCare Consortium Inc.',
          taxId: 'TX-102-3982H',
          paymentRouting: 'ACH-SECURE-9928',
          rawMetadata: 'Pharma supply agreement #MED-PHA-092'
        },
        riskScore: 78,
        riskCategory: 'HIGH' as const,
        aiSummary: 'Underwriting models flag supply-chain dependencies and volatile pharmaceutical distribution channels. Although transaction value is high, target debtor is navigating operational debt restructures. High risk profile demands dynamic premium pricing (8.0% - 10.0% APR).'
      }
    ]
    await db.insert(invoices).values(seedInvoices)

    // 4. Insert Financing Offers
    console.log('Seeding capital credit bids...')
    const seedOffers = [
      { id: 'off-1', invoiceId: 'inv-101', lenderId: 'l-1', amountOffered: 250000, interestRate: 3.8, status: 'PENDING' as const },
      { id: 'off-2', invoiceId: 'inv-101', lenderId: 'l-2', amountOffered: 250000, interestRate: 4.1, status: 'PENDING' as const },
      { id: 'off-3', invoiceId: 'inv-103', lenderId: 'l-1', amountOffered: 120000, interestRate: 3.2, status: 'ACCEPTED' as const },
    ]
    await db.insert(financingOffers).values(seedOffers)

    // 5. Insert completed transactions
    console.log('Seeding clearings and bank logs...')
    const seedTxs = [
      {
        id: 'tx-201',
        invoiceId: 'inv-103',
        fromUser: 'BlackRock Institutional Yield',
        toUser: 'Apex Logistics Inc.',
        amount: 120000,
        type: 'FUNDING' as const,
        status: 'COMPLETED' as const
      }
    ]
    await db.insert(transactions).values(seedTxs)

    // 6. Insert AI Permanent logs
    console.log('Seeding AI underwriting permanent logs...')
    const seedAiLogs = [
      { id: 'log-1', invoiceId: 'inv-101', score: 12, explanation: 'Underwritten via CantonFlow model gpt-4o. debtor balance sheet verified.', modelVersion: 'gpt-4o' },
      { id: 'log-2', invoiceId: 'inv-102', score: 35, explanation: 'Underwritten via CantonFlow model gpt-4o. Cyclical debtor logs verified.', modelVersion: 'gpt-4o' },
      { id: 'log-3', invoiceId: 'inv-103', score: 8, explanation: 'Underwritten via CantonFlow model gpt-4o. Bill of lading check verified.', modelVersion: 'gpt-4o' },
      { id: 'log-4', invoiceId: 'inv-104', score: 78, explanation: 'Underwritten via CantonFlow model gpt-4o. Supply volatility flags trigger moderate risk rating.', modelVersion: 'gpt-4o' },
    ]
    await db.insert(aiRiskLogs).values(seedAiLogs)

    // --- 7. WARM CACHE PRE-POPULATION ---
    console.log('Pre-warming Upstash Redis speed layers...')
    
    const pipe = redis.pipeline()

    // Cache Single Invoices
    for (const inv of seedInvoices) {
      const fullInvoice = {
        ...inv,
        createdAt: new Date().toISOString(),
        views: 45,
        offers: seedOffers.filter(o => o.invoiceId === inv.id),
        transactions: seedTxs.filter(t => t.invoiceId === inv.id),
        aiLogs: seedAiLogs.filter(a => a.invoiceId === inv.id)
      }
      pipe.set(`invoice:${inv.id}`, fullInvoice, { ex: CACHE_TTLS.INVOICE })

      // Pre-warm AI Underwriter cache
      const aiRiskDetails = {
        score: inv.riskScore,
        category: inv.riskCategory,
        explanation: inv.aiSummary,
        suggestedApr: 3 + (inv.riskScore / 15),
        fraudFlag: inv.riskScore > 80,
        modelVersion: 'gpt-4o'
      }
      pipe.set(`ai:risk:${inv.id}`, aiRiskDetails, { ex: CACHE_TTLS.AI_RISK })
    }

    // Pre-warm borrower lists
    const borrowerInvoicesB1 = seedInvoices.filter(i => i.borrowerId === 'b-1')
    pipe.set(`invoices:borrower:b-1`, borrowerInvoicesB1, { ex: CACHE_TTLS.BORROWER_LIST })
    
    const borrowerInvoicesB2 = seedInvoices.filter(i => i.borrowerId === 'b-2')
    pipe.set(`invoices:borrower:b-2`, borrowerInvoicesB2, { ex: CACHE_TTLS.BORROWER_LIST })

    // Pre-warm marketplace (sort: YIELD_DESC, risk: ALL)
    const marketplaceList = seedInvoices.filter(i => i.status === 'UNDERWRITTEN')
    pipe.set(`marketplace:page:1:sort:YIELD_DESC:risk:ALL`, marketplaceList, { ex: CACHE_TTLS.MARKETPLACE })

    // Pre-warm Lender Portfolios
    const lenderMetricsL1 = {
      totalDeployed: 120000,
      weightedYield: 3.2,
      fundedCount: 1,
      activeOffersCount: 1,
      timestamp: Date.now()
    }
    pipe.set(`portfolio:lender:l-1`, lenderMetricsL1, { ex: CACHE_TTLS.LENDER_PORTFOLIO })

    // Execute pre-warm pipeline
    await pipe.exec()

    // Pre-warm atomic metrics
    await redis.set('funding:events:today', 1)
    await redis.zadd('marketplace:popular', { score: 78, member: 'inv-103' })
    await redis.zadd('marketplace:popular', { score: 45, member: 'inv-101' })

    console.log('--- DATABASE SEEDED & CACHE PRE-WARMED FLUSH COMPLETED SUCCESSFULLY ---')

  } catch (err) {
    console.error('Seeding process failed:', err)
  }
}

// Execute if run directly
seed()
