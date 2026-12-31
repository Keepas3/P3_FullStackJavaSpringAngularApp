# Kafka order events

Docker Compose enables Kafka for Spring Boot and starts one broker. The backend creates the `order-events` topic with one partition and one replica for the demo. Ordinary local startup keeps Kafka off.

## Check the setup

From the project folder in Git Bash, run the following commands.

```bash
docker compose up -d --build --wait
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --describe --topic order-events
```

Look for one partition and a replication factor of one. The topic starts empty. Issues #79 and #80 will add publishing and consumption. Checkout and emails still work independently of Kafka.

## Message format

Each message will use the order number as a string key, such as `"42"`. The JSON value describes one change.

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
