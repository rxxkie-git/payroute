import { PrismaClient, Role, MerchantStatus, PaymentStatus, AttemptStatus, ProviderHealth } from '@prisma/client';
import bcrypt from 'bcrypt';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding data...');

  // 1. Providers
  const providersData = [
    { name: 'PayFast', code: 'PAYFAST', priority: 1, successRate: 98.4, averageLatency: 320, healthStatus: ProviderHealth.HEALTHY },
    { name: 'StripeMock', code: 'STRIPEMOCK', priority: 2, successRate: 99.9, averageLatency: 210, healthStatus: ProviderHealth.HEALTHY },
    { name: 'RazorpayMock', code: 'RAZORPAYMOCK', priority: 3, successRate: 97.5, averageLatency: 450, healthStatus: ProviderHealth.HEALTHY }
  ];

  for (const p of providersData) {
    await prisma.paymentProvider.upsert({
      where: { code: p.code },
      update: {},
      create: p
    });
  }

  // 2. Merchant & User
  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  const email = 'demo@payroute.com';
  
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    console.log('Seed data already exists');
    return;
  }

  const user = await prisma.user.create({
    data: {
      name: 'Demo Merchant',
      email,
      passwordHash,
      role: Role.MERCHANT
    }
  });

  const merchant = await prisma.merchant.create({
    data: {
      name: 'Demo Business',
      email,
      webhookSecret: 'whsec_' + crypto.randomBytes(24).toString('hex'),
      status: MerchantStatus.ACTIVE
    }
  });

  const rawKey = 'sk_test_' + crypto.randomBytes(24).toString('hex');
  const keyHash = crypto.createHash('sha256').update(rawKey).digest('hex');
  const hint = rawKey.substring(0, 12) + '...';

  await prisma.aPIKey.create({
    data: {
      merchantId: merchant.id,
      keyHash,
      hint,
    }
  });

  // 3. Routing Rules
  const providers = await prisma.paymentProvider.findMany();
  for (let i = 0; i < providers.length; i++) {
    await prisma.routingRule.create({
      data: {
        merchantId: merchant.id,
        providerId: providers[i].code,
        priority: i + 1,
        enabled: true
      }
    });
  }

  // 4. Sample Payments
  const statuses = [PaymentStatus.SUCCESS, PaymentStatus.SUCCESS, PaymentStatus.SUCCESS, PaymentStatus.FAILED, PaymentStatus.DECLINED, PaymentStatus.REFUNDED];
  for (let i = 0; i < 50; i++) {
    const status = statuses[Math.floor(Math.random() * statuses.length)];
    const provider = providers[Math.floor(Math.random() * providers.length)];
    const amount = Math.floor(Math.random() * 10000) + 500;

    const payment = await prisma.payment.create({
      data: {
        merchantId: merchant.id,
        amount,
        currency: 'USD',
        status,
        providerId: provider.code,
        providerTransactionId: status === PaymentStatus.SUCCESS || status === PaymentStatus.REFUNDED ? `txn_${provider.code}_${i}` : null,
        idempotencyKey: `idem_${crypto.randomBytes(8).toString('hex')}`
      }
    });

    let attemptStatus: AttemptStatus;
    if (status === PaymentStatus.SUCCESS || status === PaymentStatus.REFUNDED) attemptStatus = AttemptStatus.SUCCESS;
    else if (status === PaymentStatus.DECLINED) attemptStatus = AttemptStatus.DECLINED;
    else attemptStatus = AttemptStatus.FAILED;

    // Create attempt
    await prisma.paymentAttempt.create({
      data: {
        paymentId: payment.id,
        providerId: provider.code,
        attemptNumber: 1,
        status: attemptStatus,
        responseCode: attemptStatus === AttemptStatus.SUCCESS ? 'APPROVED' : 'ERROR',
        latency: Math.floor(Math.random() * 500) + 100,
        completedAt: new Date()
      }
    });

    // If refunded
    if (status === PaymentStatus.REFUNDED) {
      await prisma.refund.create({
        data: {
          paymentId: payment.id,
          amount,
          status: 'SUCCESS',
          providerRefundId: `ref_${provider.code}_${i}`
        }
      });
    }
  }

  console.log(`Seeding complete. Use ${email} / password123 to login.`);
  console.log(`Demo API Key (save this): ${rawKey}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
