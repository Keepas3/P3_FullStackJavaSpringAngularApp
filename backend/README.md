# Restaurant ordering API

Use JDK 21 and a running PostgreSQL server. The commands below assume the project is on your Desktop. Change the folder path if you cloned it elsewhere.

## 1. Create the databases once

Open SQL Shell (psql), connect to the default `postgres` database as your local PostgreSQL administrator and run each line separately. At the password prompt, choose a password for `restaurant_app`.

```sql
CREATE ROLE restaurant_app LOGIN;
\password restaurant_app
CREATE DATABASE restaurant OWNER restaurant_app;
CREATE DATABASE restaurant_test OWNER restaurant_app;
```

Skip any role or database you already created. Use `restaurant` for the app and `restaurant_test` for automated tests. Flyway creates the tables and loads the menu automatically on first use.

## 2. Start Mailpit for welcome emails and receipts

On Windows, download the matching ZIP from [Mailpit releases](https://github.com/axllent/mailpit/releases) and extract `mailpit.exe` into `~/Tools/Mailpit`. In a separate Git Bash window, run the following command.

```bash
cd ~/Tools/Mailpit
./mailpit.exe --listen 127.0.0.1:8025 --smtp 127.0.0.1:1025
```

Leave this window open. Spring Boot sends welcome emails and order receipts to SMTP port `1025`. Open the [local inbox](http://127.0.0.1:8025) to read them. The messages stay on your computer. See the [Mailpit installation guide](https://mailpit.axllent.org/docs/install/) for other operating systems.

## 3. Configure Spring Boot

In a new Git Bash window, run this block whenever you start a backend session. Enter the password you chose for `restaurant_app`. It stays in this terminal and its child processes.

```bash
cd ~/Desktop/P3_FullStackJavaSpringAngularApp/backend
export SPRING_DATASOURCE_URL='jdbc:postgresql://localhost:5432/restaurant'
export SPRING_DATASOURCE_USERNAME='restaurant_app'
read -rsp 'Password for restaurant_app: ' SPRING_DATASOURCE_PASSWORD
echo
export SPRING_DATASOURCE_PASSWORD
```

Adjust the host, port or role if your setup differs. Keep passwords out of Git and project files.

## 4. Run the API

```bash
./mvnw spring-boot:run
```

Open [the menu API](http://localhost:8080/api/menu). A fresh database should return 26 items. If the connection fails, check that PostgreSQL is running and that the role, password and database name match step 1.

Start the [Angular frontend](../frontend/README.md) in another terminal. Use Ctrl+C to stop each service. See [Testing](../docs/testing.md) to run Maven against the test database.

## Email validation

Registration, profile changes and guest orders check the domain ending against an offline [IANA list](https://data.iana.org/TLD/tlds-alpha-by-domain.txt). Refresh `src/main/resources/tlds.txt` from that source when new endings are needed. This checks the address format and domain ending only.
