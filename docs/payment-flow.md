# Payment Flow

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Orchestrator
    participant RoutingEngine
    participant Provider1
    participant Provider2
    
    Client->>API: POST /payments (Idempotency-Key)
    API->>Orchestrator: processPayment()
    
    Orchestrator->>Orchestrator: Check Idempotency
    
    Orchestrator->>RoutingEngine: getEligibleProviders()
    RoutingEngine-->>Orchestrator: [Provider1, Provider2]
    
    Orchestrator->>Provider1: processPayment()
    Provider1-->>Orchestrator: TIMEOUT (Failure)
    
    Orchestrator->>Orchestrator: Log Attempt (Failed)
    
    Note over Orchestrator: Fallback Triggered
    
    Orchestrator->>Provider2: processPayment()
    Provider2-->>Orchestrator: SUCCESS
    
    Orchestrator->>Orchestrator: Log Attempt (Success)
    Orchestrator->>Orchestrator: Update Payment Status (SUCCESS)
    
    Orchestrator-->>API: Result
    API-->>Client: 200 OK (Payment Details)
```
