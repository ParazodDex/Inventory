-- Complete Database Schema for SanBriIMS

-- ============================================
-- USERS & AUTHENTICATION (Already exists)
-- ============================================
-- See schema.sql for users table

-- ============================================
-- INVENTORY MANAGEMENT
-- ============================================

-- Categories for items
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Locations/Storage areas
CREATE TABLE IF NOT EXISTS locations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    building VARCHAR(100),
    room VARCHAR(50),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Item conditions
CREATE TABLE IF NOT EXISTS item_conditions (
    id SERIAL PRIMARY KEY,
    name VARCHAR(50) UNIQUE NOT NULL,
    description TEXT
);

-- Insert default conditions
INSERT INTO item_conditions (name, description) VALUES
('Excellent', 'Like new, no visible wear'),
('Good', 'Minor wear, fully functional'),
('Fair', 'Moderate wear, functional with minor issues'),
('Poor', 'Significant wear, limited functionality'),
('Damaged', 'Not functional, requires repair')
ON CONFLICT (name) DO NOTHING;

-- Inventory items
CREATE TABLE IF NOT EXISTS items (
    id SERIAL PRIMARY KEY,
    item_code VARCHAR(50) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    location_id INTEGER REFERENCES locations(id) ON DELETE SET NULL,
    condition_id INTEGER REFERENCES item_conditions(id) ON DELETE SET NULL,
    quantity INTEGER DEFAULT 1,
    unit_price DECIMAL(10, 2),
    total_value DECIMAL(10, 2),
    acquisition_date DATE,
    supplier VARCHAR(200),
    warranty_expiry DATE,
    status VARCHAR(50) DEFAULT 'Available', -- Available, In Use, Maintenance, Damaged, Disposed
    notes TEXT,
    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Item history/audit log
CREATE TABLE IF NOT EXISTS item_history (
    id SERIAL PRIMARY KEY,
    item_id INTEGER REFERENCES items(id) ON DELETE CASCADE,
    action VARCHAR(50) NOT NULL, -- Created, Updated, Moved, Condition Changed, etc.
    field_changed VARCHAR(100),
    old_value TEXT,
    new_value TEXT,
    changed_by INTEGER REFERENCES users(id),
    changed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    notes TEXT
);

-- ============================================
-- SUPPLY MONITORING
-- ============================================

-- Supply items that need monitoring
CREATE TABLE IF NOT EXISTS supplies (
    id SERIAL PRIMARY KEY,
    item_id INTEGER REFERENCES items(id) ON DELETE CASCADE,
    minimum_quantity INTEGER NOT NULL DEFAULT 10,
    reorder_quantity INTEGER NOT NULL DEFAULT 50,
    current_stock INTEGER NOT NULL DEFAULT 0,
    last_restocked DATE,
    status VARCHAR(50) DEFAULT 'Normal', -- Normal, Low Stock, Critical, Out of Stock
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Supply transactions
CREATE TABLE IF NOT EXISTS supply_transactions (
    id SERIAL PRIMARY KEY,
    supply_id INTEGER REFERENCES supplies(id) ON DELETE CASCADE,
    transaction_type VARCHAR(50) NOT NULL, -- Restock, Usage, Adjustment, Disposal
    quantity INTEGER NOT NULL,
    reason TEXT,
    performed_by INTEGER REFERENCES users(id),
    transaction_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- BORROW / RETURN SYSTEM
-- ============================================

-- Borrowers (can be students, staff, etc.)
CREATE TABLE IF NOT EXISTS borrowers (
    id SERIAL PRIMARY KEY,
    borrower_code VARCHAR(50) UNIQUE NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(100),
    phone VARCHAR(20),
    department VARCHAR(100),
    borrower_type VARCHAR(50), -- Student, Staff, Faculty, External
    status VARCHAR(50) DEFAULT 'Active', -- Active, Suspended, Inactive
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Borrow transactions
CREATE TABLE IF NOT EXISTS borrow_transactions (
    id SERIAL PRIMARY KEY,
    transaction_code VARCHAR(50) UNIQUE NOT NULL,
    item_id INTEGER REFERENCES items(id) ON DELETE RESTRICT,
    borrower_id INTEGER REFERENCES borrowers(id) ON DELETE RESTRICT,
    quantity INTEGER NOT NULL DEFAULT 1,
    borrow_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expected_return_date DATE NOT NULL,
    actual_return_date TIMESTAMP,
    status VARCHAR(50) DEFAULT 'Borrowed', -- Borrowed, Returned, Overdue, Lost
    condition_on_borrow INTEGER REFERENCES item_conditions(id),
    condition_on_return INTEGER REFERENCES item_conditions(id),
    notes TEXT,
    approved_by INTEGER REFERENCES users(id),
    returned_to INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================
-- INDEXES FOR PERFORMANCE
-- ============================================

CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);
CREATE INDEX IF NOT EXISTS idx_items_location ON items(location_id);
CREATE INDEX IF NOT EXISTS idx_items_status ON items(status);
CREATE INDEX IF NOT EXISTS idx_items_item_code ON items(item_code);

CREATE INDEX IF NOT EXISTS idx_item_history_item ON item_history(item_id);
CREATE INDEX IF NOT EXISTS idx_item_history_date ON item_history(changed_at);

CREATE INDEX IF NOT EXISTS idx_supplies_status ON supplies(status);
CREATE INDEX IF NOT EXISTS idx_supply_transactions_date ON supply_transactions(transaction_date);

CREATE INDEX IF NOT EXISTS idx_borrowers_code ON borrowers(borrower_code);
CREATE INDEX IF NOT EXISTS idx_borrowers_status ON borrowers(status);

CREATE INDEX IF NOT EXISTS idx_borrow_status ON borrow_transactions(status);
CREATE INDEX IF NOT EXISTS idx_borrow_dates ON borrow_transactions(borrow_date, expected_return_date);

-- ============================================
-- TRIGGERS
-- ============================================

-- Update timestamp triggers for all tables
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply triggers to all relevant tables
DROP TRIGGER IF EXISTS update_categories_updated_at ON categories;
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_locations_updated_at ON locations;
CREATE TRIGGER update_locations_updated_at BEFORE UPDATE ON locations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_items_updated_at ON items;
CREATE TRIGGER update_items_updated_at BEFORE UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_supplies_updated_at ON supplies;
CREATE TRIGGER update_supplies_updated_at BEFORE UPDATE ON supplies
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_borrowers_updated_at ON borrowers;
CREATE TRIGGER update_borrowers_updated_at BEFORE UPDATE ON borrowers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_borrow_transactions_updated_at ON borrow_transactions;
CREATE TRIGGER update_borrow_transactions_updated_at BEFORE UPDATE ON borrow_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger to log item changes
CREATE OR REPLACE FUNCTION log_item_changes()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN
        -- Log specific field changes
        IF OLD.location_id IS DISTINCT FROM NEW.location_id THEN
            INSERT INTO item_history (item_id, action, field_changed, old_value, new_value, changed_by)
            VALUES (NEW.id, 'Moved', 'location_id', OLD.location_id::TEXT, NEW.location_id::TEXT, NEW.created_by);
        END IF;
        
        IF OLD.condition_id IS DISTINCT FROM NEW.condition_id THEN
            INSERT INTO item_history (item_id, action, field_changed, old_value, new_value, changed_by)
            VALUES (NEW.id, 'Condition Changed', 'condition_id', OLD.condition_id::TEXT, NEW.condition_id::TEXT, NEW.created_by);
        END IF;
        
        IF OLD.status IS DISTINCT FROM NEW.status THEN
            INSERT INTO item_history (item_id, action, field_changed, old_value, new_value, changed_by)
            VALUES (NEW.id, 'Status Changed', 'status', OLD.status, NEW.status, NEW.created_by);
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS log_item_changes_trigger ON items;
CREATE TRIGGER log_item_changes_trigger AFTER UPDATE ON items
    FOR EACH ROW EXECUTE FUNCTION log_item_changes();

-- Auto-update supply status based on stock levels
CREATE OR REPLACE FUNCTION update_supply_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.current_stock = 0 THEN
        NEW.status = 'Out of Stock';
    ELSIF NEW.current_stock <= (NEW.minimum_quantity * 0.5) THEN
        NEW.status = 'Critical';
    ELSIF NEW.current_stock <= NEW.minimum_quantity THEN
        NEW.status = 'Low Stock';
    ELSE
        NEW.status = 'Normal';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_supply_status_trigger ON supplies;
CREATE TRIGGER update_supply_status_trigger BEFORE INSERT OR UPDATE OF current_stock ON supplies
    FOR EACH ROW EXECUTE FUNCTION update_supply_status();

-- Auto-update borrow status for overdue items
CREATE OR REPLACE FUNCTION check_overdue_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'Borrowed' AND NEW.expected_return_date < CURRENT_DATE THEN
        NEW.status = 'Overdue';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS check_overdue_trigger ON borrow_transactions;
CREATE TRIGGER check_overdue_trigger BEFORE INSERT OR UPDATE ON borrow_transactions
    FOR EACH ROW EXECUTE FUNCTION check_overdue_status();
