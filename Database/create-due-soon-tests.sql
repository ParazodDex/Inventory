-- Create multiple test transactions for Due Soon notifications
-- This will create transactions due today, tomorrow, and in 2-3 days

-- Transaction due today
INSERT INTO borrow_transactions 
  (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, status, approved_by, condition_on_borrow)
SELECT 
  'BRW-DUETODAY-' || EXTRACT(EPOCH FROM NOW())::BIGINT,
  (SELECT id FROM borrowers LIMIT 1 OFFSET 0),
  (SELECT id FROM items WHERE quantity > 0 AND status = 'Available' LIMIT 1 OFFSET 0),
  1,
  CURRENT_DATE - INTERVAL '5 days',
  CURRENT_DATE,
  'Borrowed',
  1,
  1;

-- Transaction due tomorrow  
INSERT INTO borrow_transactions 
  (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, status, approved_by, condition_on_borrow)
SELECT 
  'BRW-DUETOMORROW-' || EXTRACT(EPOCH FROM NOW())::BIGINT,
  (SELECT id FROM borrowers LIMIT 1 OFFSET 1),
  (SELECT id FROM items WHERE quantity > 0 AND status = 'Available' LIMIT 1 OFFSET 1),
  1,
  CURRENT_DATE - INTERVAL '4 days',
  CURRENT_DATE + INTERVAL '1 day',
  'Borrowed',
  1,
  1;

-- Transaction due in 2 days
INSERT INTO borrow_transactions 
  (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, status, approved_by, condition_on_borrow)
SELECT 
  'BRW-DUE2DAYS-' || EXTRACT(EPOCH FROM NOW())::BIGINT,
  (SELECT id FROM borrowers LIMIT 1 OFFSET 2),
  (SELECT id FROM items WHERE quantity > 0 AND status = 'Available' LIMIT 1 OFFSET 2),
  1,
  CURRENT_DATE - INTERVAL '3 days',
  CURRENT_DATE + INTERVAL '2 days',
  'Borrowed',
  1,
  1;

-- Transaction due in 3 days
INSERT INTO borrow_transactions 
  (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, status, approved_by, condition_on_borrow)
SELECT 
  'BRW-DUE3DAYS-' || EXTRACT(EPOCH FROM NOW())::BIGINT,
  (SELECT id FROM borrowers LIMIT 1 OFFSET 0),
  (SELECT id FROM items WHERE quantity > 0 AND status = 'Available' LIMIT 1 OFFSET 3),
  1,
  CURRENT_DATE - INTERVAL '2 days',
  CURRENT_DATE + INTERVAL '3 days',
  'Borrowed',
  1,
  1;

-- Verify the insertions
SELECT 
  transaction_code,
  expected_return_date,
  (expected_return_date - CURRENT_DATE) as days_until_due,
  CASE 
    WHEN expected_return_date = CURRENT_DATE THEN 'Due TODAY'
    WHEN expected_return_date = CURRENT_DATE + INTERVAL '1 day' THEN 'Due TOMORROW'
    ELSE 'Due in ' || (expected_return_date - CURRENT_DATE) || ' days'
  END as due_status
FROM borrow_transactions
WHERE transaction_code LIKE 'BRW-DUE%'
ORDER BY expected_return_date;
