-- Add return_notes column to borrow_transactions table
-- Run this in your PostgreSQL database

ALTER TABLE borrow_transactions 
ADD COLUMN IF NOT EXISTS return_notes TEXT;

-- Add comment to the column
COMMENT ON COLUMN borrow_transactions.return_notes IS 'Notes added when returning the borrowed item';
