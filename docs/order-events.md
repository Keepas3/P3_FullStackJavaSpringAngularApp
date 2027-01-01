# Kafka order events

Docker Compose enables Kafka for Spring Boot and starts one broker. The backend creates the `order-events` topic with one partition and one replica for the demo. Ordinary local startup keeps Kafka off.

## Check the setup

From the project folder in Git Bash, run the following commands.

```bash
docker compose up -d --build --wait
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --describe --topic order-events
```

Look for one partition and a replication factor of one. To watch the producer and consumer, run this in Git Bash.

```bash
docker compose logs -f backend | grep --line-buffered -E 'Published ORDER_|Consumed ORDER_'
```

Place an order at [the restaurant](http://localhost:4300). Look for `Published ORDER_CREATED` and `Consumed ORDER_CREATED` with the same event ID. Sign in and edit or cancel a pending order to see the other actions. Press Ctrl+C to stop watching.

The consumer group is `order-activity`. It saves each change to the PostgreSQL `order_activity` table. The event ID is unique, so a repeat delivery creates no extra row. Publishing is best effort. An event can be missed if the backend shuts down before sending it.

## What happens if Kafka fails?

PostgreSQL saves the order before Kafka runs. A failed notification cannot undo checkout or cancel a saved order.

- **Producer** — The background worker makes up to three send attempts for temporary Kafka errors, waiting half a second between attempts. It reuses the same event ID so repeat delivery cannot duplicate activity. A serialization error stops immediately.
- **Consumer** — If saving activity fails, Spring Kafka retries twice, half a second apart. It logs and skips a record that still fails. Invalid JSON is logged and skipped immediately so the next order can be processed.
- **Limit** — Skipped or undelivered changes may be missing from the activity feed. They are not automatically replayed. The order and its current status remain in PostgreSQL.

To find failures in the demo, run `docker compose logs backend | grep -E 'Failed to publish|Order activity attempt|Skipping order activity'`.

## Show the saved activity

With Docker Compose running, sign in and place an order. Open **Track order** and leave it open. Edit that order from your account in a second tab. Return to the tracking page and watch for **Order updated** on the next 30-second refresh. Reloading the page shows the history without repeating old notifications.

To see the API response, open `http://localhost:4300/api/orders/42/activity` using your order number in place of `42`. Edit the pending order and refresh the activity page to see the newest event first.

For a guest, open the private link in Mailpit. Cancel a pending order and look for **Order cancelled** above **Order placed**. The page checks again shortly after cancellation and stops polling the feed once that event arrives. Keep the link private.

The consumer runs in the background, so a new change may take a moment to appear. Earlier orders are not backfilled. With Kafka disabled, the API can still read saved activity but new orders produce no history.

## Message format

Each message uses the order number as a string key, such as `"42"`. The JSON value describes one change.

```json
{
  "eventId": "58637832-1aeb-4d82-8196-d690bd762800",
  "orderId": 42,
  "type": "ORDER_CREATED",
  "occurredAt": "2026-12-30T17:00:00Z"
}
```

| Type | When to send it |
| --- | --- |
| `ORDER_CREATED` | A guest or registered customer places an order. |
| `ORDER_UPDATED` | A customer saves changes to a pending order. |
| `ORDER_CANCELLED` | A customer confirms cancellation of a pending order. |

Publish only after the database transaction commits. Give each change a unique event ID and reuse that ID for retries. The timestamp records when the change happened in UTC. Customer details, email addresses and private tracking links stay out of the message.

## Settings

| Environment variable | Manual default | Docker Compose |
| --- | --- | --- |
| `APP_KAFKA_ENABLED` | `false` | `true` |
| `SPRING_KAFKA_BOOTSTRAP_SERVERS` | `localhost:9092` | `kafka:9092` |
| `APP_KAFKA_ORDER_TOPIC` | `order-events` | `order-events` |

The Docker broker is accessible inside the Compose network. To enable Kafka for a standalone backend, point it at a broker reachable from your machine. The Docker demo uses temporary Kafka storage. PostgreSQL remains the source of truth for orders.

Run the Kafka configuration and failure tests without a broker or database from the project folder with `cd backend && ./mvnw -Dtest=KafkaConfigTest,KafkaFailureTest test`.
