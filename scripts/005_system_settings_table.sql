-- Create system_settings table for application configuration
CREATE TABLE IF NOT EXISTS system_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    store_name VARCHAR(255) DEFAULT 'Smart Supermarket',
    store_address TEXT,
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    
    -- Inventory settings
    low_stock_threshold INTEGER DEFAULT 100,
    critical_stock_threshold INTEGER DEFAULT 25,
    auto_reorder_enabled BOOLEAN DEFAULT true,
    expiry_alerts_enabled BOOLEAN DEFAULT true,
    
    -- Email settings
    smtp_host VARCHAR(255),
    smtp_port INTEGER DEFAULT 587,
    smtp_username VARCHAR(255),
    smtp_password VARCHAR(255),
    email_notifications_enabled BOOLEAN DEFAULT false,
    
    -- Automation settings
    auto_order_generation BOOLEAN DEFAULT true,
    default_supplier_id UUID REFERENCES suppliers(id),
    order_frequency VARCHAR(20) DEFAULT 'daily',
    order_time TIME DEFAULT '09:00:00',
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    CONSTRAINT single_settings_row CHECK (id = 1)
);

-- Insert default settings
INSERT INTO system_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

-- Create trigger to update updated_at
CREATE OR REPLACE FUNCTION update_system_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER system_settings_updated_at
    BEFORE UPDATE ON system_settings
    FOR EACH ROW
    EXECUTE FUNCTION update_system_settings_updated_at();
