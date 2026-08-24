# PayRoute

PayRoute is a production-grade payment orchestration platform. It abstracts multiple payment gateways behind a unified API, offering intelligent routing, fallbacks, idempotency, and automated retries.

## Features
- **Smart Provider Routing**: Priority-based and health-aware routing strategies.
- **Resilience**: Automated retries with exponential backoff and circuit breakers protecting providers.
- **Concurrency-Safe Idempotency**: Prevents duplicate payments using Redis locks and PostgreSQL constraints.
- **Reconciliation**: Background workers to detect and correct uncertain `PROCESSING` payments.
- **Webhooks**: Provider-agnostic webhook normalization, deduplication, and signature verification via background queues.
- **Observability**: Prometheus metrics endpoint, Pino structured logging, and audit logs.
- **Security**: Redis-backed rate limiting, Helmet, hashed API keys.

## Tech Stack
- **Backend**: Node.js, Express, TypeScript, Prisma, PostgreSQL, Redis, BullMQ.
- **Frontend**: React, Vite, Tailwind CSS, Recharts.

## Architecture
See `docs/architecture.md` for a detailed breakdown of the system.

## Local Setup
The entire application is completely containerized. All you need is **Docker Desktop** installed and running on your machine.

1. Clone the repository and open your terminal.
2. Run the full stack using Docker Compose:
   ```bash
   docker compose up -d --build
   ```
3. Docker will automatically:
   - Start PostgreSQL and Redis.
   - Build the backend and frontend.
   - Run database migrations and populate seed data.
4. Open `http://localhost:5173` in your browser.
5. Login with `demo@payroute.com` and `password123`.

## CI/CD
GitHub Actions workflow validates linting, typescript compilation, and executes tests on PRs and pushes to main branch.
