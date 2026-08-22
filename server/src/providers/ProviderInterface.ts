export interface PaymentRequest {
  paymentId: string;
  amount: number;
  currency: string;
  customer?: any;
  paymentMethod?: any;
  metadata?: any;
}

export interface PaymentResponse {
  success: boolean;
  providerTransactionId?: string;
  status: 'SUCCESS' | 'FAILED' | 'DECLINED' | 'TIMEOUT';
  responseCode?: string;
  responseMessage?: string;
}

export interface RefundRequest {
  paymentId: string;
  providerTransactionId: string;
  amount: number;
}

export interface RefundResponse {
  success: boolean;
  providerRefundId?: string;
  status: 'SUCCESS' | 'FAILED';
  responseMessage?: string;
}

export interface PaymentProvider {
  name: string;
  code: string;
  processPayment(request: PaymentRequest): Promise<PaymentResponse>;
  refundPayment(request: RefundRequest): Promise<RefundResponse>;
  getPaymentStatus(providerTransactionId: string): Promise<PaymentResponse>;
}
