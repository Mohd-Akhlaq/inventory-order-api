const express = require("express");
const router = express.Router();

// Import Authentication Middleware
const verifyToken = require("../middleware/authMiddleware");

// Import Role Middleware
const authorizeRoles = require("../middleware/roleMiddleware");

// Admin Only Route
router.get(
    "/dashboard",
    verifyToken,
    authorizeRoles("Admin"),
    (req, res) => {
        res.status(200).json({
            message: "Welcome to Admin Dashboard!"
        });
    }
);

module.exports = router;