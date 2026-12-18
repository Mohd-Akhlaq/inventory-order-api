const express = require("express");
const router = express.Router();

const pool = require("../db");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

/**
 * @swagger
 * /api/suppliers:
 *   get:
 *     summary: Get all active suppliers
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Suppliers fetched successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// GET All Suppliers
router.get("/", verifyToken, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM suppliers WHERE is_active = TRUE ORDER BY id"
        );

        res.status(200).json({
            message: "Suppliers fetched successfully!",
            suppliers: result.rows
        });

    } catch (error) {
        console.error("Get Suppliers Error:", error.message);

        res.status(500).json({
            message: "Error fetching suppliers"
        });
    }
});


/**
 * @swagger
 * /api/suppliers:
 *   post:
 *     summary: Create a new supplier
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: ABC Suppliers
 *               email:
 *                 type: string
 *                 example: abc@example.com
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *     responses:
 *       201:
 *         description: Supplier created successfully
 *       400:
 *         description: Supplier name is required
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// POST - Create Supplier
router.post("/", verifyToken, authorizeRoles("Admin", "Manager"), async (req, res) => {
    try {
        const { name, email, phone } = req.body;

        if (!name || !name.trim()) {
            return res.status(400).json({
                message: "Supplier name is required!"
            });
        }

        const result = await pool.query(
            `INSERT INTO suppliers (name, email, phone)
             VALUES ($1, $2, $3)
             RETURNING *`,
            [name.trim(), email || null, phone || null]
        );

        res.status(201).json({
            message: "Supplier created successfully!",
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error("Create Supplier Error:", error.message);

        res.status(500).json({
            message: "Error creating supplier"
        });
    }
});


/**
 * @swagger
 * /api/suppliers/{id}:
 *   get:
 *     summary: Get supplier by ID
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Supplier ID
 *     responses:
 *       200:
 *         description: Supplier fetched successfully
 *       404:
 *         description: Supplier not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

// GET Supplier by ID
router.get("/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "SELECT * FROM suppliers WHERE id = $1 AND is_active = TRUE",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Supplier not found!"
            });
        }

        res.status(200).json({
            message: "Supplier fetched successfully!",
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error("Get Supplier By ID Error:", error.message);

        res.status(500).json({
            message: "Error fetching supplier"
        });
    }
});

/**
 * @swagger
 * /api/suppliers/{id}:
 *   patch:
 *     summary: Update supplier by ID
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Supplier ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Updated Supplier
 *               email:
 *                 type: string
 *                 example: updated@example.com
 *               phone:
 *                 type: string
 *                 example: "9876543210"
 *     responses:
 *       200:
 *         description: Supplier updated successfully
 *       400:
 *         description: Supplier name cannot be empty
 *       404:
 *         description: Supplier not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

// PATCH - Update Supplier
router.patch("/:id", verifyToken, authorizeRoles("Admin", "Manager"), async (req, res) => {
    try {
        const { id } = req.params;
        const { name, email, phone } = req.body;
        if (name !== undefined && !name.trim()) {
    return res.status(400).json({
        message: "Supplier name cannot be empty!"
    });
}

        const result = await pool.query(
            `UPDATE suppliers
             SET name = COALESCE($1, name),
                 email = COALESCE($2, email),
                 phone = COALESCE($3, phone)
             WHERE id = $4
             RETURNING *`,
            [name === undefined ? null : name.trim(), email, phone, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Supplier not found!"
            });
        }

        res.status(200).json({
            message: "Supplier updated successfully!",
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error("Update Supplier Error:", error.message);

        res.status(500).json({
            message: "Error updating supplier"
        });
    }
});


/**
 * @swagger
 * /api/suppliers/{id}:
 *   delete:
 *     summary: Deactivate supplier by ID
 *     tags: [Suppliers]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Supplier ID
 *     responses:
 *       200:
 *         description: Supplier deactivated successfully
 *       404:
 *         description: Supplier not found or already deactivated
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// DELETE - Deactivate Supplier
router.delete("/:id", verifyToken, authorizeRoles("Admin", "Manager"), async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            `UPDATE suppliers
             SET is_active = FALSE
             WHERE id = $1 AND is_active = TRUE
             RETURNING *`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Supplier not found or already deactivated!"
            });
        }

        res.status(200).json({
            message: "Supplier deactivated successfully!",
            supplier: result.rows[0]
        });

    } catch (error) {
        console.error("Deactivate Supplier Error:", error.message);

        res.status(500).json({
            message: "Error deactivating supplier"
        });
    }
});

module.exports = router;