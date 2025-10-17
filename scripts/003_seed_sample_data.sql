-- Insert sample suppliers
INSERT INTO suppliers (name, contact_person, email, phone, address) VALUES
('Fresh Foods Wholesale', 'John Smith', 'orders@freshfoods.com', '+1-555-0101', '123 Wholesale Ave, City, State 12345'),
('Dairy Direct', 'Sarah Johnson', 'supply@dairydirect.com', '+1-555-0102', '456 Milk Lane, City, State 12346'),
('Beverage Distributors Inc', 'Mike Wilson', 'orders@beveragedist.com', '+1-555-0103', '789 Drink Street, City, State 12347'),
('Household Essentials Co', 'Lisa Brown', 'sales@householdess.com', '+1-555-0104', '321 Clean Blvd, City, State 12348'),
('Snack Attack Suppliers', 'David Lee', 'orders@snackattack.com', '+1-555-0105', '654 Munch Road, City, State 12349');

-- Insert sample products
INSERT INTO products (name, description, category, barcode, price, cost_price, stock_quantity, min_stock_level, reorder_level, expiry_date, location, supplier_id) VALUES
-- Groceries
('Organic Bananas', 'Fresh organic bananas per lb', 'Groceries', '1234567890123', 2.99, 1.50, 150, 100, 25, '2024-12-30', 'Aisle 1-A', (SELECT id FROM suppliers WHERE name = 'Fresh Foods Wholesale')),
('Whole Wheat Bread', 'Freshly baked whole wheat bread', 'Groceries', '1234567890124', 3.49, 2.00, 80, 100, 25, '2024-12-25', 'Aisle 2-B', (SELECT id FROM suppliers WHERE name = 'Fresh Foods Wholesale')),
('Brown Rice 2lb', 'Premium brown rice 2lb bag', 'Groceries', '1234567890125', 4.99, 3.00, 200, 100, 25, '2025-06-15', 'Aisle 3-C', (SELECT id FROM suppliers WHERE name = 'Fresh Foods Wholesale')),

-- Dairy
('Organic Milk 1 Gallon', 'Fresh organic whole milk', 'Dairy', '1234567890126', 5.99, 3.50, 45, 100, 25, '2024-12-28', 'Dairy Section-A', (SELECT id FROM suppliers WHERE name = 'Dairy Direct')),
('Greek Yogurt', 'Plain Greek yogurt 32oz', 'Dairy', '1234567890127', 6.49, 4.00, 30, 100, 25, '2024-12-26', 'Dairy Section-B', (SELECT id FROM suppliers WHERE name = 'Dairy Direct')),
('Cheddar Cheese', 'Sharp cheddar cheese block', 'Dairy', '1234567890128', 7.99, 5.00, 60, 100, 25, '2025-01-15', 'Dairy Section-C', (SELECT id FROM suppliers WHERE name = 'Dairy Direct')),

-- Beverages
('Orange Juice', 'Fresh squeezed orange juice 64oz', 'Beverages', '1234567890129', 4.99, 3.00, 75, 100, 25, '2024-12-27', 'Beverage Aisle-A', (SELECT id FROM suppliers WHERE name = 'Beverage Distributors Inc')),
('Sparkling Water 12pk', 'Natural sparkling water 12 pack', 'Beverages', '1234567890130', 8.99, 5.50, 120, 100, 25, '2025-03-01', 'Beverage Aisle-B', (SELECT id FROM suppliers WHERE name = 'Beverage Distributors Inc')),
('Green Tea', 'Organic green tea bags 20ct', 'Beverages', '1234567890131', 3.99, 2.50, 90, 100, 25, '2025-12-01', 'Beverage Aisle-C', (SELECT id FROM suppliers WHERE name = 'Beverage Distributors Inc')),

-- Personal Care
('Shampoo', 'Moisturizing shampoo 16oz', 'Personal Care', '1234567890132', 12.99, 8.00, 40, 100, 25, NULL, 'Personal Care-A', (SELECT id FROM suppliers WHERE name = 'Household Essentials Co')),
('Toothpaste', 'Fluoride toothpaste 6oz', 'Personal Care', '1234567890133', 4.99, 3.00, 85, 100, 25, NULL, 'Personal Care-B', (SELECT id FROM suppliers WHERE name = 'Household Essentials Co')),
('Body Soap', 'Natural body soap bar', 'Personal Care', '1234567890134', 3.49, 2.00, 110, 100, 25, NULL, 'Personal Care-C', (SELECT id FROM suppliers WHERE name = 'Household Essentials Co')),

-- Household Items
('Paper Towels', 'Absorbent paper towels 8 rolls', 'Household', '1234567890135', 15.99, 10.00, 65, 100, 25, NULL, 'Household-A', (SELECT id FROM suppliers WHERE name = 'Household Essentials Co')),
('Dish Soap', 'Concentrated dish soap 24oz', 'Household', '1234567890136', 3.99, 2.50, 95, 100, 25, NULL, 'Household-B', (SELECT id FROM suppliers WHERE name = 'Household Essentials Co')),
('Laundry Detergent', 'High efficiency laundry detergent 64oz', 'Household', '1234567890137', 18.99, 12.00, 35, 100, 25, NULL, 'Household-C', (SELECT id FROM suppliers WHERE name = 'Household Essentials Co')),

-- Snacks (some with low stock to test alerts)
('Potato Chips', 'Crispy potato chips family size', 'Snacks', '1234567890138', 4.49, 2.75, 15, 100, 25, '2025-02-15', 'Snack Aisle-A', (SELECT id FROM suppliers WHERE name = 'Snack Attack Suppliers')),
('Chocolate Bars', 'Premium dark chocolate bars', 'Snacks', '1234567890139', 2.99, 1.80, 8, 100, 25, '2025-04-01', 'Snack Aisle-B', (SELECT id FROM suppliers WHERE name = 'Snack Attack Suppliers')),
('Mixed Nuts', 'Roasted mixed nuts 16oz', 'Snacks', '1234567890140', 9.99, 6.50, 22, 100, 25, '2025-01-30', 'Snack Aisle-C', (SELECT id FROM suppliers WHERE name = 'Snack Attack Suppliers'));

-- Insert some sample sales to test the system
INSERT INTO sales (total_amount, payment_method, cashier_id) VALUES
(23.47, 'card', NULL),
(45.98, 'cash', NULL),
(12.99, 'digital', NULL);

-- Insert sale items for the sales
INSERT INTO sale_items (sale_id, product_id, quantity, unit_price, total_price) VALUES
-- Sale 1
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1 OFFSET 2), (SELECT id FROM products WHERE barcode = '1234567890123'), 2, 2.99, 5.98),
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1 OFFSET 2), (SELECT id FROM products WHERE barcode = '1234567890124'), 1, 3.49, 3.49),
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1 OFFSET 2), (SELECT id FROM products WHERE barcode = '1234567890125'), 3, 4.99, 14.97),

-- Sale 2  
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1 OFFSET 1), (SELECT id FROM products WHERE barcode = '1234567890126'), 2, 5.99, 11.98),
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1 OFFSET 1), (SELECT id FROM products WHERE barcode = '1234567890127'), 1, 6.49, 6.49),
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1 OFFSET 1), (SELECT id FROM products WHERE barcode = '1234567890128'), 1, 7.99, 7.99),
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1 OFFSET 1), (SELECT id FROM products WHERE barcode = '1234567890129'), 4, 4.99, 19.96),

-- Sale 3
((SELECT id FROM sales ORDER BY created_at DESC LIMIT 1), (SELECT id FROM products WHERE barcode = '1234567890132'), 1, 12.99, 12.99);
