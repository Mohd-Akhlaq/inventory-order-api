```mermaid
erDiagram
    USERS ||--o{ INVENTORY_MOVEMENTS : records
    USERS ||--o{ ORDERS : creates

    CATEGORIES ||--o{ PRODUCTS : contains

    PRODUCTS ||--o{ INVENTORY_MOVEMENTS : tracks
    ORDERS ||--o{ ORDERS_ITEMS : contains
    PRODUCTS ||--o{ ORDERS_ITEMS : included_in

    USERS {
        int id PK
        varchar name
        varchar email UK
        text password_hash
        varchar role
    }

    CATEGORIES {
        int id PK
        varchar name UK
        boolean is_active
    }

    PRODUCTS {
        int id PK
        varchar sku UK
        varchar name
        numeric price
        int stock_quantity
        int category_id FK
        boolean is_active
    }

    SUPPLIERS {
        int id PK
        varchar name
        varchar email
        varchar phone
        boolean is_active
    }

    INVENTORY_MOVEMENTS {
        int id PK
        int product_id FK
        int user_id FK
        int quantity_change
        varchar reason
        timestamp created_at
    }

    ORDERS {
        int id PK
        int created_by FK
        varchar status
        numeric total_amount
        timestamp created_at
    }

    ORDERS_ITEMS {
        int id PK
        int order_id FK
        int products_id FK
        int quantity
        numeric unit_price
        numeric line_total
    }
```