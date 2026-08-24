import client from 'prom-client';

// Create a Registry
export const register = new client.Registry();

// Add default metrics
client.collectDefaultMetrics({ register });

// Custom metrics
export const paymentsTotal = new client.Counter({
  name: 'payments_total',
  help: 'Total number of payments processed',
  labelNames: ['status', 'providerId'],
  registers: [register],
});

export const paymentLatency = new client.Histogram({
  name: 'payment_latency_seconds',
  help: 'Latency of payment processing',
  labelNames: ['providerId'],
  buckets: [0.1, 0.5, 1, 2, 5],
  registers: [register],
});
