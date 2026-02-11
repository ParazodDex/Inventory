-- Make transaction ID 8 overdue for testing
-- This sets the expected return date to 5 days ago

UPDATE borrow_transactions
SET expected_return_date = CURRENT_DATE - INTERVAL '5 days'
WHERE id = 8;

-- Verify the update
SELECT 
    id,
    transaction_code,
    status,
    expected_return_date,
    CURRENT_DATE as today,
    (CURRENT_DATE - expected_return_date) as days_overdue,
    CASE 
        WHEN expected_return_date < CURRENT_DATE THEN 'OVERDUE'
        ELSE 'NOT OVERDUE'
    END as overdue_status
FROM borrow_transactions
WHERE id = 8;

-- Check all borrowed transactions
SELECT 
    bt.id,
    bt.transaction_code,
    bt.status,
    bt.expected_return_date,
    CURRENT_DATE as today,
    (CURRENT_DATE - bt.expected_return_date) as days_overdue,
    br.first_name || ' ' || br.last_name as borrower,
    i.name as item
FROM borrow_transactions bt
JOIN borrowers br ON bt.borrower_id = br.id
JOIN items i ON bt.item_id = i.id
WHERE bt.status = 'Borrowed'
ORDER BY bt.expected_return_date;
