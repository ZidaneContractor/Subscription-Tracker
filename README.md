# Personal Subscription & Bill Manager

A simple full-stack app for tracking recurring subscriptions, renewal dates, and spending.

## Project structure

```text
backend/
  middleware/
    authMiddleware.js
  models/
    Subscription.js
    User.js
  routes/
    authRoutes.js
    subscriptionRoutes.js
  .env.example
  package.json
  server.js
frontend/
  src/
    components/
      ProtectedRoute.jsx
    pages/
      Dashboard.jsx
      Login.jsx
      Register.jsx
    App.css
    App.jsx
    main.jsx
  index.html
  package.json
  vite.config.js
```

## Run locally

1. Install and start MongoDB locally. The backend connects to `mongodb://127.0.0.1:27017/subscriptionDB` by default.
2. In a terminal, install backend packages and start the API:

   ```sh
   cd backend
   npm install
   npm run dev
   ```

   The API runs at `http://localhost:5000`. Copy `.env.example` to `.env` to override the defaults.
3. In a second terminal, install frontend packages and start Vite:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

4. Open the Vite URL shown in the terminal (normally `http://localhost:5173`), create an account, and sign in.

Set `VITE_API_URL` in a frontend `.env` file if the API is hosted somewhere other than `http://localhost:5000/api`.
