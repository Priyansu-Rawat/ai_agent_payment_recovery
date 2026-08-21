/**
 * RecoverAI - Synthetic Payment Dataset & Generator Engine
 * Simulates realistic failed payment transactions across cards, UPI, netbanking, and mandates.
 */

export const FAILURE_REASONS = {
  INSUFFICIENT_FUNDS: {
    code: 'INSUFFICIENT_FUNDS',
    label: 'Insufficient Funds',
    category: 'soft',
    baseRecoverability: 0.74,
    description: 'Account balance lower than transaction amount. Highly recoverable near salary cycles.',
    suggestedTiming: 'Payday / 1st of month or +48h',
    primaryChannel: 'WHATSAPP',
    icon: 'wallet'
  },
  EXPIRED_CARD: {
    code: 'EXPIRED_CARD',
    label: 'Card Expired / Replaced',
    category: 'hard',
    baseRecoverability: 0.68,
    description: 'Payment method expired. Requires customer to input updated expiry or new card.',
    suggestedTiming: 'Immediate customer dunning',
    primaryChannel: 'EMAIL_CARD_UPDATER',
    icon: 'credit-card'
  },
  BANK_SYSTEM_OUTAGE: {
    code: 'BANK_SYSTEM_OUTAGE',
    label: 'Bank Gateway Downtime',
    category: 'transient',
    baseRecoverability: 0.94,
    description: 'Issuer or acquiring bank downtime. High recovery via silent automated retry after outage clears.',
    suggestedTiming: 'Silent Auto-retry in +2 to +4 hours',
    primaryChannel: 'SILENT_AUTO_RETRY',
    icon: 'server-crash'
  },
  NETWORK_TIMEOUT: {
    code: 'NETWORK_TIMEOUT',
    label: 'Network / Gateway Timeout',
    category: 'transient',
    baseRecoverability: 0.91,
    description: 'Gateway communication timed out during 3DS handshake. Safe for immediate smart retry.',
    suggestedTiming: 'Immediate smart retry (+30m)',
    primaryChannel: 'SILENT_AUTO_RETRY',
    icon: 'wifi-off'
  },
  AUTHENTICATION_FAILED: {
    code: 'AUTHENTICATION_FAILED',
    label: '3DS OTP Authentication Abandoned',
    category: 'soft',
    baseRecoverability: 0.65,
    description: 'Customer abandoned OTP step or entered wrong OTP. One-click paylink recovers swiftly.',
    suggestedTiming: 'Instant WhatsApp / Push notification',
    primaryChannel: 'WHATSAPP_ONE_CLICK',
    icon: 'shield-alert'
  },
  DO_NOT_HONOR: {
    code: 'DO_NOT_HONOR',
    label: 'Issuer Decline (Do Not Honor)',
    category: 'soft',
    baseRecoverability: 0.52,
    description: 'Bank generic risk decline. Alternate payment method switch recommended.',
    suggestedTiming: 'Alternate payment method switch',
    primaryChannel: 'PAYMENT_METHOD_SWITCH',
    icon: 'alert-triangle'
  },
  LIMIT_EXCEEDED: {
    code: 'LIMIT_EXCEEDED',
    label: 'Daily / Transaction Limit Exceeded',
    category: 'soft',
    baseRecoverability: 0.78,
    description: 'Card daily transaction limit reached. Retry next day at 06:00 AM.',
    suggestedTiming: 'Next morning 06:00 AM',
    primaryChannel: 'SMS_NOTIFICATION',
    icon: 'lock'
  },
  HIGH_RISK_FRAUD_FLAG: {
    code: 'HIGH_RISK_FRAUD_FLAG',
    label: 'Card Risk Engine Flagged',
    category: 'hard',
    baseRecoverability: 0.22,
    description: 'Flagged by issuer anti-fraud engine. Requires verified 2FA retry or VIP concierge call.',
    suggestedTiming: 'Concierge Verification',
    primaryChannel: 'VIP_CONCIERGE',
    icon: 'shield-x'
  }
};

export const CUSTOMER_PERSONAS = [
  {
    name: 'Aarav Mehta',
    email: 'aarav.mehta@zenithcorp.io',
    phone: '+91 98201 44521',
    company: 'Zenith Corp',
    plan: 'Enterprise VIP',
    monthlyAmount: 2499,
    currency: 'INR',
    tenureMonths: 28,
    historicalPayments: 27,
    failedPaymentsPast: 1,
    ltv: 69972,
    bank: 'HDFC Bank',
    paymentMethod: 'HDFC Corporate Visa Card ending in 4109',
    cardBrand: 'Visa',
    last4: '4109',
    expiry: '08/26'
  },
  {
    name: 'Sophia Chen',
    email: 'sophia.c@nexusdynamics.com',
    phone: '+1 (415) 890-2134',
    company: 'Nexus Dynamics',
    plan: 'Enterprise Scale',
    monthlyAmount: 1899,
    currency: 'USD',
    tenureMonths: 19,
    historicalPayments: 19,
    failedPaymentsPast: 0,
    ltv: 36081,
    bank: 'Chase Bank',
    paymentMethod: 'Chase Sapphire Mastercard ending in 8832',
    cardBrand: 'Mastercard',
    last4: '8832',
    expiry: '07/26'
  },
  {
    name: 'Rohan Sharma',
    email: 'rohan@sharmadesigns.in',
    phone: '+91 97112 88492',
    company: 'Sharma Design Studio',
    plan: 'Growth Pro',
    monthlyAmount: 4999,
    currency: 'INR',
    tenureMonths: 14,
    historicalPayments: 13,
    failedPaymentsPast: 2,
    ltv: 69986,
    bank: 'ICICI Bank',
    paymentMethod: 'ICICI UPI AutoPay (rohan@okhdfcbank)',
    cardBrand: 'UPI',
    last4: 'UPI-771',
    expiry: 'N/A'
  },
  {
    name: 'Elena Rostova',
    email: 'elena@hypercloud.tech',
    phone: '+44 7700 900142',
    company: 'HyperCloud UK',
    plan: 'Business Pro',
    monthlyAmount: 850,
    currency: 'GBP',
    tenureMonths: 9,
    historicalPayments: 8,
    failedPaymentsPast: 1,
    ltv: 7650,
    bank: 'Barclays',
    paymentMethod: 'Barclays Debit Visa ending in 1928',
    cardBrand: 'Visa',
    last4: '1928',
    expiry: '09/27'
  },
  {
    name: 'Priya Venkatesh',
    email: 'priya.v@kavitafashions.com',
    phone: '+91 99403 77120',
    company: 'Kavita Fashions',
    plan: 'Starter Plus',
    monthlyAmount: 1499,
    currency: 'INR',
    tenureMonths: 6,
    historicalPayments: 5,
    failedPaymentsPast: 1,
    ltv: 8994,
    bank: 'State Bank of India',
    paymentMethod: 'SBI RuPay Platinum Card ending in 9021',
    cardBrand: 'RuPay',
    last4: '9021',
    expiry: '06/26'
  },
  {
    name: 'Marcus Vance',
    email: 'marcus@vanceanalytics.co',
    phone: '+1 (212) 555-0199',
    company: 'Vance Analytics',
    plan: 'Enterprise VIP',
    monthlyAmount: 3200,
    currency: 'USD',
    tenureMonths: 36,
    historicalPayments: 35,
    failedPaymentsPast: 2,
    ltv: 115200,
    bank: 'Silicon Valley Bank',
    paymentMethod: 'SVB Commercial Amex ending in 3004',
    cardBrand: 'Amex',
    last4: '3004',
    expiry: '11/26'
  },
  {
    name: 'Vikram Joshi',
    email: 'vikram@finscale.in',
    phone: '+91 98450 11982',
    company: 'FinScale India',
    plan: 'Growth Pro',
    monthlyAmount: 7999,
    currency: 'INR',
    tenureMonths: 11,
    historicalPayments: 10,
    failedPaymentsPast: 0,
    ltv: 87989,
    bank: 'Axis Bank',
    paymentMethod: 'Axis Bank Visa Signature ending in 5541',
    cardBrand: 'Visa',
    last4: '5541',
    expiry: '10/28'
  },
  {
    name: 'Camila Rodriguez',
    email: 'camila@solarsolutions.es',
    phone: '+34 612 345 678',
    company: 'Solar Solutions',
    plan: 'Business Pro',
    monthlyAmount: 720,
    currency: 'EUR',
    tenureMonths: 15,
    historicalPayments: 15,
    failedPaymentsPast: 0,
    ltv: 10800,
    bank: 'Santander',
    paymentMethod: 'Santander Business Debit ending in 6620',
    cardBrand: 'Visa',
    last4: '6620',
    expiry: '04/27'
  }
];

let transactionIdCounter = 1000;

export function generateSyntheticTransaction(override = {}) {
  transactionIdCounter += 1;
  const persona = override.persona || CUSTOMER_PERSONAS[Math.floor(Math.random() * CUSTOMER_PERSONAS.length)];
  const reasonKeys = Object.keys(FAILURE_REASONS);
  const randomReasonKey = override.reasonCode || reasonKeys[Math.floor(Math.random() * reasonKeys.length)];
  const failureReason = FAILURE_REASONS[randomReasonKey];

  const now = new Date();
  const minutesAgo = override.minutesAgo !== undefined ? override.minutesAgo : Math.floor(Math.random() * 120);
  const failedAt = new Date(now.getTime() - minutesAgo * 60 * 1000);

  const txId = `TXN-REC-${now.getFullYear()}-${transactionIdCounter}`;

  return {
    id: txId,
    customer: {
      name: persona.name,
      email: persona.email,
      phone: persona.phone,
      company: persona.company,
      plan: persona.plan,
      tenureMonths: persona.tenureMonths,
      historicalPayments: persona.historicalPayments,
      failedPaymentsPast: persona.failedPaymentsPast,
      ltv: persona.ltv
    },
    payment: {
      amount: override.amount || persona.monthlyAmount,
      currency: override.currency || persona.currency,
      method: persona.paymentMethod,
      cardBrand: persona.cardBrand,
      last4: persona.last4,
      bank: persona.bank,
      expiry: persona.expiry,
      gatewayInvoiceId: `inv_sim_${Math.random().toString(36).substring(2, 9)}`,
      subscriptionCycle: 'Monthly Recurring'
    },
    failure: {
      code: failureReason.code,
      label: failureReason.label,
      category: failureReason.category,
      description: failureReason.description,
      suggestedTiming: failureReason.suggestedTiming,
      rawGatewayResponse: {
        error_code: `ERR_${failureReason.code}`,
        error_description: failureReason.description,
        source: 'issuing_bank_gateway',
        gateway_trace_id: `gtw_${Math.random().toString(36).substring(2, 12)}`
      }
    },
    timestamps: {
      failedAt: failedAt.toISOString(),
      lastAttemptAt: failedAt.toISOString(),
      recoveredAt: null
    },
    status: override.status || 'FAILED', // FAILED, TRIAGING, STRATEGY_ASSIGNED, CONTACTED, RETRYING, RECOVERED, LOST
    retryCount: override.retryCount || 0,
    maxRetries: 3,
    mlAnalysis: null,
    agentStrategy: null,
    communications: [],
    timeline: [
      {
        id: `t_${Math.random().toString(36).substring(2, 8)}`,
        time: failedAt.toISOString(),
        title: 'Initial Payment Failed',
        detail: `Transaction of ${persona.currency} ${persona.monthlyAmount} declined with reason: ${failureReason.label}`,
        type: 'failure',
        agent: 'Gateway Telemetry'
      }
    ]
  };
}

export function createInitialSeedDataset(count = 14) {
  const dataset = [];
  const reasonKeys = Object.keys(FAILURE_REASONS);
  
  const predefined = [
    {
      persona: CUSTOMER_PERSONAS[0], // Aarav Mehta
      reasonCode: 'BANK_SYSTEM_OUTAGE',
      minutesAgo: 15,
      status: 'FAILED'
    },
    {
      persona: CUSTOMER_PERSONAS[1], // Sophia Chen
      reasonCode: 'EXPIRED_CARD',
      minutesAgo: 45,
      status: 'FAILED'
    },
    {
      persona: CUSTOMER_PERSONAS[2], // Rohan Sharma
      reasonCode: 'INSUFFICIENT_FUNDS',
      minutesAgo: 120,
      status: 'FAILED'
    },
    {
      persona: CUSTOMER_PERSONAS[5], // Marcus Vance (VIP)
      reasonCode: 'AUTHENTICATION_FAILED',
      minutesAgo: 5,
      status: 'FAILED'
    },
    {
      persona: CUSTOMER_PERSONAS[6], // Vikram Joshi
      reasonCode: 'LIMIT_EXCEEDED',
      minutesAgo: 60,
      status: 'FAILED'
    },
    {
      persona: CUSTOMER_PERSONAS[3], // Elena Rostova
      reasonCode: 'DO_NOT_HONOR',
      minutesAgo: 180,
      status: 'FAILED'
    },
    {
      persona: CUSTOMER_PERSONAS[4], // Priya Venkatesh
      reasonCode: 'NETWORK_TIMEOUT',
      minutesAgo: 240,
      status: 'FAILED'
    }
  ];

  predefined.forEach(p => {
    dataset.push(generateSyntheticTransaction(p));
  });

  for (let i = predefined.length; i < count; i++) {
    const randomPersona = CUSTOMER_PERSONAS[i % CUSTOMER_PERSONAS.length];
    const randomReason = reasonKeys[i % reasonKeys.length];
    dataset.push(generateSyntheticTransaction({
      persona: randomPersona,
      reasonCode: randomReason,
      minutesAgo: Math.floor(Math.random() * 400) + 10
    }));
  }

  return dataset;
}
