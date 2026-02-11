const pool = require('../db');

const inventoryController = {
  // Get all items with category and location details (with pagination, search, and filters)
  getAllItems: async (req, res) => {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search = '', 
        category = '', 
        status = '' 
      } = req.query;

      const offset = (page - 1) * limit;

      // Build WHERE clause dynamically
      let whereConditions = [];
      let queryParams = [];
      let paramCount = 1;

      // Search filter (searches in item_code, name, description)
      if (search) {
        whereConditions.push(`(
          i.item_code ILIKE $${paramCount} OR 
          i.name ILIKE $${paramCount} OR 
          i.description ILIKE $${paramCount} OR
          c.name ILIKE $${paramCount}
        )`);
        queryParams.push(`%${search}%`);
        paramCount++;
      }

      // Category filter
      if (category) {
        whereConditions.push(`c.name = $${paramCount}`);
        queryParams.push(category);
        paramCount++;
      }

      // Status filter
      if (status) {
        whereConditions.push(`i.status = $${paramCount}`);
        queryParams.push(status);
        paramCount++;
      }

      const whereClause = whereConditions.length > 0 
        ? 'WHERE ' + whereConditions.join(' AND ') 
        : '';

      // Get total count
      const countQuery = `
        SELECT COUNT(*) as total
        FROM items i
        LEFT JOIN categories c ON i.category_id = c.id
        ${whereClause}
      `;
      const countResult = await pool.query(countQuery, queryParams);
      const totalItems = parseInt(countResult.rows[0].total);
      const totalPages = Math.ceil(totalItems / limit);

      // Get paginated items
      const itemsQuery = `
        SELECT 
          i.id,
          i.item_code,
          i.name,
          i.description,
          c.name as category,
          l.name as location,
          ic.name as condition,
          i.quantity,
          i.unit_price,
          i.total_value,
          i.status,
          i.acquisition_date,
          i.created_at
        FROM items i
        LEFT JOIN categories c ON i.category_id = c.id
        LEFT JOIN locations l ON i.location_id = l.id
        LEFT JOIN item_conditions ic ON i.condition_id = ic.id
        ${whereClause}
        ORDER BY i.created_at DESC
        LIMIT $${paramCount} OFFSET $${paramCount + 1}
      `;
      
      queryParams.push(limit, offset);
      const result = await pool.query(itemsQuery, queryParams);

      res.status(200).json({
        success: true,
        data: result.rows,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems,
          itemsPerPage: parseInt(limit),
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1
        }
      });
    } catch (error) {
      console.error('Error fetching items:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching inventory items'
      });
    }
  },

  // Get item by ID
  getItemById: async (req, res) => {
    try {
      const { id } = req.params;
      
      const result = await pool.query(`
        SELECT 
          i.*,
          c.name as category_name,
          l.name as location_name,
          ic.name as condition_name
        FROM items i
        LEFT JOIN categories c ON i.category_id = c.id
        LEFT JOIN locations l ON i.location_id = l.id
        LEFT JOIN item_conditions ic ON i.condition_id = ic.id
        WHERE i.id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Item not found'
        });
      }

      res.status(200).json({
        success: true,
        data: result.rows[0]
      });
    } catch (error) {
      console.error('Error fetching item:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching item'
      });
    }
  },

  // Create new item
  createItem: async (req, res) => {
    try {
      const {
        name,
        description,
        category_id,
        location_id,
        unit_price,
        acquisition_date
      } = req.body;

      // Validation (removed item_code, condition_id, status, quantity - these will be auto-generated/defaulted)
      if (!name || !category_id || !location_id || !unit_price) {
        return res.status(400).json({
          success: false,
          message: 'Please provide all required fields'
        });
      }

      // Get category info to generate item code
      const categoryResult = await pool.query(
        'SELECT name FROM categories WHERE id = $1',
        [category_id]
      );

      if (categoryResult.rows.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'Invalid category'
        });
      }

      const categoryName = categoryResult.rows[0].name;
      
      // Generate prefix from category name
      let prefix = '';
      if (categoryName.includes('Consumable')) {
        prefix = 'CONS';
      } else if (categoryName.includes('Non-Consumable')) {
        prefix = 'NCONS';
      } else {
        // Extract first letters of category words
        const words = categoryName.split(/[\s-]+/);
        prefix = words.map(w => w.charAt(0).toUpperCase()).join('').substring(0, 4);
      }

      // Get the last item code with this prefix
      const lastItemResult = await pool.query(
        `SELECT item_code FROM items 
         WHERE item_code LIKE $1 
         ORDER BY item_code DESC 
         LIMIT 1`,
        [`${prefix}-%`]
      );

      let itemNumber = 1;
      if (lastItemResult.rows.length > 0) {
        const lastCode = lastItemResult.rows[0].item_code;
        const lastNumber = parseInt(lastCode.split('-').pop());
        if (!isNaN(lastNumber)) {
          itemNumber = lastNumber + 1;
        }
      }

      // Generate new item code
      const item_code = `${prefix}-${itemNumber.toString().padStart(3, '0')}`;

      // Set defaults: condition_id = 1 (Excellent), status = 'Available', quantity = 0
      const condition_id = 1;
      const status = 'Available';
      const quantity = 0;

      // Calculate total value
      const total_value = quantity * unit_price;

      // Parse acquisition_date if provided (expected format: MM/DD/YYYY)
      let parsedDate = new Date();
      if (acquisition_date) {
        const dateParts = acquisition_date.split('/');
        if (dateParts.length === 3) {
          // MM/DD/YYYY format
          const month = parseInt(dateParts[0]) - 1; // JavaScript months are 0-indexed
          const day = parseInt(dateParts[1]);
          const year = parseInt(dateParts[2]);
          parsedDate = new Date(year, month, day);
        }
      }

      // Insert new item
      const result = await pool.query(`
        INSERT INTO items (
          item_code, name, description, category_id, location_id, 
          condition_id, quantity, unit_price, total_value, status, acquisition_date
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        RETURNING *
      `, [
        item_code,
        name,
        description || null,
        category_id,
        location_id,
        condition_id,
        quantity,
        unit_price,
        total_value,
        status,
        parsedDate
      ]);

      res.status(201).json({
        success: true,
        message: 'Item created successfully',
        data: result.rows[0]
      });
    } catch (error) {
      console.error('Error creating item:', error);
      res.status(500).json({
        success: false,
        message: 'Error creating item'
      });
    }
  },

  // Get all categories
  getCategories: async (req, res) => {
    try {
      const result = await pool.query('SELECT * FROM categories ORDER BY name');
      
      res.status(200).json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      console.error('Error fetching categories:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching categories'
      });
    }
  },

  // Get all locations
  getLocations: async (req, res) => {
    try {
      const result = await pool.query('SELECT * FROM locations ORDER BY name');
      
      res.status(200).json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      console.error('Error fetching locations:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching locations'
      });
    }
  },

  // Get all conditions
  getConditions: async (req, res) => {
    try {
      const result = await pool.query('SELECT * FROM item_conditions ORDER BY id');
      
      res.status(200).json({
        success: true,
        data: result.rows
      });
    } catch (error) {
      console.error('Error fetching conditions:', error);
      res.status(500).json({
        success: false,
        message: 'Error fetching conditions'
      });
    }
  }
};

module.exports = inventoryController;
