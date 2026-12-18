const express = require("express");
const router = express.Router();

console.log("PRODUCT ROUTES FILE LOADED");

// Database connection
const pool = require("../db");

const verifyToken = require("../middleware/authMiddleware");
const authorizeRoles = require("../middleware/roleMiddleware");

// Create Product API
router.post(
    "/",
    verifyToken,
    authorizeRoles("Admin", "Manager"),
    async (req, res) => {
        try {
            const {
                sku,
                name,
                price,
                stock_quantity,
                category_id
            } = req.body;

            // Validate required fields
            if (
                typeof sku !== "string" ||
                !sku.trim() ||
                typeof name !== "string" ||
                !name.trim() ||
                price === undefined ||
                stock_quantity === undefined
            ) {
                return res.status(400).json({
                    message: "All required fields must be provided!"
                });
            }

            // Clean SKU and name
            const cleanSku = sku.trim();
            const cleanName = name.trim();

            // Validate price
            if (
                typeof price !== "number" ||
                !Number.isFinite(price) ||
                price <= 0
            ) {
                return res.status(400).json({
                    message: "Price must be a positive number!"
                });
            }

            // Validate stock quantity
            if (
                !Number.isInteger(stock_quantity) ||
                stock_quantity < 0
            ) {
                return res.status(400).json({
                    message: "Stock quantity must be a non-negative integer!"
                });
            }

            const result = await pool.query(
                `INSERT INTO products
                (sku, name, price, stock_quantity, category_id)
                VALUES ($1, $2, $3, $4, $5)
                RETURNING *`,
                [cleanSku, cleanName, price, stock_quantity, category_id]
            );

            res.status(201).json({
                message: "Product created successfully!",
                product: result.rows[0]
            });

        } catch (error) {

            if (error.code === "23505") {
                return res.status(409).json({
                    message: "SKU already exists!"
                });
            }

            console.error("Error creating product:", error);

            return res.status(500).json({
                message: "Internal server error"
            });
        }
    }
);

// Get All Products API
router.get("/", verifyToken, async (req, res) => {
    try {
        const page = Number(req.query.page) || 1;
        const limit = Number(req.query.limit) || 10;
        const searchTerm = req.query.search || null;
        const sortBy = req.query.sortBy || "id";
        const order = req.query.order || "ASC";

        const allowedSortColumns = [
            "id",
            "name",
            "price",
            "stock_quantity"
        ];

        if (!allowedSortColumns.includes(sortBy)) {
            return res.status(400).json({
                message: "Invalid sorting column!"
            });
        }

        if (!["ASC", "DESC"].includes(order.toUpperCase())) {
            return res.status(400).json({
                message: "Invalid sorting order!"
            });
        }

        const categoryId = req.query.category_id === undefined
            ? null
            : Number(req.query.category_id);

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

        // Validate category ID
        if (
            categoryId !== null &&
            (!Number.isInteger(categoryId) || categoryId < 1)
        ) {
            return res.status(400).json({
                message: "Invalid category ID!"
            });
        }

        const offset = (page - 1) * limit;

        const result = await pool.query(
            `SELECT * FROM products
             WHERE is_active = TRUE
             AND category_id = COALESCE($1, category_id)
             AND (
                 $2::text IS NULL
                 OR name ILIKE '%' || $2 || '%'
                 OR sku ILIKE '%' || $2 || '%'
             )
             ORDER BY ${sortBy} ${order.toUpperCase()}
             LIMIT $3 OFFSET $4`,
            [categoryId, searchTerm, limit, offset]
        );

        res.status(200).json({
            message: "Products fetched successfully!",
            currentPage: page,
            limit: limit,
            categoryId: categoryId,
            products: result.rows
        });

    } catch (error) {
        console.error("Error fetching products:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

// Get Product By ID API
router.get("/:id", verifyToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Validate product ID
        if (!/^[1-9]\d*$/.test(id)) {
            return res.status(400).json({
                message: "Invalid product ID!"
            });
        }

        const result = await pool.query(
            "SELECT * FROM products WHERE id = $1 AND is_active = TRUE",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "Product not found!"
            });
        }

        res.status(200).json({
            message: "Product fetched successfully!",
            product: result.rows[0]
        });

    } catch (error) {
        console.error("Error fetching product:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

// Update Product API
router.put(
    "/:id",
    verifyToken,
    authorizeRoles("Admin", "Manager"),
    async (req, res) => {

        console.log("PUT PRODUCT ROUTE HIT");
        try {
            const { id } = req.params;

            if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
        message: "Invalid product ID!"
    });
}

            const {
                sku,
                name,
                price,
                stock_quantity,
                category_id
            } = req.body;

            const result = await pool.query(
                `UPDATE products
                 SET sku = $1,
                     name = $2,
                     price = $3,
                     stock_quantity = $4,
                     category_id = $5
                 WHERE id = $6
                 RETURNING *`,
                [sku, name, price, stock_quantity, category_id, id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Product not found!"
                });
            }

            res.status(200).json({
                message: "Product updated successfully!",
                product: result.rows[0]
            });

        } 
        catch (error) {
    console.error("Update product error:", error);

    // Duplicate SKU error
    if (error.code === "23505") {
        return res.status(409).json({
            message: "SKU already exists!"
        });
    }

    return res.status(500).json({
        message: "Internal server error"
    });
}
    }
);

// Deactivate Product API
router.delete(
    "/:id",
    verifyToken,
    authorizeRoles("Admin", "Manager"),
    async (req, res) => {
        try {
            const { id } = req.params;
            console.log("DELETE ROUTE HIT");
console.log("DELETE ID RECEIVED:", id);

if (!/^[1-9]\d*$/.test(id)) {
    console.log("INVALID ID DETECTED");

    return res.status(400).json({
        message: "Invalid product ID!"
    });
}

            //validate product ID
            if (!/^[1-9]\d*$/.test(id)) {
    return res.status(400).json({
        message: "Invalid product ID!"
    });
}

            const result = await pool.query(
                `UPDATE products
                 SET is_active = FALSE
                 WHERE id = $1 AND is_active = TRUE
                 RETURNING *`,
                [id]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Product not found or already deactivated!"
                });
            }

            res.status(200).json({
                message: "Product deactivated successfully!",
                product: result.rows[0]
            });

        } catch (error) {
            console.error("Deactivate product error:", error);

            return res.status(500).json({
                message: "Internal server error"
            });
        }
    }
);

module.exports = router;