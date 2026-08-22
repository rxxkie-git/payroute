# Architecture

PayRoute uses a standard layered architecture with a modular monolith approach on the backend.

## Components
1. **API Layer (`/routes`, `/controllers`)**: Handles HTTP requests, validation, and serialization.
2. **Business Logic (`/services`)**: Contains domain logic (Auth, Webhooks, Refunds).
3. **Orchestrator (`/orchestrator`)**: The core engine. It manages the payment state machine, interacts with the RoutingEngine, and executes the fallback loop.
4. **Provider Abstraction (`/providers`)**: All payment gateways implement `PaymentProvider`. This allows the Orchestrator to treat all providers generically.
5. **Data Layer (`/config/prisma`)**: Prisma ORM managing entities.

## Idempotency
Implemented at the Orchestrator level. A composite unique index on `(merchantId, idempotencyKey)` ensures database-level safety against race conditions.

## Retry and Fallback
If a provider returns a temporary error (Timeout, Network Error, 5xx), the orchestrator catches it, records the failed `PaymentAttempt`, and continues to the next eligible provider in the routing plan. Permanent errors (e.g., Card Declined) break the loop immediately.
