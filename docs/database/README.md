# Restaurant database

PostgreSQL stores four ordering tables and one activity table. Flyway runs [V1](../../backend/src/main/resources/db/migration/V1__create_tables.sql) to create the tables and add eight menu items. [V2](../../backend/src/main/resources/db/migration/V2__expand_menu.sql) adds 18 more, bringing the menu to 26 items.

[V4](../../backend/src/main/resources/db/migration/V4__order_activity.sql) adds `order_activity`. Each row records one Kafka event for an existing order. The current order status still comes from `orders`.

## One order, two item rows

One double cheeseburger and two servings of fries make **one order**. The `orders` table holds the $16.99 total. The `order_items` table holds one row for each distinct menu item.

| Menu item | Quantity | Unit price | Line total |
| --- | ---: | ---: | ---: |
| Double Cheeseburger | 1 | $9.99 | $9.99 |
| French Fries | 2 | $3.50 | $7.00 |

Both rows share the same `order_id`. Each has its own `item_id` pointing to the menu. Saving the unit price keeps old receipts accurate when menu prices change.

## Who placed the order?

| Checkout | user_id | guest_email | tracking_token_hash |
| --- | --- | --- | --- |
| Registered | References a user | NULL | NULL |
| Guest | NULL | Guest's email | Unique hash of the private tracking token |

PostgreSQL requires exactly one of `user_id` and `guest_email`. Guest checkout needs no name or account. The email contains the private tracking link. Only the hash of its token is stored in the database.

## Relationships

```mermaid
erDiagram
    USERS |o--o{ ORDERS : places
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--o{ ORDER_ACTIVITY : has

    ORDER_ACTIVITY {
        uuid event_id PK
        bigint order_id FK
        varchar event_type
        timestamptz occurred_at
    }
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
        varchar tracking_token_hash UK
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

PostgreSQL generates each BIGINT primary key. All fields are required unless marked optional or conditional. Prices use NUMERIC(10,2) and must be zero or greater. TIMESTAMPTZ records a point in time.

| Table | Field | Type | Rule |
| --- | --- | --- | --- |
| users | user_id | BIGINT | Primary key |
| users | name | VARCHAR(100) | Pickup name |
| users | email | VARCHAR(254) | Unique after trimming and lowercasing |
| users | password_hash | VARCHAR(255) | BCrypt password hash |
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
| order_items | unit_price | NUMERIC(10,2) | Price per serving when the order was placed or edited |
| order_activity | event_id | UUID | Primary key, prevents duplicate deliveries |
| order_activity | order_id | BIGINT | Foreign key to orders.order_id |
| order_activity | event_type | VARCHAR(30) | ORDER_CREATED, ORDER_UPDATED or ORDER_CANCELLED |
| order_activity | occurred_at | TIMESTAMPTZ | Time the order changed |

## Order rules

- The database allows one row per `(order_id, item_id)` pair. The service combines repeated items by adding their quantities.
- New orders start as `Pending`. The other allowed statuses are `Preparing`, `Ready for pickup`, `Completed` and `Cancelled`.
- Only the signed-in owner can edit a pending order. A signed-in owner or a guest with the matching private link can cancel their pending order. Cancelling changes its status and keeps the order in history.

[How the app works](../architecture.md) · [API requests and responses](../api-endpoints.md)
