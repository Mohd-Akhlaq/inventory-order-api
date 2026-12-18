-- Inventory & Order Management Sample Data

-- 1. Sample Categories
INSERT INTO categories (name)
VALUES
    ('Electronics'),
    ('Accessories'),
    ('Stationery')
ON CONFLICT (name) DO NOTHING;


-- 2. Sample Products
INSERT INTO products
    (sku, name, price, stock_quantity, category_id)
SELECT
    sample.sku,
    sample.name,
    sample.price,
    sample.stock_quantity,
    categories.id
FROM (
    VALUES
        ('DEMO-ELEC-001', 'Wireless Mouse', 599.00, 50, 'Electronics'),
        ('DEMO-ELEC-002', 'USB Keyboard', 899.00, 30, 'Electronics'),
        ('DEMO-ACC-001', 'USB Cable', 199.00, 100, 'Accessories'),
        ('DEMO-STAT-001', 'Notebook', 99.00, 200, 'Stationery')
) AS sample(sku, name, price, stock_quantity, category_name)
JOIN categories
    ON categories.name = sample.category_name
WHERE NOT EXISTS (
    SELECT 1
    FROM products
    WHERE products.sku = sample.sku
);


-- 3. Sample Suppliers
INSERT INTO suppliers (name, email, phone)
SELECT sample.name, sample.email, sample.phone
FROM (
    VALUES
        ('Demo Electronics Supplier', 'electronics@example.com', '9000000001'),
        ('Demo Stationery Supplier', 'stationery@example.com', '9000000002')
) AS sample(name, email, phone)
WHERE NOT EXISTS (
    SELECT 1
    FROM suppliers
    WHERE suppliers.name = sample.name
);