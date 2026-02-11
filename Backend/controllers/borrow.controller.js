const pool = require('../db');

// Get all borrow transactions with pagination, search, and filters
const getAllBorrowTransactions = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 10, 
      search = '', 
      status = '' 
    } = req.query;

    const offset = (page - 1) * limit;

    // Build the WHERE clause dynamically
    let whereConditions = [];
    let queryParams = [];
    let paramCounter = 1;

    // Search across borrower name, item name, and transaction code
    if (search) {
      whereConditions.push(`(
        br.first_name ILIKE $${paramCounter} OR 
        br.last_name ILIKE $${paramCounter} OR 
        br.borrower_code ILIKE $${paramCounter} OR 
        i.name ILIKE $${paramCounter} OR 
        bt.transaction_code ILIKE $${paramCounter}
      )`);
      queryParams.push(`%${search}%`);
      paramCounter++;
    }

    // Filter by status
    if (status) {
      whereConditions.push(`bt.status = $${paramCounter}`);
      queryParams.push(status);
      paramCounter++;
    }

    const whereClause = whereConditions.length > 0 
      ? 'WHERE ' + whereConditions.join(' AND ')
      : '';

    // Get total count
    const countQuery = `
      SELECT COUNT(*) 
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      ${whereClause}
    `;
    const countResult = await pool.query(countQuery, queryParams);
    const totalItems = parseInt(countResult.rows[0].count);

    // Get paginated results with all necessary information
    queryParams.push(limit, offset);
    const dataQuery = `
      SELECT 
        bt.id,
        bt.transaction_code,
        bt.borrower_id,
        br.borrower_code,
        br.first_name,
        br.last_name,
        br.phone,
        br.email,
        bt.item_id,
        i.item_code,
        i.name as item_name,
        bt.quantity,
        bt.borrow_date,
        bt.expected_return_date,
        bt.actual_return_date,
        CASE 
          WHEN bt.status = 'Borrowed' AND bt.expected_return_date < CURRENT_DATE THEN 'Overdue'
          ELSE bt.status
        END as status,
        bt.notes,
        bt.return_notes,
        bt.approved_by,
        u.username as approver_username,
        ic1.name as condition_on_borrow,
        ic2.name as condition_on_return
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      LEFT JOIN users u ON bt.approved_by = u.id
      LEFT JOIN item_conditions ic1 ON bt.condition_on_borrow = ic1.id
      LEFT JOIN item_conditions ic2 ON bt.condition_on_return = ic2.id
      ${whereClause}
      ORDER BY 
        CASE 
          WHEN bt.status = 'Borrowed' AND bt.expected_return_date < CURRENT_DATE THEN 1
          WHEN bt.status = 'Borrowed' THEN 2
          ELSE 3
        END,
        bt.created_at DESC
      LIMIT $${paramCounter} OFFSET $${paramCounter + 1}
    `;
    const dataResult = await pool.query(dataQuery, queryParams);

    res.json({
      transactions: dataResult.rows,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalItems / limit),
        totalItems,
        itemsPerPage: parseInt(limit)
      }
    });
  } catch (error) {
    console.error('Error fetching borrow transactions:', error);
    res.status(500).json({ error: 'Failed to fetch borrow transactions' });
  }
};

// Create new borrow request
const createBorrowRequest = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { 
      borrower_id, 
      item_id, 
      quantity, 
      expected_return_date, 
      notes,
      condition_on_borrow
    } = req.body;

    // Get userId from the verified token (req.userId is set by auth middleware)
    const userId = req.userId;

    // Validate required fields
    if (!borrower_id || !item_id || !quantity || !expected_return_date) {
      return res.status(400).json({ 
        error: 'Borrower, item, quantity, and expected return date are required' 
      });
    }

    // Parse numeric fields
    const parsedBorrowerId = parseInt(borrower_id);
    const parsedItemId = parseInt(item_id);
    const parsedQuantity = parseInt(quantity);
    const parsedCondition = parseInt(condition_on_borrow) || 1;

    // Validate parsed values
    if (isNaN(parsedBorrowerId) || isNaN(parsedItemId) || isNaN(parsedQuantity)) {
      return res.status(400).json({ 
        error: 'Invalid numeric values for borrower_id, item_id, or quantity' 
      });
    }

    await client.query('BEGIN');

    // Check if item has enough quantity available
    const itemCheck = await client.query(
      'SELECT quantity, status FROM items WHERE id = $1',
      [parsedItemId]
    );

    if (itemCheck.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Item not found' });
    }

    if (itemCheck.rows[0].quantity < parsedQuantity) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: `Insufficient quantity. Available: ${itemCheck.rows[0].quantity}` 
      });
    }

    // Parse the date - can be in YYYY-MM-DD or MM/DD/YYYY format
    let parsedDate;
    if (expected_return_date.includes('/')) {
      // MM/DD/YYYY format
      const dateParts = expected_return_date.split('/');
      parsedDate = new Date(dateParts[2], dateParts[0] - 1, dateParts[1]);
    } else {
      // YYYY-MM-DD format (HTML5 date input)
      parsedDate = new Date(expected_return_date);
    }

    // Validate parsed date
    if (isNaN(parsedDate.getTime())) {
      await client.query('ROLLBACK');
      return res.status(400).json({ 
        error: 'Invalid date format for expected_return_date' 
      });
    }

    // Generate transaction code (BRW-YYYYMMDD-XXX)
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const countResult = await client.query(
      `SELECT COUNT(*) FROM borrow_transactions 
       WHERE transaction_code LIKE $1`,
      [`BRW-${dateStr}-%`]
    );
    const count = parseInt(countResult.rows[0].count) + 1;
    const transaction_code = `BRW-${dateStr}-${String(count).padStart(3, '0')}`;

    // Create borrow transaction with Borrowed status
    const result = await client.query(
      `INSERT INTO borrow_transactions 
       (transaction_code, borrower_id, item_id, quantity, borrow_date, expected_return_date, 
        status, notes, approved_by, condition_on_borrow)
       VALUES ($1, $2, $3, $4, CURRENT_DATE, $5, 'Borrowed', $6, $7, $8)
       RETURNING *`,
      [transaction_code, parsedBorrowerId, parsedItemId, parsedQuantity, parsedDate, notes || null, userId, parsedCondition]
    );

    // Deduct quantity from items
    await client.query(
      'UPDATE items SET quantity = quantity - $1 WHERE id = $2',
      [parsedQuantity, parsedItemId]
    );

    // Update item status to Borrowed if quantity becomes 0
    await client.query(
      `UPDATE items 
       SET status = CASE WHEN quantity = 0 THEN 'Borrowed' ELSE status END
       WHERE id = $1`,
      [parsedItemId]
    );

    await client.query('COMMIT');

    res.status(201).json({ 
      message: 'Borrow request created successfully',
      transaction: result.rows[0]
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating borrow request:', error);
    console.error('Error details:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({ 
      error: 'Failed to create borrow request',
      details: error.message 
    });
  } finally {
    client.release();
  }
};

// Return item
const returnItem = async (req, res) => {
  const client = await pool.connect();
  
  try {
    const { id } = req.params;
    const { condition_on_return, return_notes } = req.body;
    
    // Get userId from the verified token (req.userId is set by auth middleware)
    const userId = req.userId;

    await client.query('BEGIN');

    // Get transaction details
    const transactionResult = await client.query(
      'SELECT * FROM borrow_transactions WHERE id = $1',
      [id]
    );

    if (transactionResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Transaction not found' });
    }

    const transaction = transactionResult.rows[0];

    if (transaction.status === 'Returned') {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Item already returned' });
    }

    // Update transaction status
    await client.query(
      `UPDATE borrow_transactions 
       SET status = 'Returned', actual_return_date = CURRENT_TIMESTAMP, 
           condition_on_return = $1, returned_to = $2, return_notes = $3, updated_at = CURRENT_TIMESTAMP
       WHERE id = $4`,
      [condition_on_return || 1, userId, return_notes || null, id]
    );

    // Add quantity back to items
    await client.query(
      'UPDATE items SET quantity = quantity + $1 WHERE id = $2',
      [transaction.quantity, transaction.item_id]
    );

    // Update item status back to Available and update condition based on return condition
    await client.query(
      `UPDATE items 
       SET status = CASE WHEN status = 'Borrowed' THEN 'Available' ELSE status END,
           condition_id = $1
       WHERE id = $2`,
      [condition_on_return || 1, transaction.item_id]
    );

    await client.query('COMMIT');

    res.json({ message: 'Item returned successfully' });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error returning item:', error);
    res.status(500).json({ error: 'Failed to return item' });
  } finally {
    client.release();
  }
};

// Get overdue items
const getOverdueTransactions = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        bt.id,
        bt.transaction_code,
        br.borrower_code,
        br.first_name,
        br.last_name,
        br.phone,
        i.item_code,
        i.name as item_name,
        bt.quantity,
        bt.borrow_date,
        bt.expected_return_date,
        CURRENT_DATE - bt.expected_return_date as days_overdue
      FROM borrow_transactions bt
      JOIN borrowers br ON bt.borrower_id = br.id
      JOIN items i ON bt.item_id = i.id
      WHERE bt.status = 'Overdue'
      ORDER BY days_overdue DESC`
    );

    res.json({ overdueTransactions: result.rows });
  } catch (error) {
    console.error('Error fetching overdue transactions:', error);
    res.status(500).json({ error: 'Failed to fetch overdue transactions' });
  }
};

// Get all borrowers
const getAllBorrowers = async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM borrowers WHERE status = $1 ORDER BY last_name, first_name',
      ['Active']
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching borrowers:', error);
    res.status(500).json({ error: 'Failed to fetch borrowers' });
  }
};

// Get available items for borrowing
const getAvailableItems = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        i.id,
        i.item_code,
        i.name,
        i.quantity,
        c.name as category_name
      FROM items i
      JOIN categories c ON i.category_id = c.id
      WHERE i.quantity > 0 AND i.status IN ('Available', 'Borrowed')
      ORDER BY i.name`
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Error fetching available items:', error);
    res.status(500).json({ error: 'Failed to fetch available items' });
  }
};

// Create new borrower
const createBorrower = async (req, res) => {
  try {
    const { first_name, last_name, phone, email, department, borrower_type } = req.body;

    if (!first_name || !last_name) {
      return res.status(400).json({ 
        error: 'First name and last name are required' 
      });
    }

    // Generate borrower code (BR-YYYYMMDD-XXX)
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const countResult = await pool.query(
      `SELECT COUNT(*) FROM borrowers 
       WHERE borrower_code LIKE $1`,
      [`BR-${dateStr}-%`]
    );
    const count = parseInt(countResult.rows[0].count) + 1;
    const borrower_code = `BR-${dateStr}-${String(count).padStart(3, '0')}`;

    const result = await pool.query(
      `INSERT INTO borrowers (borrower_code, first_name, last_name, phone, email, department, borrower_type, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Active')
       RETURNING *`,
      [borrower_code, first_name, last_name, phone || null, email || null, department || null, borrower_type || 'Student']
    );

    res.status(201).json({ 
      message: 'Borrower created successfully',
      borrower: result.rows[0]
    });
  } catch (error) {
    console.error('Error creating borrower:', error);
    res.status(500).json({ error: 'Failed to create borrower' });
  }
};

module.exports = {
  getAllBorrowTransactions,
  createBorrowRequest,
  returnItem,
  getOverdueTransactions,
  getAllBorrowers,
  getAvailableItems,
  createBorrower
};
