const bcrypt = require("bcrypt");
const pool = require("../db");
const jwt = require("jsonwebtoken");

// Registration Controller
const registerUser = async (req, res) => {
    console.log("NEW REGISTER CONTROLLER HIT");

    
    try {
        const { name, email, password } = req.body;

        // Validation
        if (!name || !email || !password) {
            return res.status(400).json({
                message: "Name, email and password are required!"
            });
        }

        // Hash password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save user in PostgreSQL
        const result = await pool.query(
            `INSERT INTO users (name, email, password_hash, role)
             VALUES ($1, $2, $3, $4)
             RETURNING id, name, email, role`,
            [name, email, hashedPassword, "Staff"]
        );

        // Success response
        res.status(201).json({
            message: "User registered successfully!",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Registration error:", error.message);

        res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Login Controller
const loginUser = async (req, res) => {
    try {
        const { email, password } = req.body;

        

        // Validation
        if (!email || !password) {
            return res.status(400).json({
                message: "Email and password are required!"
            });
        }

        // Find user by email
        const result = await pool.query(
            "SELECT * FROM users WHERE email = $1",
            [email]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({
                message: "Invalid email or password!"
            });
        }

        const user = result.rows[0];

        // Verify password
        const isMatch = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!isMatch) {
            return res.status(401).json({
                message: "Invalid email or password!"
            });
        }

        // Generate JWT Token
        const token = jwt.sign(
            {
                id: user.id,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );

        // Success response
        res.status(200).json({
            message: "Login successful!",
            token: token
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            message: "Internal server error"
        });
    }
};

// Get Logged-in User Profile
const getMe = async (req, res) => {
    try {
        // Get user ID from verified JWT token
        const userId = req.user.id;

        // Find user in PostgreSQL
        const result = await pool.query(
            "SELECT id, name, email, role FROM users WHERE id = $1",
            [userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                message: "User not found!"
            });
        }

        // Send user information
        res.status(200).json({
            message: "User profile fetched successfully!",
            user: result.rows[0]
        });

    } catch (error) {
        console.error("Profile error:", error.message);

        res.status(500).json({
            message: "Internal server error"
        });
    }
};

module.exports = { registerUser, loginUser, getMe };