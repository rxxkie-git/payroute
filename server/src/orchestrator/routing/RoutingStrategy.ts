import { PaymentProvider } from '@prisma/client';

export interface RoutingStrategy {
  route(providers: PaymentProvider[], rules: any[]): PaymentProvider[];
}
