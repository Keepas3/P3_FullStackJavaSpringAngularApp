# Restaurant ordering API

Use Java 21 and the included Maven wrapper. Each teammate runs their own PostgreSQL database. This setup checks connectivity only. Hibernate will leave the schema unchanged.

## 1. Create local databases

Open SQL Shell (psql) as your local PostgreSQL administrator and connect to the default `postgres` database. Run these commands once. The password prompt keeps the password out of the SQL history.

```sql
CREATE ROLE restaurant_app LOGIN;
\password restaurant_app
CREATE DATABASE restaurant OWNER restaurant_app;
CREATE DATABASE restaurant_test OWNER restaurant_app;
```

If you already have a local role and databases, use their names in the settings below.

## 2. Configure your terminal

From the repository root in Git Bash, run the following in each new terminal session. The password stays in the current shell and its child processes.

```bash
cd backend
export SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5432/restaurant'
export SPRING_DATASOURCE_USERNAME='restaurant_app'
read -rsp 'Local PostgreSQL password: ' SPRING_DATASOURCE_PASSWORD
echo
export SPRING_DATASOURCE_PASSWORD
```

The URL and username above are the defaults. Change the host, port, database or username if your setup differs. Keep passwords out of Git and project files.

## 3. Verify the connection

Use the test database for this command only. Adjust its URL if your server uses a different host or port.

```bash
SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5432/restaurant_test' ./mvnw verify
```

Look for a PostgreSQL connection in the Hikari log and `BUILD SUCCESS`. If the connection fails, check the PostgreSQL service, port, database name and credentials.

## 4. Start Spring Boot

```bash
./mvnw spring-boot:run
```

Spring Boot uses the development database again. Spring Security uses its default login until the authentication work is merged. Stop with Ctrl+C. To compile without PostgreSQL, run `./mvnw test-compile`.
