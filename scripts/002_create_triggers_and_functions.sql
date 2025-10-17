-- Function to update stock quantity when sales occur
CREATE OR REPLACE FUNCTION update_stock_on_sale()
RETURNS TRIGGER AS $$
BEGIN
  -- Reduce stock quantity
  UPDATE products 
  SET stock_quantity = stock_quantity - NEW.quantity,
      updated_at = NOW()
  WHERE id = NEW.product_id;
  
  -- Create stock movement record
  INSERT INTO stock_movements (product_id, movement_type, quantity, reference_id, reference_type, notes)
  VALUES (NEW.product_id, 'out', NEW.quantity, NEW.sale_id, 'sale', 'Stock reduced due to sale');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to update stock on sale
CREATE TRIGGER trigger_update_stock_on_sale
  AFTER INSERT ON sale_items
  FOR EACH ROW
  EXECUTE FUNCTION update_stock_on_sale();

-- Function to check for low stock and create notifications
CREATE OR REPLACE FUNCTION check_low_stock()
RETURNS TRIGGER AS $$
BEGIN
  -- Check if stock is at minimum level (100 pieces)
  IF NEW.stock_quantity <= NEW.min_stock_level AND OLD.stock_quantity > NEW.min_stock_level THEN
    INSERT INTO notifications (type, title, message, product_id)
    VALUES (
      'low_stock',
      'Low Stock Alert',
      'Product "' || NEW.name || '" is running low. Current stock: ' || NEW.stock_quantity || ' pieces.',
      NEW.id
    );
  END IF;
  
  -- Check if stock is at reorder level (25 pieces) - trigger auto order
  IF NEW.stock_quantity <= NEW.reorder_level AND OLD.stock_quantity > NEW.reorder_level THEN
    -- Create automatic purchase order
    INSERT INTO purchase_orders (supplier_id, status, notes)
    VALUES (
      NEW.supplier_id,
      'auto_generated',
      'Automatically generated order for low stock product: ' || NEW.name
    );
    
    -- Get the created purchase order ID
    WITH new_order AS (
      SELECT id FROM purchase_orders 
      WHERE supplier_id = NEW.supplier_id 
      AND status = 'auto_generated' 
      ORDER BY created_at DESC 
      LIMIT 1
    )
    INSERT INTO purchase_order_items (purchase_order_id, product_id, quantity, unit_price, total_price)
    SELECT no.id, NEW.id, 200, NEW.cost_price, (200 * NEW.cost_price)
    FROM new_order no;
    
    -- Create notification for auto order
    INSERT INTO notifications (type, title, message, product_id)
    VALUES (
      'auto_order',
      'Auto Order Created',
      'Automatic purchase order created for "' || NEW.name || '". Quantity: 200 pieces.',
      NEW.id
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to check low stock
CREATE TRIGGER trigger_check_low_stock
  AFTER UPDATE OF stock_quantity ON products
  FOR EACH ROW
  EXECUTE FUNCTION check_low_stock();

-- Function to check for expired products
CREATE OR REPLACE FUNCTION check_expired_products()
RETURNS void AS $$
BEGIN
  -- Create notifications for products expiring in 3 days
  INSERT INTO notifications (type, title, message, product_id)
  SELECT 
    'expired',
    'Product Expiring Soon',
    'Product "' || name || '" expires on ' || expiry_date || '. Current stock: ' || stock_quantity || ' pieces.',
    id
  FROM products 
  WHERE expiry_date <= CURRENT_DATE + INTERVAL '3 days'
    AND expiry_date > CURRENT_DATE
    AND stock_quantity > 0
    AND NOT EXISTS (
      SELECT 1 FROM notifications 
      WHERE product_id = products.id 
      AND type = 'expired' 
      AND created_at > CURRENT_DATE
    );
END;
$$ LANGUAGE plpgsql;

-- Function to update purchase order totals
CREATE OR REPLACE FUNCTION update_purchase_order_total()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE purchase_orders 
  SET total_amount = (
    SELECT COALESCE(SUM(total_price), 0)
    FROM purchase_order_items 
    WHERE purchase_order_id = COALESCE(NEW.purchase_order_id, OLD.purchase_order_id)
  ),
  updated_at = NOW()
  WHERE id = COALESCE(NEW.purchase_order_id, OLD.purchase_order_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

-- Triggers for purchase order totals
CREATE TRIGGER trigger_update_po_total_insert
  AFTER INSERT ON purchase_order_items
  FOR EACH ROW
  EXECUTE FUNCTION update_purchase_order_total();

CREATE TRIGGER trigger_update_po_total_update
  AFTER UPDATE ON purchase_order_items
  FOR EACH ROW
  EXECUTE FUNCTION update_purchase_order_total();

CREATE TRIGGER trigger_update_po_total_delete
  AFTER DELETE ON purchase_order_items
  FOR EACH ROW
  EXECUTE FUNCTION update_purchase_order_total();
