import { pgTable, text, integer, doublePrecision, timestamp, jsonb } from 'drizzle-orm/pg-core'
import { relations } from 'drizzle-orm'

// 1. Users Table
export const users = pgTable('users', {
  id: text('id').primaryKey(), // maps to Supabase auth.uid()
  email: text('email').notNull().unique(),
  role: text('role', { enum: ['BORROWER', 'LENDER', 'ADMIN'] }).notNull(),
  companyName: text('company_name').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// 2. Invoices Table
export const invoices = pgTable('invoices', {
  id: text('id').primaryKey(),
  borrowerId: text('borrower_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  amount: doublePrecision('amount').notNull(),
  currency: text('currency').default('USD').notNull(),
  dueDate: text('due_date').notNull(), // stored as YYYY-MM-DD
  status: text('status', {
    enum: ['DRAFT', 'SUBMITTED', 'SCORING', 'UNDERWRITTEN', 'FUNDED', 'REPAID'],
  })
    .default('DRAFT')
    .notNull(),
  encryptedCounterpartyData: jsonb('encrypted_counterparty_data').notNull().$type<{
    name: string
    taxId: string
    paymentRouting: string
    rawMetadata: string
  }>(),
  riskScore: integer('risk_score'),
  riskCategory: text('risk_category', { enum: ['LOW', 'MEDIUM', 'HIGH'] }),
  aiSummary: text('ai_summary'),
  views: integer('views').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// 3. Financing Offers Table
export const financingOffers = pgTable('financing_offers', {
  id: text('id').primaryKey(),
  invoiceId: text('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  lenderId: text('lender_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  amountOffered: doublePrecision('amount_offered').notNull(),
  interestRate: doublePrecision('interest_rate').notNull(), // APR percentage e.g. 4.25
  status: text('status', { enum: ['PENDING', 'ACCEPTED', 'REJECTED'] })
    .default('PENDING')
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// 4. Transactions Table (Bank clearing logs)
export const transactions = pgTable('transactions', {
  id: text('id').primaryKey(),
  invoiceId: text('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  fromUser: text('from_user').notNull(), // Sender companyName or "Clearing Escrow"
  toUser: text('to_user').notNull(), // Receiver companyName or "Clearing Escrow"
  amount: doublePrecision('amount').notNull(),
  type: text('type', { enum: ['FUNDING', 'REPAYMENT', 'SETTLEMENT'] }).notNull(),
  status: text('status', { enum: ['PENDING', 'COMPLETED', 'FAILED'] })
    .default('PENDING')
    .notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// 5. AI Risk Logs Table (Permanent audits)
export const aiRiskLogs = pgTable('ai_risk_logs', {
  id: text('id').primaryKey(),
  invoiceId: text('invoice_id')
    .notNull()
    .references(() => invoices.id, { onDelete: 'cascade' }),
  score: integer('score').notNull(),
  explanation: text('explanation').notNull(),
  modelVersion: text('model_version').notNull(), // e.g. gpt-4o-fintech-v2.1
  createdAt: timestamp('created_at').defaultNow().notNull(),
})

// --- RELATIONS FOR EXPENSIVE DB JOINS REDUCTION ---

export const usersRelations = relations(users, ({ many }) => ({
  invoices: many(invoices),
  offers: many(financingOffers),
}))

export const invoicesRelations = relations(invoices, ({ one, many }) => ({
  borrower: one(users, {
    fields: [invoices.borrowerId],
    references: [users.id],
  }),
  offers: many(financingOffers),
  transactions: many(transactions),
  aiLogs: many(aiRiskLogs),
}))

export const financingOffersRelations = relations(financingOffers, ({ one }) => ({
  invoice: one(invoices, {
    fields: [financingOffers.invoiceId],
    references: [invoices.id],
  }),
  lender: one(users, {
    fields: [financingOffers.lenderId],
    references: [users.id],
  }),
}))

export const transactionsRelations = relations(transactions, ({ one }) => ({
  invoice: one(invoices, {
    fields: [transactions.invoiceId],
    references: [invoices.id],
  }),
}))

export const aiRiskLogsRelations = relations(aiRiskLogs, ({ one }) => ({
  invoice: one(invoices, {
    fields: [aiRiskLogs.invoiceId],
    references: [invoices.id],
  }),
}))
