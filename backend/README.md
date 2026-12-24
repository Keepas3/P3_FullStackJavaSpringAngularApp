# Restaurant ordering API

This Spring Boot starter targets Java 21. Use the included Maven wrapper from the backend folder. On Windows PowerShell, use `.\mvnw.cmd` in place of `./mvnw`.

Compile the application and test sources without a database.

```bash
./mvnw test-compile
```

To run the application or its context test, point Spring Boot at a local PostgreSQL database. Use a separate test database for automated tests. Issue #3 covers shared database setup.

| Environment variable | Value |
| --- | --- |
| `SPRING_DATASOURCE_URL` | JDBC address such as `jdbc:postgresql://localhost:5432/restaurant` |
| `SPRING_DATASOURCE_USERNAME` | Local database username |
| `SPRING_DATASOURCE_PASSWORD` | Local database password |

Keep credentials outside the repository. Once configured, run `./mvnw verify` to test and package the application or `./mvnw spring-boot:run` to start it. Spring Security uses its default login until the team implements authentication.
