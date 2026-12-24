# Restaurant database design

One order belongs to a registered customer or a guest. Each order item connects that order to a menu item and records the quantity and price at checkout. This is a design proposal for issue #4. It creates no tables.

## Relationships

```mermaid
erDiagram
    USERS |o--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    MENU_ITEMS ||--o{ ORDER_ITEMS : appears_in

    USERS {
        bigint user_id PK
        varchar name
        varchar email UK
        varchar password_hash
    }
    MENU_ITEMS {
        bigint item_id PK
        varchar name
        text description
        numeric price
        varchar category
        text image_url
    }
    ORDERS {
        bigint order_id PK
        bigint user_id FK
        varchar guest_email
        timestamptz order_date
        numeric total_price
        varchar status
        timestamptz estimated_pickup_time
        varchar tracking_token_hash
    }
    ORDER_ITEMS {
        bigint order_item_id PK
        bigint order_id FK
        bigint item_id FK
        integer quantity
        numeric unit_price
    }
```

## PostgreSQL fields

Use generated BIGINT primary keys. All fields are required unless marked optional or conditional. Prices use NUMERIC(10,2) and must be zero or greater. Store times with a time zone.

| Table | Field | Type | Rule |
| --- | --- | --- | --- |
| users | user_id | BIGINT | Primary key |
| users | name | VARCHAR(100) | Pickup name |
| users | email | VARCHAR(254) | Unique after trimming and lowercasing |
| users | password_hash | VARCHAR(255) | Password hash only |
| menu_items | item_id | BIGINT | Primary key |
| menu_items | name | VARCHAR(100) | Display name |
| menu_items | description | TEXT | Optional |
| menu_items | price | NUMERIC(10,2) | Current menu price |
| menu_items | category | VARCHAR(50) | Used for filtering |
| menu_items | image_url | TEXT | Optional local path or image URL |
| orders | order_id | BIGINT | Primary key and order number |
| orders | user_id | BIGINT | Conditional foreign key to users.user_id |
| orders | guest_email | VARCHAR(254) | Required only for guest checkout |
| orders | order_date | TIMESTAMPTZ | Time placed |
| orders | total_price | NUMERIC(10,2) | Server-calculated sum of the line totals |
| orders | status | VARCHAR(30) | Current pickup status |
| orders | estimated_pickup_time | TIMESTAMPTZ | Must be later than the order time |
| orders | tracking_token_hash | VARCHAR(255) | Unique hash for guest tracking, empty for registered orders |
| order_items | order_item_id | BIGINT | Primary key |
| order_items | order_id | BIGINT | Foreign key to orders.order_id |
| order_items | item_id | BIGINT | Foreign key to menu_items.item_id |
| order_items | quantity | INTEGER | Greater than zero |
| order_items | unit_price | NUMERIC(10,2) | Menu price at checkout |

## Rules for the team

- Registered checkout uses the signed-in customer's user_id. Guest checkout uses guest_email and a tracking token hash. Exactly one of user_id and guest_email must be present. Treat an empty field as SQL NULL.
- A guest tracking link opens one order. An email address or order number alone cannot grant access.
- Each order has at least one item. Keep the pair (order_id, item_id) unique and increase quantity for repeated items.
- Calculate each line as quantity × unit_price. Save the order and its items together. Later menu price changes leave old receipts unchanged.
- Proposed statuses are Pending, Preparing, Ready for pickup, Completed and Cancelled. The team still needs to agree on when edits and cancellations close.

For example, one $8.50 burger and two $3.50 servings of fries make one order, two order item rows and a $15.50 total.
