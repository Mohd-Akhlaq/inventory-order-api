```mermaid
flowchart TD
    A[Client / Postman] --> B[Node.js + Express Server]

    B --> C[Routes]
    C --> D[Authentication Middleware]
    D --> E[Role Authorization Middleware]

    E --> F[Controllers]
    F --> G[PostgreSQL Database]

    G --> F
    F --> H[JSON Response]
    H --> A
```