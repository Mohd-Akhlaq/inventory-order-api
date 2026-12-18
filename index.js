require("dotenv").config();
const swaggerUi = require("swagger-ui-express");
const swaggerJsdoc = require("swagger-jsdoc");
const inventoryMovementRoutes = require("./routes/inventoryMovementRoutes");
const swaggerOptions = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Inventory & Order Management API",
            version: "1.0.0",
            description: "API Documentation for Inventory and Order Management System"
        },
        servers: [
            {
                url: "http://localhost:3000"
            }
        ],
        components: {
    securitySchemes: {
        bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT"
        }
    }
}
    },
    apis: ["./routes/*.js"]
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);
const express = require("express");
const app = express();
const PORT = 3000;

const authRoutes = require("./routes/authRoutes")

const adminRoutes = require("./routes/adminRoutes");
const productRoutes = require("./routes/productRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const orderRoutes = require("./routes/orderRoutes");
const supplierRoutes = require("./routes/supplierRoutes");
const userRoutesModule = require("./routes/userRoutes");


//middleware

app.use(express.json());

//Swagger Documentation Route
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerDocs));

app.use((req, res, next) => {
    console.log("REQUEST RECEIVED:", req.method, req.url);
    next();
});

//Authentication Routes

app.use("/api/auth", authRoutes);

app.use("/api/admin", adminRoutes);

app.use("/api/products", (req, res, next) => {
    console.log("PRODUCT REQUEST RECEIVED:", req.method, req.originalUrl);
    next();
});


app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.get("/api/orders/test-pagination", (req, res) => {
    res.json({
        message: "UPDATED INDEX FILE WORKING"
    });
});

app.use("/api/orders", orderRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/inventory-movements", inventoryMovementRoutes);
console.log("USER ROUTES TYPE:", typeof userRoutes);
app.use("/api/users", userRoutesModule);

app.get("/test", (req, res) => {
    res.send("Main server is working!");
});

// Home route
app.get("/", (req, res) => {
    res.send("Inventory & Order Management API is running!");
});

// Start server only when running directly
if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

// Export app for automated testing
module.exports = app;