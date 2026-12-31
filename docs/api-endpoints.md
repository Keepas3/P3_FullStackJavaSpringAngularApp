# Restaurant API

Angular calls our Spring Boot API to load the menu, manage accounts and place pickup orders. The examples below use the sample menu included with the project.

## Try the menu

With Spring Boot running, open [the full menu](http://localhost:8080/api/menu) or [just the sides](http://localhost:8080/api/menu?category=Sides). Angular uses the [development proxy](../frontend/proxy.conf.json) to forward `/api` requests to port 8080.

## Endpoints

Send request bodies as JSON. A signed-in request uses the session cookie from login. For POST, PUT and DELETE, Spring also checks the CSRF token. When testing manually, first call `GET /api/menu`, keep the cookies and send the value of `XSRF-TOKEN` in the `X-XSRF-TOKEN` header.

### Menu and account

| Method | Path | Access | Input | Success |
| --- | --- | --- | --- | --- |
| GET | `/api/menu` | Anyone | Optional `category` query parameter | 200 · List of menu items |
| POST | `/api/register` | Anyone | `name`, `email`, `password` | 201 · User ID, name and email |
| POST | `/api/login` | Anyone | `email`, `password` | 200 · User ID, name, email and a session cookie |
| POST | `/api/logout` | Current session | No body | 204 · Session ended |
| GET | `/api/account` | Signed in | No body | 200 · Customer's name and email |
| PUT | `/api/account` | Signed in | `name`, `email` | 200 · Updated name and email |

Registration requires a nonblank name of up to 100 characters, a valid email of up to 254 characters and a password of 8–72 characters. Registration and login are separate requests. Password hashes stay out of the responses.

### Orders

Guest checkout returns 409 for an email linked to an account. Sign in to continue with the same cart.

| Method | Path | Access | Input | Success |
| --- | --- | --- | --- | --- |
| POST | `/api/orders/guest` | Guest | Unregistered `email` and `items` | 201 · Order receipt |
| GET | `/api/orders/track/{token}` | Anyone with the private link | Token from the guest email | 200 · Matching order |
| POST | `/api/orders` | Signed in | `items` | 201 · Order receipt |
| GET | `/api/orders` | Signed in | No body | 200 · Customer's orders, newest first |
| DELETE | `/api/orders/track/{token}` | Anyone with the private guest link | Token from the guest email | 204 · Pending order cancelled. Invalid links return 404 and non-pending orders return 409. |
| GET | `/api/orders/{orderId}` | Owner | Order ID in path | 200 · Order details |
| PUT | `/api/orders/{orderId}` | Owner of a pending order | Full replacement `items` list | 200 · Updated order and total |
| DELETE | `/api/orders/{orderId}` | Owner of a pending order | Order ID in path | 204 · Order cancelled, no response body |

An order accepts 1–50 entries. Each entry needs a numeric `itemId` and an integer `quantity` from 1 to 99. The server looks up prices in PostgreSQL.

## Order activity

| Method | Path | Who can read it |
| --- | --- | --- |
| GET | `/api/orders/{orderId}/activity` | The signed-in owner of that order |
| GET | `/api/orders/track/{token}/activity` | Anyone with the matching private guest link |

Both return a JSON array, newest change first. Each entry contains only `eventId`, `orderId`, `type` and `occurredAt`. See the [example event](order-events.md#message-format).

An authorized order with no recorded events returns `200` and `[]`. The registered route returns `401` without a session. A different owner's order or an invalid guest link returns `404`.

## Example guest checkout

For one double cheeseburger and two servings of fries, Angular sends this body to `POST /api/orders/guest`.

```json
{
  "email": "guest@example.com",
  "items": [
    { "itemId": 1, "quantity": 1 },
    { "itemId": 4, "quantity": 2 }
  ]
}
```

For registered checkout, send the same `items` array inside a JSON object to `POST /api/orders` and omit `email`. Spring identifies the customer from the session.

Both routes return **201 Created** with the same receipt format. The order number and times below are examples.

```json
{
  "orderId": 42,
  "orderDate": "2026-12-30T17:00:00Z",
  "estimatedPickupTime": "2026-12-30T17:20:00Z",
  "status": "Pending",
  "totalPrice": 16.99,
  "items": [
    { "itemId": 1, "name": "Double Cheeseburger", "quantity": 1, "unitPrice": 9.99 },
    { "itemId": 4, "name": "French Fries", "quantity": 2, "unitPrice": 3.50 }
  ]
}
```

For guest tracking, open the private link in [Mailpit](http://localhost:8025). Angular reads the token from the link and requests that one order.

## Common errors

| Status | Example |
| --- | --- |
| 400 Bad Request | Invalid email, invalid login details, empty cart or quantity outside the allowed range |
| 401 Unauthorized | A customer opens a protected page without an active session |
| 403 Forbidden | A request that changes data has a missing or invalid CSRF token |
| 404 Not Found | Unknown item, invalid tracking token or an order outside the customer's account |
| 409 Conflict | Email already in use or an attempt to change an order that is no longer pending |

[How the app works](architecture.md) · [Database tables and relationships](database/README.md)
