# PayRoute Architecture

PayRoute is built using Node.js, Express, Prisma, PostgreSQL, Redis, and BullMQ.

## Core Components

1. **Payment Orchestrator**: The central brain. Takes payment requests, handles idempotency, evaluates routing rules, and executes providers in sequence until success or exhaustion.
2. **Routing Engine**: Implements the Strategy Pattern (`PriorityRoutingStrategy`, `HealthAwareRoutingStrategy`) to select the best provider sequence.
3. **Circuit Breaker**: Protects downstream providers. Monitors failures using Redis and trips to `OPEN` to prevent cascading failures.
4. **Idempotency Service**: Prevents duplicate transactions using Redis distributed locks and a PostgreSQL unique constraint.
5. **Background Workers (BullMQ)**:
   - **PaymentRetryWorker**: Retries temporary failures (timeouts, 5xx) with exponential backoff.
   - **ReconciliationWorker**: Queries stuck `PROCESSING` payments and updates them based on upstream provider state.
   - **WebhookWorker**: Reliably processes provider webhooks, verifies signatures, and updates state asynchronously.

## System Diagram (Mermaid)

```mermaid
graph TD;
    Client-->|API Request| API_Gateway
    API_Gateway-->RateLimiter
    RateLimiter-->AuthMiddleware
    AuthMiddleware-->IdempotencyCheck
    IdempotencyCheck-->PaymentOrchestrator
    PaymentOrchestrator-->RoutingEngine
    PaymentOrchestrator-->CircuitBreaker
    CircuitBreaker-->ProviderMock
    ProviderMock-->|Failure| PaymentRetryQueue
    PaymentRetryQueue-->BullMQ_Worker
    Webhook-->WebhookQueue
    WebhookQueue-->BullMQ_Worker
```
