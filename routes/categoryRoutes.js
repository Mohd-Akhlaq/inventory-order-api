const express = require("express");

const router = express.Router();
console.log("CATEGORY ROUTES FILE LOADED");

const pool = require("../db");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

/**
 * @swagger
 * /api/categories:
 *   get:
 *     summary: Get all categories
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Categories fetched successfully
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

// Get All Categories API
router.get("/", verifyToken, async (req, res) => {
    try {
        const result = await pool.query(
            "SELECT * FROM categories ORDER BY id"
        );

        res.status(200).json({
            message: "Categories fetched successfully!",
            categories: result.rows
        });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching categories",
            error: error.message
        });
    }
});


/**
 * @swagger
 * /api/categories/{id}:
 *   get:
 *     summary: Get category by ID
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category fetched successfully
 *       404:
 *         description: Category not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

// Get Category By ID API
router.get("/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await pool.query(
            "SELECT * FROM categories WHERE id = $1",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Category not found!"
            });
        }

        res.status(200).json({
            message: "Category fetched successfully!",
            category: result.rows[0]
        });

    } catch (error) {
        res.status(500).json({
            message: "Error fetching category",
            error: error.message
        });
    }
});

/**
 * @swagger
 * /api/categories:
 *   post:
 *     summary: Create a new category
 *     tags: [Categories]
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
 *                 example: Electronics
 *     responses:
 *       201:
 *         description: Category created successfully
 *       400:
 *         description: Category name is required
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */

// Create Category API
router.post(
    "/",
    verifyToken,
    authorizeRoles("Admin", "Manager"),
    async (req, res) => {
        try {
            const { name } = req.body;

            if (!name || !name.trim()) {
                return res.status(400).json({
                    message: "Category name is required!"
                });
            }

            const result = await pool.query(
                `INSERT INTO categories (name)
                 VALUES ($1)
                 RETURNING *`,
                [name.trim()]
            );

            res.status(201).json({
                message: "Category created successfully!",
                category: result.rows[0]
            });

        } catch (error) {
            res.status(500).json({
                message: "Error creating category",
                error: error.message
            });
        }
    }
);


/**
 * @swagger
 * /api/categories/{id}:
 *   patch:
 *     summary: Update category by ID
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Category ID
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
 *                 example: Electronics
 *     responses:
 *       200:
 *         description: Category updated successfully
 *       400:
 *         description: Category name is required
 *       404:
 *         description: Category not found
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// Update Category API
router.patch(
    "/:id",
    verifyToken,
    authorizeRoles("Admin", "Manager"),
    async (req, res) => {
        try {
            const { id } = req.params;
            const { name } = req.body;

            if (!name || !name.trim()) {
                return res.status(400).json({
                    message: "Category name is required!"
                });
            }

            const result = await pool.query(
                `UPDATE categories
                 SET name = $1
                 WHERE id = $2
                 RETURNING *`,
                [name.trim(), id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Category not found!"
                });
            }

            res.status(200).json({
                message: "Category updated successfully!",
                category: result.rows[0]
            });

        } catch (error) {
            res.status(500).json({
                message: "Error updating category",
                error: error.message
            });
        }
    }
);


/**
 * @swagger
 * /api/categories/{id}:
 *   delete:
 *     summary: Deactivate category by ID
 *     tags: [Categories]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category deactivated successfully
 *       404:
 *         description: Category not found or already deactivated
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */


// Deactivate Category API
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("Admin", "Manager"),
    async (req, res) => {
        try {
            const { id } = req.params;

            const result = await pool.query(
                `UPDATE categories
                 SET is_active = FALSE
                 WHERE id = $1 AND is_active = TRUE
                 RETURNING *`,
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Category not found or already deactivated!"
                });
            }

            res.status(200).json({
                message: "Category deactivated successfully!",
                category: result.rows[0]
            });

        } catch (error) {
            res.status(500).json({
                message: "Error deactivating category",
                error: error.message
            });
        }
    }
);


module.exports = router;