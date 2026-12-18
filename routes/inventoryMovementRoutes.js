const express = require("express");
const router = express.Router();

const pool = require("../db");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");


/**
 * @swagger
 * /api/inventory-movements:
 *   get:
 *     summary: Get inventory movement history
 *     tags: [Inventory Movements]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Inventory movements fetched successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// GET All Inventory Movement History
router.get("/", verifyToken, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT
    im.id,
    im.product_id,
    p.name AS product_name,
    im.user_id,
    u.name AS performed_by,
    im.quantity_change,
    im.reason,
    im.created_at
 FROM inventory_movements im
 JOIN products p ON im.product_id = p.id
 JOIN users u ON im.user_id = u.id
 ORDER BY im.created_at DESC`
        );

        res.status(200).json({
            message: "Inventory movements fetched successfully!",
            movements: result.rows
        });

    } catch (error) {
        console.error("Get Inventory Movements Error:", error.message);
        res.status(500).json({
            message: "Error fetching inventory movements"
        });
    }
});


/**
 * @swagger
 * /api/inventory-movements:
 *   post:
 *     summary: Create a new inventory movement
 *     tags: [Inventory Movements]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - product_id
 *               - quantity_change
 *               - reason
 *             properties:
 *               product_id:
 *                 type: integer
 *                 example: 1
 *               quantity_change:
 *                 type: integer
 *                 example: 10
 *               reason:
 *                 type: string
 *                 example: Stock received from supplier
 *     responses:
 *       201:
 *         description: Inventory movement created successfully
 *       400:
 *         description: Invalid input or insufficient stock
 *       404:
 *         description: Product not found or inactive
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// POST - Create Inventory Movement
router.post("/", verifyToken, authorizeRoles("Admin", "Manager"), async (req, res) => {
    const client = await pool.connect();

    try {
        const { product_id, quantity_change, reason } = req.body;

        // Validate input
        if (!Number.isInteger(product_id) ||
            !Number.isInteger(quantity_change) ||
            quantity_change === 0 ||
            !reason || !reason.trim()) {
            return res.status(400).json({
                message: "Valid product_id, non-zero quantity_change and reason are required!"
            });
        }

        await client.query("BEGIN");

        // Check product and lock its row
        const productResult = await client.query(
            "SELECT * FROM products WHERE id = $1 AND is_active = TRUE FOR UPDATE",
            [product_id]
        );

        if (productResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return res.status(404).json({
                message: "Product not found or inactive!"
            });
        }

        const product = productResult.rows[0];
        const newStock = product.stock_quantity + quantity_change;

        // Prevent negative stock
        if (newStock < 0) {
            await client.query("ROLLBACK");
            return res.status(400).json({
                message: "Insufficient stock!"
            });
        }

        // Update product stock
        await client.query(
            "UPDATE products SET stock_quantity = $1 WHERE id = $2",
            [newStock, product_id]
        );

        // Save movement history
        const movementResult = await client.query(
            `INSERT INTO inventory_movements
             (product_id, user_id, quantity_change, reason, created_at)
             VALUES ($1, $2, $3, $4, NOW())
             RETURNING *`,
            [product_id, req.user.id, quantity_change, reason.trim()]
        );

        await client.query("COMMIT");

        res.status(201).json({
            message: "Inventory movement created successfully!",
            movement: movementResult.rows[0],
            new_stock: newStock
        });

    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Inventory Movement Error:", error.message);
        res.status(500).json({
            message: "Error creating inventory movement"
        });
    } finally {
        client.release();
    }
});

/**
 * @swagger
 * /api/inventory-movements/low-stock:
 *   get:
 *     summary: Get low stock products report
 *     tags: [Inventory Movements]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: threshold
 *         required: false
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Stock quantity threshold
 *     responses:
 *       200:
 *         description: Low stock products fetched successfully
 *       400:
 *         description: Invalid stock threshold
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// Get - Low Report
router.get("/low-stock", verifyToken, async (req, res) => {
    try {
        const threshold = Number(req.query.threshold) || 10;

        if (!Number.isInteger(threshold) || threshold < 0) {
            return res.status(400).json({
                message: "Invalid stock threshold!"
            });
        }

        const result = await pool.query(
            `SELECT id, sku, name, stock_quantity, category_id
             FROM products
             WHERE is_active = TRUE
             AND stock_quantity <= $1
             ORDER BY stock_quantity ASC`,
            [threshold]
        );

        res.status(200).json({
            message: "Low stock products fetched successfully!",
            threshold: threshold,
            totalProducts: result.rows.length,
            products: result.rows
        });

    } catch (error) {
        console.error("Low Stock Report Error:", error.message);
        res.status(500).json({
            message: "Error fetching low stock products"
        });
    }
});

module.exports = router;