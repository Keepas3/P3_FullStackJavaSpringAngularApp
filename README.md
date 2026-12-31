# Restaurant Ordering App

Customers can order ahead for pickup and pay at the counter. They can check out with just an email address or sign in to manage their orders.

[Docker Compose](#docker-compose) · [Manual setup](#manual-setup) · [Kafka order events](#kafka-order-events) · [Testing](docs/testing.md) · [Team contributions](#team-contributions)

## What customers can do

- Browse featured favorites and a combo on the home page, or filter the full menu by category.
- Change quantities, remove items and undo a cleared cart. The cart stays saved after a refresh.
- Review the total and place a pickup order. Spring Boot calculates the final total using menu prices from PostgreSQL.
- Check out as a guest with an email address and use the private receipt link to track your order or cancel it while pending. If you already have an account, sign in to keep the order in your history.
- Create an account, get a welcome email and manage your profile. You can track orders from your receipts and edit or cancel pending orders.

## Run it locally

Clone the project once. If you already have it, open Git Bash in the project folder and skip this step.

```bash
cd ~/Desktop
git clone https://github.com/Keepas3/P3_FullStackJavaSpringAngularApp.git
cd P3_FullStackJavaSpringAngularApp
```

### Docker Compose

Start Docker Desktop with Linux containers. From the project folder, run one command. The first build downloads the images and dependencies.

```bash
docker compose up -d --build --wait
```

Open the [restaurant](http://localhost:4300) and [Mailpit](http://localhost:8125). Docker has its own inbox, accounts and orders. You can keep the regular development setup running alongside it.

| Service | What it does |
| --- | --- |
| Frontend | Nginx serves Angular and forwards [API requests](http://localhost:4300/api/menu) to Spring Boot. |
| Backend | Spring Boot handles sign-in, checkout, order tracking and emails. |
| PostgreSQL | Flyway loads 26 menu items. A Docker volume keeps your data between runs. |
| Mailpit | Captures welcome emails and order receipts for local testing. |
| Kafka | Runs a message broker at `kafka:9092` for [order events](#kafka-order-events). |

Run `docker compose ps` to check all five services or `docker compose logs --tail=50 backend` to troubleshoot startup. After pulling code changes, repeat the build command above.

To stop the stack, run the following from the same folder. The database stays saved. Mailpit messages and Kafka test data are temporary.

```bash
docker compose down
```

Only the website and inbox are published on your computer. The database uses a local demo password. To use your own, set `RESTAURANT_DB_PASSWORD` before the first start and use the same value on later starts.

### Manual setup

The manual setup works without Docker or Kafka. Use JDK 21, PostgreSQL, Node.js 22.20 and npm 10. The repository includes the Maven wrapper and Angular CLI dependency. Keep each service running in its own terminal.

1. Follow the [backend setup](backend/README.md) to create the databases, start Mailpit and run Spring Boot.
2. Follow the [frontend setup](frontend/README.md) to install dependencies and start Angular.
3. Open the [ordering app](http://localhost:4200) and try the [checkout tests](docs/testing.md). Guest emails appear in the [Mailpit inbox](http://localhost:8025).

## Kafka order events

With Docker Compose, Spring Boot saves each order change in PostgreSQL first. After the transaction commits, a background producer sends the change to the `order-events` topic. A separate consumer saves the change in PostgreSQL so the [Order Activity API](docs/api-endpoints.md#order-activity) can show the order’s history. Checkout and confirmation emails work independently of Kafka.

Open **Track order** from your account or use the private link in a guest receipt. The activity feed shows the newest changes first. While the page stays open, Angular checks for updates every 30 seconds and briefly announces new events.

```mermaid
flowchart TD
    Customer[Customer places an order] --> UI[Angular frontend]
    UI --> API[Spring Boot API]
    API -->|Saves order| DB[(PostgreSQL)]
    API -->|After commit| Producer[Kafka producer]
    Producer --> Topic[Kafka topic: order-events]
    Topic --> Consumer[Kafka consumer]
    Consumer --> Logs[Backend logs]
    Consumer --> History[(PostgreSQL order_activity)]
    History --> Activity[Order Activity API]
    Activity --> Feed[Angular order activity feed]
    Feed --> Notifications[In-app notifications]
```

For example, if a customer adds fries to order #42, the producer sends an `ORDER_UPDATED` event for that order. The message includes the event ID, order ID, action and time. Email addresses and private tracking links stay out of Kafka.

See the [order event guide](docs/order-events.md) for the topic check, sample JSON and all three event types.

## How it fits together

Angular, TypeScript and RxJS handle the pages, cart and API calls. The Java backend uses Spring Boot, Spring Security and Spring Data JPA. Flyway creates the PostgreSQL tables and loads 26 sample menu items. Mailpit captures welcome emails and order receipts locally for testing.

| Guide | What it covers |
| --- | --- |
| [Architecture](docs/architecture.md) | How an order moves through the app |
| [Database](docs/database/README.md) | Tables, relationships and sample data |
| [API endpoints](docs/api-endpoints.md) | Requests, responses and access rules |
| [Testing](docs/testing.md) | Automated checks and both checkout paths |
| [Contributing](CONTRIBUTING.md) | How our four-person team uses issues, branches and pull requests |

## Team Contributions

All four team members contributed to frontend and backend development, testing and project collaboration.

| Team Member | Contributions |
|-------------|---------------|
| Diego Medina | Project setup, database entities and services, homepage, cart functionality, checkout, API integration and testing. |
| Meetkumar Patel | Database schema, Flyway migrations, navigation, account management, order history, editing, cancellation and tracking. |
| Jonathan Qu | Angular routing, TypeScript models, login and registration pages, authentication APIs and Spring Security. |
| Bryan Fung | Menu API, category filtering, menu page integration, shopping cart layout and empty cart styling. |
