const { Pool } = require('pg');
const dbConfig = require('../Database/db.config');

const pool = new Pool(dbConfig);

async function seedBorrowData() {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');

    // Check if borrowers already exist
    const borrowerCheck = await client.query('SELECT COUNT(*) FROM borrowers');
    
    if (parseInt(borrowerCheck.rows[0].count) > 0) {
      console.log('Borrowers already exist. Skipping seed...');
      await client.query('ROLLBACK');
      pool.end();
      return;
    }

    console.log('Seeding borrower data...');

    // Insert sample borrowers
    const borrowers = [
      { borrower_code: 'BR-20260207-001', first_name: 'Maria', last_name: 'Santos', phone: '09171234567', email: 'maria.santos@email.com', department: 'Engineering', borrower_type: 'Student' },
      { borrower_code: 'BR-20260207-002', first_name: 'Juan', last_name: 'Dela Cruz', phone: '09181234568', email: 'juan.delacruz@email.com', department: 'Science', borrower_type: 'Faculty' },
      { borrower_code: 'BR-20260207-003', first_name: 'Ana', last_name: 'Reyes', phone: '09191234569', email: 'ana.reyes@email.com', department: 'Arts', borrower_type: 'Student' },
      { borrower_code: 'BR-20260207-004', first_name: 'Pedro', last_name: 'Garcia', phone: '09201234570', email: 'pedro.garcia@email.com', department: 'Business', borrower_type: 'Staff' },
      { borrower_code: 'BR-20260207-005', first_name: 'Sofia', last_name: 'Torres', phone: '09211234571', email: 'sofia.torres@email.com', department: 'Medicine', borrower_type: 'Student' }
    ];

    for (const borrower of borrowers) {
      await client.query(
        `INSERT INTO borrowers (borrower_code, first_name, last_name, phone, email, department, borrower_type, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'Active')`,
        [borrower.borrower_code, borrower.first_name, borrower.last_name, borrower.phone, borrower.email, borrower.department, borrower.borrower_type]
      );
    }

    console.log(`✅ Inserted ${borrowers.length} borrowers`);

    // Get some items and borrowers for sample transactions
    const itemsResult = await client.query('SELECT id FROM items WHERE quantity > 0 LIMIT 8');
    const borrowersResult = await client.query('SELECT id FROM borrowers LIMIT 5');
    const userResult = await client.query('SELECT id FROM users LIMIT 1');

    if (itemsResult.rows.length > 0 && borrowersResult.rows.length > 0) {
      console.log('Creating sample borrow transactions...');

      // Sample transactions with different statuses
      const transactions = [
        {
          transaction_code: 'BRW-20260201-001',
          borrower_id: borrowersResult.rows[0].id,
          item_id: itemsResult.rows[0].id,
          quantity: 2,
          borrow_date: new Date('2026-02-01'),
          expected_return_date: new Date('2026-03-01'),
          status: 'Borrowed',
          notes: 'For classroom use',
          approved_by: userResult.rows[0]?.id,
          condition_on_borrow: 1
        },
        {
          transaction_code: 'BRW-20260125-001',
          borrower_id: borrowersResult.rows[1].id,
          item_id: itemsResult.rows[1].id,
          quantity: 1,
          borrow_date: new Date('2026-01-25'),
          expected_return_date: new Date('2026-02-25'),
          status: 'Borrowed',
          approved_by: userResult.rows[0]?.id,
          notes: 'For laboratory experiments',
          condition_on_borrow: 1
        },
        {
          transaction_code: 'BRW-20260110-001',
          borrower_id: borrowersResult.rows[2].id,
          item_id: itemsResult.rows[2].id,
          quantity: 3,
          borrow_date: new Date('2026-01-10'),
          expected_return_date: new Date('2026-01-25'),
          actual_return_date: new Date('2026-01-24'),
          status: 'Returned',
          approved_by: userResult.rows[0]?.id,
          notes: 'Returned in good condition',
          condition_on_borrow: 1,
          condition_on_return: 1,
          returned_to: userResult.rows[0]?.id
        },
        {
          transaction_code: 'BRW-20260105-001',
          borrower_id: borrowersResult.rows[3].id,
          item_id: itemsResult.rows[3].id,
          quantity: 1,
          borrow_date: new Date('2026-01-05'),
          expected_return_date: new Date('2026-01-15'),
          status: 'Borrowed',
          approved_by: userResult.rows[0]?.id,
          notes: 'For sports activities - OVERDUE',
          condition_on_borrow: 1
        },
        {
          transaction_code: 'BRW-20260203-001',
          borrower_id: borrowersResult.rows[4].id,
          item_id: itemsResult.rows[4].id,
          quantity: 2,
          borrow_date: new Date('2026-02-03'),
          expected_return_date: new Date('2026-03-03'),
          status: 'Borrowed',
          notes: 'For school event',
          approved_by: userResult.rows[0]?.id,
          condition_on_borrow: 1
        },
        {
          transaction_code: 'BRW-20260120-001',
          borrower_id: borrowersResult.rows[0].id,
          item_id: itemsResult.rows[5].id,
          quantity: 1,
          borrow_date: new Date('2026-01-20'),
          expected_return_date: new Date('2026-02-01'),
          actual_return_date: new Date('2026-02-01'),
          status: 'Returned',
          approved_by: userResult.rows[0]?.id,
          notes: 'Returned on time',
          condition_on_borrow: 1,
          condition_on_return: 1,
          returned_to: userResult.rows[0]?.id
        }
      ];

      for (const transaction of transactions) {
        await client.query(
          `INSERT INTO borrow_transactions 
           (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, 
            actual_return_date, status, notes, approved_by, condition_on_borrow, condition_on_return, returned_to)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
          [
            transaction.transaction_code,
            transaction.borrower_id,
            transaction.item_id,
            transaction.quantity,
            transaction.borrow_date,
            transaction.expected_return_date,
            transaction.actual_return_date || null,
            transaction.status,
            transaction.notes,
            transaction.approved_by || null,
            transaction.condition_on_borrow,
            transaction.condition_on_return || null,
            transaction.returned_to || null
          ]
        );
      }

      console.log(`✅ Inserted ${transactions.length} sample borrow transactions`);
    }

    await client.query('COMMIT');
    console.log('✅ Seed completed successfully!');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('❌ Error seeding data:', error);
  } finally {
    client.release();
    pool.end();
  }
}

seedBorrowData();
