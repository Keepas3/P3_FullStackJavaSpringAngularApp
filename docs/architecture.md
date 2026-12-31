# How the ordering app works

A customer picks a meal in Angular. Spring Boot checks the order and calculates the total using prices from PostgreSQL. The customer gets an order number and pays at pickup.

```mermaid
flowchart LR
    A[Angular] <-->|HTTP and JSON| B[Spring Boot]
    B <-->|Spring Data JPA| C[(PostgreSQL)]
    B -->|Guest email after checkout| D[Mailpit]
```

## Follow one pickup order

Imagine a customer ordering one double cheeseburger and two servings of fries.

1. **Browse.** The homepage and menu call `GET /api/menu`. Our own backend supplies the menu from PostgreSQL.
2. **Build the cart.** Angular's [CartService](../frontend/src/app/services/cart.service.ts) uses signals to keep the cards, cart count and subtotal in sync. It saves the cart in local storage so it survives a refresh.
3. **Check out.** Angular sends item IDs and quantities. A guest includes an email address. For a registered customer, Spring Security identifies the customer from the session.
4. **Calculate and save.** Spring Boot looks up the current prices. One burger at $9.99 plus two fries at $3.50 comes to **$16.99**. The order and its two item rows are saved together in one transaction.
5. **Confirm.** Angular displays the receipt returned by the server, including the order number, total and estimated pickup time. If checkout fails, the customer keeps their cart.

## Where the code lives

| Part | What it does |
| --- | --- |
| [Angular pages](../frontend/src/app/pages/) and [components](../frontend/src/app/components/) | Display the menu, collect customer input and show the receipt. |
| [Angular services](../frontend/src/app/services/) | Share state and use HttpClient and RxJS to communicate with Spring Boot. |
| [Controllers](../backend/src/main/java/com/restaurant/controller/) | Receive HTTP requests, validate input and return responses. |
| [Services](../backend/src/main/java/com/restaurant/service/) | Calculate prices and decide whether a customer can change an order. |
| [Repositories](../backend/src/main/java/com/restaurant/repository/) and [entities](../backend/src/main/java/com/restaurant/model/) | Read and write PostgreSQL rows using Spring Data JPA. |

## Tracking the order

Guests receive a private tracking link by email after the order is saved. For a local demo, open [Mailpit](http://localhost:8025) to find the email. Signed-in customers can open an order from their account history.

The tracking page checks the saved status every 30 seconds. The pickup estimate starts at 20 minutes. Reaching that time does not automatically change the status.

[Database tables and relationships](database/README.md) · [API requests and responses](api-endpoints.md)
