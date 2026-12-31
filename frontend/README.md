# Restaurant ordering frontend

Use Node.js 22.20 and npm 10. Start [Spring Boot and Mailpit](../backend/README.md) first so you can load the menu and test guest checkout.

In a new Git Bash window, run the following commands. Adjust the path if you cloned the project elsewhere.

```bash
cd ~/Desktop/P3_FullStackJavaSpringAngularApp/frontend
npm ci
npm start
```

Run `npm ci` on the first setup and after dependency changes. On later starts, run `npm start` from the same folder.

Open [the app](http://localhost:4200). Angular uses the [development proxy](proxy.conf.json) to forward `/api` requests to Spring Boot on port `8080`. If the menu fails to load, check [the menu API](http://localhost:8080/api/menu) first.

Use port `4200` so the links in guest emails open the app. If you need a different port, set `APP_FRONTEND_URL` to the matching address in the backend terminal before starting Spring Boot.

See [Testing](../docs/testing.md) for the frontend tests, production build and checkout walkthrough.
