-- PostgreSQL Database Schema for Fraud Detection & Financial Risk Analytics System

CREATE TABLE IF NOT EXISTS upload_batches (
    id SERIAL PRIMARY KEY,
    filename VARCHAR(255) NOT NULL,
    total_rows INTEGER NOT NULL DEFAULT 0,
    valid_rows INTEGER NOT NULL DEFAULT 0,
    missing_values_found INTEGER NOT NULL DEFAULT 0,
    duplicates_removed INTEGER NOT NULL DEFAULT 0,
    suspicious_flagged INTEGER NOT NULL DEFAULT 0,
    uploaded_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
    id SERIAL PRIMARY KEY,
    transaction_id VARCHAR(64) UNIQUE NOT NULL,
    customer_id VARCHAR(64) NOT NULL,
    transaction_date TIMESTAMP WITH TIME ZONE NOT NULL,
    amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
    transaction_type VARCHAR(50) NOT NULL,
    payment_method VARCHAR(50) NOT NULL,
    merchant VARCHAR(120) NOT NULL,
    location VARCHAR(100) NOT NULL,
    device_id VARCHAR(64),
    is_suspicious BOOLEAN NOT NULL DEFAULT FALSE,
    risk_score NUMERIC(5, 2) NOT NULL DEFAULT 0.00,
    risk_level VARCHAR(20) NOT NULL DEFAULT 'Low',
    anomaly_flags TEXT,          -- JSON array of triggered anomaly indicators
    anomaly_explanation TEXT,    -- Human-readable explanation of why flagged
    dataset_label INTEGER DEFAULT 0, -- Original dataset label if provided (0=legit, 1=fraud)
    batch_id INTEGER REFERENCES upload_batches(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for fast analytical queries & filtering
CREATE INDEX IF NOT EXISTS idx_transactions_tx_id ON transactions(transaction_id);
CREATE INDEX IF NOT EXISTS idx_transactions_customer_id ON transactions(customer_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(transaction_type);
CREATE INDEX IF NOT EXISTS idx_transactions_location ON transactions(location);
CREATE INDEX IF NOT EXISTS idx_transactions_suspicious ON transactions(is_suspicious);
CREATE INDEX IF NOT EXISTS idx_transactions_amount ON transactions(amount);
