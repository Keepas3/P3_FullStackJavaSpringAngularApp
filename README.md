# Restaurant Ordering App

Customers can order ahead for pickup and pay at the counter. They can check out with just an email address or sign in to manage their orders.

## What customers can do

- Browse featured favorites and a combo on the home page, or filter the full menu by category.
- Change quantities, remove items and undo a cleared cart. The cart stays saved after a refresh.
- Review the total and place a pickup order. Spring Boot calculates the final total using menu prices from PostgreSQL.
- Check out as a guest with an email address and open a private tracking link from the receipt. If you already have an account, sign in to keep the order in your history.
- Create an account, get a welcome email and manage your profile. You can track orders from your receipts and edit or cancel pending orders.

## Run it locally

Use Git Bash with Git, JDK 21, PostgreSQL, Node.js 22.20 and npm 10. The repository includes the Maven wrapper and Angular CLI dependency.

```bash
cd ~/Desktop
git clone https://github.com/Keepas3/P3_FullStackJavaSpringAngularApp.git
cd P3_FullStackJavaSpringAngularApp
```

If you already have the project, open your existing folder. Keep each service running in its own terminal.

1. Follow the [backend setup](backend/README.md) to create the databases, start Mailpit and run Spring Boot.
2. Follow the [frontend setup](frontend/README.md) to install dependencies and start Angular.
3. Open the [ordering app](http://localhost:4200) and try the [checkout tests](docs/testing.md). Guest emails appear in the [Mailpit inbox](http://localhost:8025).

## How it fits together

Angular, TypeScript and RxJS handle the pages, cart and API calls. The Java backend uses Spring Boot, Spring Security and Spring Data JPA. Flyway creates the PostgreSQL tables and loads 26 sample menu items. Mailpit captures welcome emails and order receipts locally for testing.

| Guide | What it covers |
| --- | --- |
| [Architecture](docs/architecture.md) | How an order moves through the app |
| [Database](docs/database/README.md) | Tables, relationships and sample data |
| [API endpoints](docs/api-endpoints.md) | Requests, responses and access rules |
| [Testing](docs/testing.md) | Automated checks and both checkout paths |
| [Contributing](CONTRIBUTING.md) | How our four-person team uses issues, branches and pull requests |

Apache Kafka is a stretch goal. You can run the full local setup without it.

## Team Contributions

All four team members contributed to frontend and backend development, testing and project collaboration.

| Team Member | Contributions |
|-------------|---------------|
| Diego Medina | Project setup, database entities and services, homepage, cart functionality, checkout, API integration and testing. |
| Meetkumar Patel | Database schema, Flyway migrations, navigation, account management, order history, editing, cancellation and tracking. |
| Jonathan Qu | Angular routing, TypeScript models, login and registration pages, authentication APIs and Spring Security. |
| Bryan Fung | Menu API, category filtering, menu page integration, shopping cart layout and empty cart styling. |
