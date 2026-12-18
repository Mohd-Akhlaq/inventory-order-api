const express = require("express");
const router = express.Router();

const pool = require("../db");
const verifyToken = require("../middleware/authMiddleware");

console.log("ORDER ROUTES FILE LOADED");


/**
 * @swagger
 * /api/orders:
 *   get:
 *     summary: Get all orders with pagination and status filter
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *           maximum: 100
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Pending, Confirmed, Cancelled, Completed]
 *     responses:
 *       200:
 *         description: Orders fetched successfully
 *       400:
 *         description: Invalid page, limit or status
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// ======================================
// 1. GET ALL ORDERS API
// ======================================

router.get("/", verifyToken, async (req, res) => {

    try {
        const page = req.query.page === undefined ? 1 : Number(req.query.page);
        const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);
        const status = req.query.status || null;

        // Validate pagination
        if (
            !Number.isInteger(page) ||
            !Number.isInteger(limit) ||
            page < 1 ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                message: "Invalid page or limit value!"
            });
        }

        // Validate status
        const allowedStatuses = [
            "Pending",
            "Confirmed",
            "Cancelled",
            "Completed"
        ];

        if (status && !allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid order status!"
            });
        }

        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT * FROM orders
             WHERE ($1::text IS NULL OR status = $1)
             ORDER BY id DESC
             LIMIT $2 OFFSET $3`,
            [status, limit, offset]
        );

        res.status(200).json({
            message: "Orders fetched successfully!",
            currentPage: page,
            limit: limit,
            status: status,
            orders: result.rows
        });

    } catch (error) {
        console.error("Get Orders Error:", error.message);

        res.status(500).json({
            message: "Error fetching orders"
        });
    }

});

/**
 * @swagger
 * /api/orders/test-pagination:
 *   get:
 *     summary: Test order pagination route
 *     tags: [Orders]
 *     responses:
 *       200:
 *         description: Order routes working successfully
 */

// ======================================
// TEST PAGINATION ROUTE
// ======================================

router.get("/test-pagination", (req, res) => {
    res.json({
        message: "UPDATED ORDER ROUTES WORKING"
    });
});


/**
 * @swagger
 * /api/orders/{id}:
 *   get:
 *     summary: Get order details by ID
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Order details fetched successfully
 *       404:
 *         description: Order not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// ======================================
// 2. GET ORDER BY ID API (3 TABLE JOIN)
// ======================================

router.get("/:id", verifyToken, async (req, res) => {

    try {
        const { id } = req.params;

        const result = await pool.query(
            `SELECT
                o.id AS order_id,
                o.created_by,
                o.status,
                o.total_amount,
                o.created_at,
                oi.products_id,
                p.name AS product_name,
                oi.quantity,
                oi.unit_price,
                oi.line_total
             FROM orders o
             JOIN orders_items oi
                ON o.id = oi.order_id
             JOIN products p
                ON oi.products_id = p.id
             WHERE o.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found!"
            });
        }

        res.status(200).json({
            message: "Order details fetched successfully!",
            order: result.rows
        });

    } catch (error) {
        console.error("Get Order Details Error:", error.message);

        res.status(500).json({
            message: "Error fetching order details"
        });
    }

});


/**
 * @swagger
 * /api/orders/{id}/status:
 *   patch:
 *     summary: Update order status
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, Confirmed]
 *                 example: Confirmed
 *     responses:
 *       200:
 *         description: Order status updated successfully
 *       400:
 *         description: Invalid order status
 *       404:
 *         description: Order not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// ======================================
// 3. PATCH ORDER STATUS API
// ======================================

router.patch("/:id/status", verifyToken, async (req, res) => {

    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!["Pending", "Confirmed"].includes(status)) {
            return res.status(400).json({
                message: "Invalid order status!"
            });
        }

        const result = await pool.query(
            `UPDATE orders
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found!"
            });
        }

        res.status(200).json({
            message: "Order status updated successfully!",
            order: result.rows[0]
        });

    } catch (error) {
        console.error("PATCH Order Error:", error.message);

        res.status(500).json({
            message: "Error updating order status"
        });
    }

});


/**
 * @swagger
 * /api/orders/{id}:
 *   put:
 *     summary: Update order status
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [Pending, Confirmed]
 *                 example: Confirmed
 *     responses:
 *       200:
 *         description: Order updated successfully
 *       400:
 *         description: Valid order status is required
 *       404:
 *         description: Order not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// ======================================
// 4. PUT ORDER API
// Simplified learning example
// ======================================

router.put("/:id", verifyToken, async (req, res) => {

    try {
        const { id } = req.params;
        const { status } = req.body;

        if (
            typeof status !== "string" ||
            !["Pending", "Confirmed"].includes(status)
        ) {
            return res.status(400).json({
                message: "Valid order status is required!"
            });
        }

        const result = await pool.query(
            `UPDATE orders
             SET status = $1
             WHERE id = $2
             RETURNING *`,
            [status, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Order not found!"
            });
        }

        res.status(200).json({
            message: "Order updated successfully!",
            order: result.rows[0]
        });

    } catch (error) {
        console.error("PUT Order Error:", error.message);

        res.status(500).json({
            message: "Error updating order!"
        });
    }

});


/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new order
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - products_id
 *               - quantity
 *             properties:
 *               products_id:
 *                 type: integer
 *                 example: 1
 *               quantity:
 *                 type: integer
 *                 example: 2
 *     responses:
 *       201:
 *         description: Order created successfully
 *       400:
 *         description: Invalid input or insufficient stock
 *       404:
 *         description: Product not found or inactive
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// ======================================
// 5. CREATE ORDER API (TRANSACTION)
// ======================================

router.post("/", verifyToken, async (req, res) => {

    const { products_id, quantity } = req.body;

    if (
        !Number.isInteger(Number(products_id)) ||
        Number(products_id) <= 0 ||
        !Number.isInteger(quantity) ||
        quantity <= 0
    ) {
        return res.status(400).json({
            message: "Valid Product ID and positive quantity are required!"
        });
    }

    let client;

    try {
        client = await pool.connect();

        await client.query("BEGIN");

        const productResult = await client.query(
            `SELECT id, name, price, stock_quantity
             FROM products
             WHERE id = $1 AND is_active = TRUE
             FOR UPDATE`,
            [Number(products_id)]
        );

        if (productResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Product not found or inactive!"
            });
        }

        const product = productResult.rows[0];

        if (product.stock_quantity < quantity) {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Insufficient stock!"
            });
        }

        const totalAmount = Number(product.price) * quantity;

        const orderResult = await client.query(
            `INSERT INTO orders
             (created_by, status, total_amount)
             VALUES ($1, $2, $3)
             RETURNING id`,
            [req.user.id, "Pending", totalAmount]
        );

        const orderId = orderResult.rows[0].id;

        await client.query(
            `INSERT INTO orders_items
             (order_id, products_id, quantity, unit_price, line_total)
             VALUES ($1, $2, $3, $4, $5)`,
            [
                orderId,
                product.id,
                quantity,
                product.price,
                totalAmount
            ]
        );

        await client.query(
            `UPDATE products
             SET stock_quantity = stock_quantity - $1
             WHERE id = $2`,
            [quantity, product.id]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Order created successfully!",
            order: {
                order_id: orderId,
                products_id: product.id,
                product_name: product.name,
                quantity: quantity,
                unit_price: product.price,
                total_amount: totalAmount
            }
        });

    } catch (error) {

        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Create Order Error:", error.message);

        res.status(500).json({
            message: "Error creating order!"
        });

    } finally {

        if (client) {
            client.release();
        }

    }

});

/**
 * @swagger
 * /api/orders/{id}:
 *   delete:
 *     summary: Cancel order and restore product stock
 *     tags: [Orders]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Order cancelled and stock restored successfully
 *       400:
 *         description: Order is already cancelled
 *       404:
 *         description: Order not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

// ======================================
// 6. DELETE ORDER API - CANCEL ORDER
// Restore Stock + Record Inventory Movement
// ======================================

router.delete("/:id", verifyToken, async (req, res) => {

    let client;

    try {
        client = await pool.connect();

        const { id } = req.params;

        await client.query("BEGIN");

        // 1. Find and lock the order
        const orderResult = await client.query(
            `SELECT * FROM orders
             WHERE id = $1
             FOR UPDATE`,
            [id]
        );

        if (orderResult.rows.length === 0) {
            await client.query("ROLLBACK");

            return res.status(404).json({
                message: "Order not found!"
            });
        }

        const order = orderResult.rows[0];

        // 2. Check whether already cancelled
        if (order.status === "Cancelled") {
            await client.query("ROLLBACK");

            return res.status(400).json({
                message: "Order is already cancelled!"
            });
        }

        // 3. Get order items
        const itemsResult = await client.query(
            `SELECT products_id, quantity
             FROM orders_items
             WHERE order_id = $1`,
            [id]
        );

        // 4. Restore stock and record movement
        for (const item of itemsResult.rows) {

            // Restore product stock
            await client.query(
                `UPDATE products
                 SET stock_quantity = stock_quantity + $1
                 WHERE id = $2`,
                [item.quantity, item.products_id]
            );

            // Record inventory movement
            await client.query(
                `INSERT INTO inventory_movements
                 (product_id, user_id, quantity_change, reason)
                 VALUES ($1, $2, $3, $4)`,
                [
                    item.products_id,
                    req.user.id,
                    item.quantity,
                    "Order cancellation - stock restored"
                ]
            );

        }

        // 5. Update order status
        const updateResult = await client.query(
            `UPDATE orders
             SET status = 'Cancelled'
             WHERE id = $1
             RETURNING *`,
            [id]
        );

        // 6. Commit transaction
        await client.query("COMMIT");

        res.status(200).json({
            message: "Order cancelled and stock restored successfully!",
            order: updateResult.rows[0]
        });

    } catch (error) {

        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error("Cancel Order Error:", error.message);

        res.status(500).json({
            message: "Error cancelling order"
        });

    } finally {

        if (client) {
            client.release();
        }

    }

});

// ======================================
// EXPORT ROUTER
// ======================================

module.exports = router;