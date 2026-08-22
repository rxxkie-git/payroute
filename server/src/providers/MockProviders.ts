import { PaymentProvider, PaymentRequest, PaymentResponse, RefundRequest, RefundResponse } from './ProviderInterface';
import crypto from 'crypto';

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const simulateOutcome = async (token: string, providerName: string): Promise<PaymentResponse> => {
  const transactionId = `txn_${providerName.toLowerCase()}_` + crypto.randomBytes(8).toString('hex');
  
  if (token === 'tok_test_timeout') {
    await sleep(2500); // simulate timeout
    return {
      success: false,
      status: 'TIMEOUT',
      responseCode: 'PROVIDER_TIMEOUT',
      responseMessage: 'Provider took too long to respond'
    };
  }
  
  if (token === 'tok_test_decline') {
    await sleep(400);
    return {
      success: false,
      status: 'DECLINED',
      responseCode: 'CARD_DECLINED',
      responseMessage: 'Card was declined by issuing bank'
    };
  }
  
  if (token === 'tok_test_error') {
    await sleep(300);
    return {
      success: false,
      status: 'FAILED',
      responseCode: 'SERVER_ERROR',
      responseMessage: 'Internal Provider Error'
    };
  }

  // default to success
  await sleep(500);
  return {
    success: true,
    status: 'SUCCESS',
    providerTransactionId: transactionId,
    responseCode: 'APPROVED',
    responseMessage: 'Payment approved'
  };
};

export class PayFastProvider implements PaymentProvider {
  name = 'PayFast';
  code = 'PAYFAST';

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    const token = request.paymentMethod?.token || 'tok_test_success';
    return simulateOutcome(token, this.code);
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    await sleep(300);
    return {
      success: true,
      status: 'SUCCESS',
      providerRefundId: `ref_${this.code.toLowerCase()}_` + crypto.randomBytes(8).toString('hex')
    };
  }

  async getPaymentStatus(providerTransactionId: string): Promise<PaymentResponse> {
    return { success: true, status: 'SUCCESS' };
  }
}

export class StripeMockProvider implements PaymentProvider {
  name = 'StripeMock';
  code = 'STRIPEMOCK';

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    const token = request.paymentMethod?.token || 'tok_test_success';
    return simulateOutcome(token, this.code);
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    await sleep(300);
    return {
      success: true,
      status: 'SUCCESS',
      providerRefundId: `ref_${this.code.toLowerCase()}_` + crypto.randomBytes(8).toString('hex')
    };
  }

  async getPaymentStatus(providerTransactionId: string): Promise<PaymentResponse> {
    return { success: true, status: 'SUCCESS' };
  }
}

export class RazorpayMockProvider implements PaymentProvider {
  name = 'RazorpayMock';
  code = 'RAZORPAYMOCK';

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    const token = request.paymentMethod?.token || 'tok_test_success';
    return simulateOutcome(token, this.code);
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    await sleep(300);
    return {
      success: true,
      status: 'SUCCESS',
      providerRefundId: `ref_${this.code.toLowerCase()}_` + crypto.randomBytes(8).toString('hex')
    };
  }

  async getPaymentStatus(providerTransactionId: string): Promise<PaymentResponse> {
    return { success: true, status: 'SUCCESS' };
  }
}

export class ProviderRegistry {
  private providers: Map<string, PaymentProvider> = new Map();

  constructor() {
    this.register(new PayFastProvider());
    this.register(new StripeMockProvider());
    this.register(new RazorpayMockProvider());
  }

  register(provider: PaymentProvider) {
    this.providers.set(provider.code, provider);
  }

  getProvider(code: string): PaymentProvider {
    const provider = this.providers.get(code);
    if (!provider) {
      throw new Error(`Provider ${code} not found`);
    }
    return provider;
  }
}

export const providerRegistry = new ProviderRegistry();
