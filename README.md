# Restaurant Ordering App

## Project Overview

Our project is an online restaurant ordering application that allows customers to browse a menu, add items to their cart, and place orders for pickup.

Customers can create an account or check out as a guest using their email address. Registered customers can manage their accounts, view previous orders, and edit or cancel eligible orders. Guests can track their orders through a unique link sent to their email.

## Features

- User registration and login
- Guest checkout using email
- Browse menu items and filter by category
- Add, update, and remove items from the cart
- View order totals
- Place and track orders
- View order history
- Edit or cancel eligible orders
- Manage account information

## Technologies Used

### Frontend

- Angular
- TypeScript
- HTML
- CSS
- RxJS

### Backend

- Java
- Spring Boot
- Spring Security
- Spring Data JPA
- Maven

### Database

- PostgreSQL

### Version Control

- Git
- GitHub

## Application Pages

| Page | Description |
|------|-------------|
| Home | Displays the restaurant, navigation, and featured menu items |
| Menu | Allows customers to browse and filter food items |
| Cart | Allows customers to review items and update quantities |
| Login/Register | Allows customers to create an account or sign in |
| Account | Allows customers to manage their information and orders |
| Guest Checkout | Allows customers to place an order using their email |

## Database

The application will use four main tables.

- Users – Stores registered customer information.
- Menu Items – Stores food names, descriptions, prices, and categories.
- Orders – Stores order information for registered customers and guests.
- Order Items – Connects orders to menu items and stores quantities and prices.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/register | Register a user |
| POST | /api/login | Log in |
| POST | /api/logout | Log out |
| GET | /api/account | View account information |
| PUT | /api/account | Update account information |
| GET | /api/menu | Retrieve menu items |
| POST | /api/orders | Place an order |
| POST | /api/orders/guest | Place a guest order |
| GET | /api/orders | View order history |
| GET | /api/orders/{id} | View order details |
| GET | /api/orders/track/{token} | Track a guest order |
| PUT | /api/orders/{id} | Edit an order |
| DELETE | /api/orders/{id} | Cancel an order |

## Team Collaboration

All four team members contribute to frontend and backend development. We use GitHub Issues and Milestones to organize tasks. Each person claims an issue, creates a feature branch and submits a pull request for review.

Please read the [Contributing Guidelines](CONTRIBUTING.md) before starting a task.

## Stretch Goal

### Apache Kafka

Once the core application is complete, we plan to explore Apache Kafka to process order events, display recent order activity, and provide customers with notifications when their orders change.

## Project Status

Currently in development.
