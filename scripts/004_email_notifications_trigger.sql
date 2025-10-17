-- Function to send email notifications for low stock
CREATE OR REPLACE FUNCTION send_low_stock_email_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- Only send email if stock just crossed the minimum threshold
  IF NEW.stock_quantity <= NEW.min_stock_level AND OLD.stock_quantity > NEW.min_stock_level THEN
    -- In a real implementation, this would call an external email service
    -- For now, we'll just log the email that should be sent
    
    RAISE NOTICE 'EMAIL NOTIFICATION: Low stock alert for product % (ID: %) - Current stock: %, Min level: %', 
      NEW.name, NEW.id, NEW.stock_quantity, NEW.min_stock_level;
    
    -- You could also insert into an email_queue table for processing by a background job
    -- INSERT INTO email_queue (recipient_type, recipient_id, email_type, subject, message, product_id)
    -- VALUES ('supplier', NEW.supplier_id, 'low_stock', 
    --         'Low Stock Alert - ' || NEW.name,
    --         'Product ' || NEW.name || ' is running low. Current stock: ' || NEW.stock_quantity || ' units.',
    --         NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Function to send email notifications for auto orders
CREATE OR REPLACE FUNCTION send_auto_order_email_notification()
RETURNS TRIGGER AS $$
BEGIN
  -- Send email notification when an auto order is created
  IF NEW.status = 'auto_generated' THEN
    RAISE NOTICE 'EMAIL NOTIFICATION: Auto order created (ID: %) for supplier %', 
      NEW.id, NEW.supplier_id;
    
    -- In a real implementation, this would trigger an email to the supplier
    -- INSERT INTO email_queue (recipient_type, recipient_id, email_type, subject, message, order_id)
    -- VALUES ('supplier', NEW.supplier_id, 'auto_order',
    --         'Automatic Purchase Order Created - PO-' || substring(NEW.id::text from 1 for 8),
    --         'An automatic purchase order has been created due to low stock levels. Please review and confirm.',
    --         NEW.id);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for low stock email notifications
DROP TRIGGER IF EXISTS trigger_send_low_stock_email ON products;
CREATE TRIGGER trigger_send_low_stock_email
  AFTER UPDATE OF stock_quantity ON products
  FOR EACH ROW
  EXECUTE FUNCTION send_low_stock_email_notification();

-- Trigger for auto order email notifications  
DROP TRIGGER IF EXISTS trigger_send_auto_order_email ON purchase_orders;
CREATE TRIGGER trigger_send_auto_order_email
  AFTER INSERT ON purchase_orders
  FOR EACH ROW
  EXECUTE FUNCTION send_auto_order_email_notification();

-- Function to check for expiring products and send notifications
CREATE OR REPLACE FUNCTION send_expiry_email_notifications()
RETURNS void AS $$
DECLARE
  expiring_product RECORD;
BEGIN
  -- Find products expiring in the next 3 days
  FOR expiring_product IN
    SELECT p.*, s.name as supplier_name, s.email as supplier_email
    FROM products p
    LEFT JOIN suppliers s ON p.supplier_id = s.id
    WHERE p.expiry_date <= CURRENT_DATE + INTERVAL '3 days'
      AND p.expiry_date > CURRENT_DATE
      AND p.stock_quantity > 0
  LOOP
    RAISE NOTICE 'EMAIL NOTIFICATION: Product % expires on % - Supplier: %', 
      expiring_product.name, expiring_product.expiry_date, expiring_product.supplier_name;
    
    -- Create notification record
    INSERT INTO notifications (type, title, message, product_id)
    VALUES (
      'expired',
      'Product Expiring Soon',
      'Product "' || expiring_product.name || '" expires on ' || expiring_product.expiry_date || '. Current stock: ' || expiring_product.stock_quantity || ' pieces.',
      expiring_product.id
    );
    
    -- In a real implementation, send email to supplier
    -- INSERT INTO email_queue (recipient_type, recipient_id, email_type, subject, message, product_id)
    -- VALUES ('supplier', expiring_product.supplier_id, 'expiry',
    --         'Product Expiry Alert - ' || expiring_product.name,
    --         'Product ' || expiring_product.name || ' expires on ' || expiring_product.expiry_date || '. Please arrange for removal or discount sale.',
    --         expiring_product.id);
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- You could set up a cron job or scheduled task to run this function daily
-- SELECT send_expiry_email_notifications();
