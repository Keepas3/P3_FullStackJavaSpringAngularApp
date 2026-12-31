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

The consumer group is `order-activity`. It logs changes for now. Activity history and notifications are planned. Publishing is best effort. If the backend stops before sending or Kafka retries run out, the order stays saved but the event can be missed.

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

Run the configuration and message tests without a broker or database from the project folder with `cd backend && ./mvnw -Dtest=KafkaConfigTest test`.
