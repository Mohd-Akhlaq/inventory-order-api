const express = require("express");

/**
 * @swagger
 * tags:
 *   name: Users
 *   description: User management APIs
*/


console.log("USER ROUTES FILE LOADED");
const router = express.Router();


const pool = require("../db");
const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

/**
 * @swagger
 * /api/users:
 *   get:
 *     summary: Get all users
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Users fetched successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin access required
 *       500:
 *         description: Internal server error
 */


// Get all users (Admin only)
router.get("/", verifyToken, authorizeRoles("Admin"), async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, name, email, role
             FROM users
             ORDER BY id ASC`
        );

        res.status(200).json({
            message: "Users fetched successfully!",
            users: result.rows
        });

    } catch (error) {
        console.error("Get users error:", error.message);
        res.status(500).json({
            message: "Internal server error!"
        });
    }
});


/**
 * @swagger
 * /api/users/{id}/role:
 *   patch:
 *     summary: Update user role
 *     tags: [Users]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: User ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               role:
 *                 type: string
 *                 enum: [Admin, Manager, Staff]
 *     responses:
 *       200:
 *         description: User role updated successfully
 *       400:
 *         description: Invalid user ID or role
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Forbidden - Admin access required
 *       404:
 *         description: User not found
 */


// Update user role (Admin only)
router.patch("/:id/role", verifyToken, authorizeRoles("Admin"), async (req, res) => {
    try {
        const userId = Number(req.params.id);
        const { role } = req.body;

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                message: "Invalid user ID!"
            });
        }

        if (!["Admin", "Manager", "Staff"].includes(role)) {
            return res.status(400).json({
                message: "Invalid role! Use Admin, Manager or Staff."
            });
        }

        const result = await pool.query(
            `UPDATE users
             SET role = $1
             WHERE id = $2
             RETURNING id, name, email, role`,
            [role, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "User not found!"
            });
        }

        res.status(200).json({
            message: "User role updated successfully!",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Update user role error:", error);
        res.status(500).json({
            message: "Internal server error!"
        });
    }
});

module.exports = router;