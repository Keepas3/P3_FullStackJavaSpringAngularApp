# Testing the ordering app

## Docker Compose check

After [starting Docker Compose](../README.md#run-it-locally), run these commands from the project folder.

```bash
docker compose ps
docker compose exec postgres psql -U restaurant_app -d restaurant -c "SELECT count(*) FROM menu_items;"
docker compose exec kafka /opt/kafka/bin/kafka-topics.sh --bootstrap-server kafka:9092 --list
```

Expect five healthy services and 26 menu items on a new database. Look for `order-events` in the topic list. The [order event guide](order-events.md) explains the format. Try both checkout paths below. Refresh a tracking link to check that it still opens. To check persistence, run `docker compose down`, then `docker compose up -d --wait` and sign back in to see your orders.

## Automated checks

### Frontend

After [installing the frontend dependencies](../frontend/README.md), open Git Bash and run these commands. The tests use simulated API responses, so you can run them with Spring Boot stopped.

```bash
cd ~/Desktop/P3_FullStackJavaSpringAngularApp/frontend
npm test -- --watch=false
npm run build
```

Check that all tests pass and the production build finishes without errors. The tests cover the menu, cart, checkout, form validation and access to customer pages.

### Backend

Start PostgreSQL and follow steps 1 and 3 of the [backend setup](../backend/README.md). In that terminal, stop Spring Boot with Ctrl+C if it is running. Use the test database for this command only.

```bash
cd ~/Desktop/P3_FullStackJavaSpringAngularApp/backend
SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5432/restaurant_test' ./mvnw verify
```

Look for `BUILD SUCCESS` with no failures or errors. Maven checks the API, sign-in, access rules, totals and database relationships. The next normal startup still uses `restaurant`.

## Try the app

With Docker, use the [app](http://localhost:4300) and [inbox](http://localhost:8125). For the manual setup, start [Mailpit and Spring Boot](../backend/README.md), then [Angular](../frontend/README.md). Use the [local app](http://localhost:4200) and [local inbox](http://127.0.0.1:8025). Use sample addresses for these checks.

### Guest checkout and tracking

1. Open the app while signed out. Start with an empty cart.
2. Add one Double Cheeseburger and two French Fries. With the sample prices, the total should be **$16.99**. Refresh and check that the cart still has all three items.
3. Choose **Continue as guest**. Try an invalid email first and check for a message beside the field. Then enter `guest@example.com` and place the order.
4. Check the order number, total and estimated pickup time on the confirmation page. The cart count should return to zero.
5. Open the matching Mailpit inbox and find **Order #… confirmed** for that order number. Open the tracking link in a private browser window. It should show the same order, items and total without asking you to sign in.

6. While the order is pending, choose **Cancel order**, then **Keep order**. Confirm it stays pending. Choose **Cancel order** again, then **Yes, cancel order**. Reload the link and verify the cancelled status and absence of pickup instructions.

If the email is missing, check that Mailpit was listening on port `1025` when you placed the order. Check the backend log before placing another order. A saved order can still exist if email delivery fails.

### Registered checkout

1. Choose **Sign in** and create an account with a new sample email. Check Mailpit for the welcome message. Refresh and check that the navbar still shows **Account**.
2. Add an item to the cart, choose **Account checkout** and place the order. Match the confirmation number to the order under **Account** and the receipt in Mailpit.
3. Edit a pending order, change a quantity and save. Check the success message and updated total in order history.
4. Choose **Cancel order** on a pending order. Confirm and check that it moves to previous orders.
5. Sign out and open `/account` directly. You should land on the sign-in page. Guest checkout at `/guest-checkout` should still be accessible.

6. Add another item and try guest checkout with your registered email. Check that the sign-in prompt appears, the cart stays intact and no new receipt arrives.

For phone, tablet and desktop checks, see the [responsive testing guide](responsive-testing.md).
