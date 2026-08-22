# PayRoute

PayRoute is a production-style payment orchestration platform. It abstracts multiple payment gateways (providers) behind a unified API, offering intelligent routing, fallbacks, idempotency, and automated retries.

## Features
- **Intelligent Routing**: Priority-based and health-aware payment routing.
- **Resilience**: Automated retries and fallback to alternative providers when timeouts or 5xx errors occur.
- **Idempotency**: Prevents duplicate payments using `Idempotency-Key`.
- **Mock Providers**: Includes PayFast, StripeMock, and RazorpayMock simulations with realistic latency and error codes.
- **Webhooks**: Provider-agnostic webhook normalization.
- **Developer Sandbox**: Simulate various payment scenarios directly from the dashboard.

## Tech Stack
- **Backend**: Node.js, Express, TypeScript, Prisma (SQLite for local dev).
- **Frontend**: React, Vite, Tailwind CSS, Recharts.

## Architecture
See `docs/architecture.md` for a detailed breakdown of the system.

## Local Setup
1. Clone the repository.
2. Install dependencies:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
3. Setup the database and seed it:
   ```bash
   cd server
   npx prisma db push
   npx tsx prisma/seed.ts
   ```
4. Start the backend:
   ```bash
   npm run dev
   ```
5. Start the frontend:
   ```bash
   cd ../client
   npm run dev
   ```
6. Open `http://localhost:5173` and login with `demo@payroute.com` / `password123`.

## Docker Setup
_Note: Use the included docker-compose.yml to run PostgreSQL if your environment supports Docker._

## Example API Requests

**Create Payment**
```http
POST /api/v1/payments
Authorization: Bearer sk_test_...
Idempotency-Key: req_12345

{
  "amount": 1499,
  "currency": "USD",
  "paymentMethod": {
    "type": "card",
    "token": "tok_test_success"
  }
}
```
