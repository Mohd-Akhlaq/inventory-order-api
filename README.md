# Inventory & Order Management REST API

## Project Overview

The Inventory & Order Management REST API is a backend application developed using Node.js, Express.js, and PostgreSQL.

It helps manage products, categories, suppliers, inventory movements, and customer orders.

The system also provides user authentication and role-based access control to ensure secure access to different API features.

## Technologies Used

- Node.js – Backend Runtime
- Express.js – REST API Framework
- PostgreSQL – Relational Database
- JSON Web Token (JWT) – Authentication
- bcrypt – Password Hashing
- Postman – API Testing
- Jest – Automated Testing
- Supertest – API Endpoint Testing
- Swagger – API Documentation

## Installation and Setup

1. Clone the repository:
 -  git clone https://github.com/Mohd-Akhlaq/inventory-order-api.git
2. Navigate to the project folder:
 -  cd inventory-order-api
3. Install dependencies:
 -  npm install
4. Create a `.env` file using `.env.example` as a reference.
5. Create the PostgreSQL database named `inventory_order_db`.
6. Execute `schema.sql` to create the database tables.
7. Execute `sample_data.sql` to insert sample records.
8. Start the server:
   node index.js
The API server will run at:
http://localhost:3000

## Features

- User Registration and Login
- JWT Authentication
- Role-Based Access Control (Admin, Manager, Staff)
- Product Management (Create, Read, Update, Delete)
- Category Management
- Supplier Management
- Inventory Stock Management
- Inventory Movement History
- Low Stock Reports
- Order Creation and Management
- Order Cancellation with Stock Restoration
- Search, Filtering, Sorting, and Pagination
- Input Validation and Error Handling
- Automated API Testing
- Swagger API Documentation

## API Documentation

Swagger UI is available at:

http://localhost:3000/api-docs

It provides details about API endpoints, request parameters, authentication, and responses.

## Running Automated Tests

Run the following command:

```bash
npm test
```

The project uses Jest and Supertest for automated API testing.

## Authentication

The API uses JWT (JSON Web Token) authentication.

For protected routes, include the token in the Authorization header:

```text
Authorization: Bearer YOUR_JWT_TOKEN
```

## User Roles and Permissions

The application supports three user roles:

### 1. Admin
- Manage users and assign roles.
- Manage products, categories, and suppliers.
- Access inventory and order management features.

### 2. Manager
- Manage products, categories, and suppliers.
- Manage inventory and orders.

### 3. Staff
- View products and suppliers.
- Create and manage permitted orders.
- Access authenticated API features according to permissions.

## API Endpoints

### Authentication
- POST `/api/auth/register` – Register a new user.
- POST `/api/auth/login` – User login.
- GET `/api/auth/me` – Get logged-in user details.

### Users
- GET `/api/users` – Get all users (Admin).
- PATCH `/api/users/:id/role` – Update user role (Admin).

### Categories
- GET `/api/categories` – Get categories.
- POST `/api/categories` – Create category.
- PATCH `/api/categories/:id` – Update category.
- DELETE `/api/categories/:id` – Deactivate category.

### Products
- GET `/api/products` – Get all products.
- POST `/api/products` – Create product.
- GET `/api/products/:id` – Get product by ID.
- PUT `/api/products/:id` – Update product.
- DELETE `/api/products/:id` – Deactivate product.

### Suppliers
- GET `/api/suppliers` – Get suppliers.
- POST `/api/suppliers` – Create supplier.
- PATCH `/api/suppliers/:id` – Update supplier.

### Inventory
- POST `/api/inventory-movements` – Record stock movement.
- GET `/api/inventory-movements` – View inventory history.

### Orders
- POST `/api/orders` – Create an order.
- GET `/api/orders` – Get orders.
- GET `/api/orders/:id` – Get order details.
- PATCH `/api/orders/:id/status` – Update order status.

## Database Setup

This project uses PostgreSQL for database management.

1. Create a PostgreSQL database named "inventory_order_db".
2. Open the project in VS Code.
3. Configure the database credentials in the ".env" file.
4. Use the provided "schema.sql" file to create the required database tables in a new, empty database.

The database contains the following tables:

- users
- categories
- products
- suppliers
- inventory_movements
- orders
- orders_items

Note: The "schema.sql" file contains the database structure only. It does not contain sample records.

## Sample Data

The project includes a `sample_data.sql` file containing sample categories, products, and suppliers.

After creating the database tables using `schema.sql`, run `sample_data.sql` to insert the sample records.

Note: Sample data is provided for demonstration purposes.

## Environment Configuration

Create a `.env` file in the project root using the `.env.example` file as a reference.

Configure the following environment variables:

- DB_HOST
- DB_PORT
- DB_USER
- DB_PASSWORD
- DB_NAME
- JWT_SECRET

Note: Never upload the actual `.env` file or database credentials to GitHub.