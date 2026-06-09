-- --- CANTONFLOW SECURE LEDGER RLS MIGRATIONS SCRIPTS ---
-- Execute these queries inside your Supabase Database SQL Editor to establish Row-Level Security.

-- =========================================================================
-- 1. ENABLE ROW-LEVEL SECURITY
-- =========================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE financing_offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE ai_risk_logs ENABLE ROW LEVEL SECURITY;

-- =========================================================================
-- 2. USERS TABLE POLICIES
-- =========================================================================

-- Anyone can read user registry metadata (necessary for counterparty name checks in joins)
CREATE POLICY "Enable read access for all active nodes" 
ON users FOR SELECT 
USING (true);

-- Users can only modify their own profile data
CREATE POLICY "Users can modify their own details" 
ON users FOR UPDATE 
USING (auth.uid()::text = id);

-- =========================================================================
-- 3. INVOICES TABLE POLICIES (Canton Selective Disclosure Enforcer)
-- =========================================================================

-- Borrowers can see and manage their own invoice assets
CREATE POLICY "Borrowers can manage their own invoices" 
ON invoices FOR ALL 
USING (auth.uid()::text = borrower_id);

-- Lenders can only view invoices that have been fully underwritten and are open on the marketplace
CREATE POLICY "Lenders can view underwritten marketplace invoices" 
ON invoices FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE users.id = auth.uid()::text AND users.role = 'LENDER'
  ) 
  AND status = 'UNDERWRITTEN'
);

-- Lenders can also read invoices they have already funded (accepted bids)
CREATE POLICY "Lenders can view their funded invoices" 
ON invoices FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM financing_offers 
    WHERE financing_offers.invoice_id = invoices.id 
      AND financing_offers.lender_id = auth.uid()::text 
      AND financing_offers.status = 'ACCEPTED'
  )
);

-- =========================================================================
-- 4. FINANCING OFFERS TABLE POLICIES
-- =========================================================================

-- Lenders can manage (create, view, update) their own financing credit bids
CREATE POLICY "Lenders can manage their own offers" 
ON financing_offers FOR ALL 
USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE users.id = auth.uid()::text AND users.role = 'LENDER'
  ) 
  AND lender_id = auth.uid()::text
);

-- Borrowers can view offers placed specifically on invoices they own
CREATE POLICY "Borrowers can view offers on their own invoices" 
ON financing_offers FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM invoices 
    WHERE invoices.id = financing_offers.invoice_id 
      AND invoices.borrower_id = auth.uid()::text
  )
);

-- Borrowers can update offers specifically to mark them ACCEPTED
CREATE POLICY "Borrowers can accept offers on their own invoices" 
ON financing_offers FOR UPDATE 
USING (
  EXISTS (
    SELECT 1 FROM invoices 
    WHERE invoices.id = financing_offers.invoice_id 
      AND invoices.borrower_id = auth.uid()::text
  )
);

-- =========================================================================
-- 5. TRANSACTIONS TABLE POLICIES (Audit Ledger Logs)
-- =========================================================================

-- Active participants (borrower or lender) can view transactions linked to their invoices
CREATE POLICY "Participants can view their transactions" 
ON transactions FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM invoices 
    WHERE invoices.id = transactions.invoice_id 
      AND (
        invoices.borrower_id = auth.uid()::text 
        OR EXISTS (
          SELECT 1 FROM financing_offers 
          WHERE financing_offers.invoice_id = invoices.id 
            AND financing_offers.lender_id = auth.uid()::text 
            AND financing_offers.status = 'ACCEPTED'
        )
      )
  )
);

-- =========================================================================
-- 6. AI RISK LOGS TABLE POLICIES (Underwriting Audits)
-- =========================================================================

-- Only certified Lenders and Network Administrators can view OpenAI underwriting risk evaluations
CREATE POLICY "Lenders and admins can view credit scoring logs" 
ON ai_risk_logs FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM users 
    WHERE users.id = auth.uid()::text 
      AND (users.role = 'LENDER' OR users.role = 'ADMIN')
  )
);
