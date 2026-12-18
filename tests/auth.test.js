const request = require("supertest");
const jwt = require("jsonwebtoken");
const app = require("../index");
const pool = require("../db");

describe("API Basic Tests", () => {

    // Test 1: Home route
    test("GET / should return API running message", async () => {

        const response = await request(app).get("/");

        expect(response.statusCode).toBe(200);

        expect(response.text).toBe(
            "Inventory & Order Management API is running!"
        );

    });


    // Test: Successful user registration
 test("Registration should create a new user successfully", async () => {

     const response = await request(app)
         .post("/api/auth/register")
         .send({
             name: "Test Registration User",
             email: `registertest${Date.now()}@example.com`,
             password: "TestPassword123"
         });

     expect(response.statusCode).toBe(201);
     expect(response.body.message).toBe(
         "User registered successfully!"
     );
     expect(response.body.user).toHaveProperty("id");
     expect(response.body.user.role).toBe("Staff");

 });

 // Test: Successful user login
 test("Login should succeed with correct credentials", async () => {

     const email = `logintest${Date.now()}@example.com`;
     const password = "TestPassword123";

     // Register a new user first
     await request(app)
         .post("/api/auth/register")
         .send({
             name: "Login Test User",
             email,
             password
         });

     // Login with correct credentials
     const response = await request(app)
         .post("/api/auth/login")
         .send({
             email,
             password
         });

     expect(response.statusCode).toBe(200);
     expect(response.body.message).toBe("Login successful!");
     expect(response.body.token).toBeDefined();

 });


    // Test 2: Login with incorrect password
    test("Login should fail with incorrect password", async () => {

        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "WrongPassword123"
            });

        expect(response.statusCode).toBe(401);

    });

    // Test 3: Invalid JWT token
test("Protected route should reject an invalid token", async () => {

    const response = await request(app)
        .get("/api/auth/me")
        .set("Authorization", "Bearer invalid_token_123");

    expect(response.statusCode).toBe(401);

});

// Test 4: Invalid token on Admin-only API
test("Admin-only route should reject an invalid token", async () => {

    const response = await request(app)
        .get("/api/users")
        .set("Authorization", "Bearer invalid_token_123");

    expect(response.statusCode).toBe(401);

});

// Test 5: Staff cannot access Admin-only route
test("Staff should not access Admin-only users route", async () => {

    const staffToken = jwt.sign(
        { id: 1, role: "Staff" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${staffToken}`);

    expect(response.statusCode).toBe(403);

});

// Test 6: Duplicate SKU should be rejected
test("Should reject a product with duplicate SKU", async () => {

    const adminToken = jwt.sign(
        { id: 6, role: "Admin" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
            sku: "TEST003",
            name: "Duplicate Test Product",
            price: 500,
            stock_quantity: 10,
            category_id: 1
        });

    expect(response.statusCode).toBe(409);

});

// Test 7: Invalid product data should be rejected
test("Should reject product with missing name", async () => {

    const adminToken = jwt.sign(
        { id: 1, role: "Admin" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send({
            sku: "INVALID001",
            price: 500,
            stock_quantity: 10,
            category_id: 1
        });

    expect(response.statusCode).toBe(400);

});


// Test 8: Order should succeed and reduce stock
 test("Should create order and reduce stock when sufficient stock is available", async () => {

     const staffToken = jwt.sign(
         { id: 6, role: "Staff" },
         process.env.JWT_SECRET,
         { expiresIn: "1h" }
     );

     // Check stock before order
     const beforeResult = await pool.query(
         "SELECT stock_quantity FROM products WHERE id = $1",
         [2]
     );

     const stockBefore = beforeResult.rows[0].stock_quantity;

     // Create order for 2 units
     const response = await request(app)
         .post("/api/orders")
         .set("Authorization", `Bearer ${staffToken}`)
         .send({
             products_id: 2,
             quantity: 2
         });

     // Check stock after order
     const afterResult = await pool.query(
         "SELECT stock_quantity FROM products WHERE id = $1",
         [2]
     );

     const stockAfter = afterResult.rows[0].stock_quantity;

     expect(response.statusCode).toBe(201);
     expect(stockAfter).toBe(stockBefore - 2);

 });

 
// Test 9: Order should fail when stock is insufficient
test("Should reject order when stock is insufficient", async () => {

    const staffToken = jwt.sign(
        { id: 6, role: "Staff" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${staffToken}`)
        .send({
            products_id: 2,
            quantity: 100
        });

    expect(response.statusCode).toBe(400);
    
    expect(response.body.message).toBe("Insufficient stock!");

});


// Test 10: Stock should not change after failed order
test("Stock should remain unchanged when order fails", async () => {
    const staffToken = jwt.sign(
        { id: 6, role: "Staff" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    // Get stock before the failed order
    const beforeResult = await pool.query(
        "SELECT stock_quantity FROM products WHERE id = $1",
        [2]
    );

    const stockBefore = beforeResult.rows[0].stock_quantity;

    // Try to order more than available stock
    const response = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${staffToken}`)
        .send({
            products_id: 2,
            quantity: 100
        });

    // Get stock after the failed order
    const afterResult = await pool.query(
        "SELECT stock_quantity FROM products WHERE id = $1",
        [2]
    );

    const stockAfter = afterResult.rows[0].stock_quantity;

    expect(response.statusCode).toBe(400);
    expect(stockAfter).toBe(stockBefore);
});

// Test 11: Order cancellation should restore stock exactly once
test("Cancelling an order should restore stock exactly once", async () => {
    const staffToken = jwt.sign(
        { id: 6, role: "Staff" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    // Check stock before creating order
    const beforeResult = await pool.query(
        "SELECT stock_quantity FROM products WHERE id = $1",
        [2]
    );

    const stockBefore = beforeResult.rows[0].stock_quantity;

    // Create a new order
    const orderResponse = await request(app)
        .post("/api/orders")
        .set("Authorization", `Bearer ${staffToken}`)
        .send({
            products_id: 2,
            quantity: 1
        });

    expect(orderResponse.statusCode).toBe(201);

    const orderId = orderResponse.body.order.order_id;

    // Cancel the order
    const cancelResponse = await request(app)
        .delete(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${staffToken}`);

    expect(cancelResponse.statusCode).toBe(200);

    // Check stock after cancellation
    const afterCancelResult = await pool.query(
        "SELECT stock_quantity FROM products WHERE id = $1",
        [2]
    );

    const stockAfterCancel = afterCancelResult.rows[0].stock_quantity;

    expect(stockAfterCancel).toBe(stockBefore);

    // Try cancelling the same order again
    await request(app)
        .delete(`/api/orders/${orderId}`)
        .set("Authorization", `Bearer ${staffToken}`);

    // Check stock again
    const finalResult = await pool.query(
        "SELECT stock_quantity FROM products WHERE id = $1",
        [2]
    );

    const finalStock = finalResult.rows[0].stock_quantity;

    expect(finalStock).toBe(stockBefore);
});

// Test 12: Order pagination and status filtering
test("Should support order pagination and status filtering", async () => {
    const staffToken = jwt.sign(
        { id: 6, role: "Staff" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    // Test pagination
    const paginationResponse = await request(app)
        .get("/api/orders?page=1&limit=2")
        .set("Authorization", `Bearer ${staffToken}`);

    expect(paginationResponse.statusCode).toBe(200);
    expect(paginationResponse.body.currentPage).toBe(1);
    expect(paginationResponse.body.limit).toBe(2);

    // Test status filtering
    const filterResponse = await request(app)
        .get("/api/orders?status=Cancelled")
        .set("Authorization", `Bearer ${staffToken}`);

    expect(filterResponse.statusCode).toBe(200);
});

// Test 13: Manager cannot access Admin-only users route
test("Manager should not access Admin-only users route", async () => {
    const managerToken = jwt.sign(
        { id: 2, role: "Manager" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .get("/api/users")
        .set("Authorization", `Bearer ${managerToken}`);

    expect(response.statusCode).toBe(403);
});

// Test 14: Manager can create a product
test("Manager should be able to create a product", async () => {
    const managerToken = jwt.sign(
        { id: 2, role: "Manager" },
        process.env.JWT_SECRET,
        { expiresIn: "1h" }
    );

    const response = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${managerToken}`)
        .send({
            sku: `MGRTEST-${Date.now()}`,
            name: "Manager Test Product",
            price: 500,
            stock_quantity: 10,
            category_id: 1
        });

    expect(response.statusCode).toBe(201);
});

    // Close database connections after all tests
    afterAll(async () => {
        await pool.end();
    });

});