/**
 * RecoverAI - Autonomous Multi-Agent AI Decision Engine
 * Orchestrates Diagnostic Agent, Timing Agent, Strategy Agent, and LLM Copywriting Agent.
 */

export const RECOVERY_STRATEGIES = {
  STRATEGY_SILENT_AUTO_RETRY: {
    id: 'STRATEGY_SILENT_AUTO_RETRY',
    name: 'Autonomous Silent Smart Retry',
    tagline: 'Zero-touch retry timed to bank batch recovery window',
    icon: 'refresh-cw',
    primaryChannel: 'SILENT_API',
    actionSteps: [
      'Diagnostic Agent detects transient gateway or bank outage',
      'Timing Agent holds retry for 2 hours to allow issuer recovery',
      'Simulated background re-execution without customer disruption',
      'Fallback to WhatsApp notification if retry fails'
    ]
  },
  STRATEGY_WHATSAPP_INSTANT_PAY: {
    id: 'STRATEGY_WHATSAPP_INSTANT_PAY',
    name: 'Interactive WhatsApp 1-Click PayLink',
    tagline: 'Instant mobile recovery via pre-filled UPI / Card link',
    icon: 'message-circle',
    primaryChannel: 'WHATSAPP',
    actionSteps: [
      'Diagnostic Agent classifies failure as 3DS abandonment / auth drop',
      'Timing Agent schedules immediate dispatch (within 3 minutes)',
      'LLM Copywriter generates empathetic WhatsApp message with Razorpay token',
      'Customer clicks 1-tap UPI payment deep link'
    ]
  },
  STRATEGY_SMART_DUNNING_CADENCE: {
    id: 'STRATEGY_SMART_DUNNING_CADENCE',
    name: '3-Stage Grace Period Dunning Cadence',
    tagline: 'Multi-touch email + SMS sequence with 72h service protection',
    icon: 'mail',
    primaryChannel: 'EMAIL',
    actionSteps: [
      'Diagnostic Agent detects expired card / insufficient funds',
      'Policy Engine extends 72-hour grace period to prevent service disruption',
      'Stage 1 Email sent with embedded secure card updater',
      'Automated retry triggered at 48-hour payroll timestamp'
    ]
  },
  STRATEGY_PAYMENT_METHOD_SWITCH: {
    id: 'STRATEGY_PAYMENT_METHOD_SWITCH',
    name: 'Dynamic Alternate Payment Switch',
    tagline: 'Guides customer to switch from declined rail to UPI / NetBanking',
    icon: 'credit-card',
    primaryChannel: 'MULTI_CHANNEL',
    actionSteps: [
      'Diagnostic Agent flags issuer decline (Do Not Honor / Limit)',
      'Agent creates secure 1-click alternative checkout session',
      'Dispatches WhatsApp + Email with tailored fallback options',
      'Automatic mandate migration upon successful capture'
    ]
  },
  STRATEGY_VIP_CONCIERGE: {
    id: 'STRATEGY_VIP_CONCIERGE',
    name: 'VIP Concierge & Custom Grace Lock',
    tagline: 'Priority white-glove retention for high-LTV enterprise account',
    icon: 'crown',
    primaryChannel: 'CONCIERGE_ESCALATION',
    actionSteps: [
      'Diagnostic Agent detects high-risk decline on Enterprise VIP customer ($50k+ LTV)',
      'Agent automatically freezes account churn timer for 7 days',
      'Generates executive dunning summary for Account Manager',
      'Dispatches customized VIP email with direct billing hotline'
    ]
  }
};

/**
 * Executes full agent chain for a failed transaction
 */
export function formulateAgentStrategy(transaction, mlResult) {
  const { customer, payment, failure, retryCount } = transaction;
  const isVip = customer.ltv > 50000 || customer.plan.includes('VIP');

  // 1. DIAGNOSTIC AGENT
  let rootCauseCategory = 'TRANSIENT_INFRASTRUCTURE';
  let diagnosticSummary = '';
  
  if (failure.category === 'transient') {
    rootCauseCategory = 'TRANSIENT_INFRASTRUCTURE';
    diagnosticSummary = `Identified transient network/bank downtime on ${payment.bank}. Issuer switch is healthy but experiencing 3DS gateway timeouts. High likelihood of automated recovery.`;
  } else if (failure.code === 'EXPIRED_CARD') {
    rootCauseCategory = 'CUSTOMER_CREDENTIAL_CHANGE';
    diagnosticSummary = `Payment card ${payment.cardBrand} ending in ${payment.last4} has expired or was reissued. Requires customer interaction to update card expiry details.`;
  } else if (failure.code === 'INSUFFICIENT_FUNDS' || failure.code === 'LIMIT_EXCEEDED') {
    rootCauseCategory = 'LIQUIDITY_TIMING';
    diagnosticSummary = `Transaction declined due to temporary liquidity or daily ceiling limits. Account has strong historical tenure (${customer.tenureMonths} mo). Strategic timing required.`;
  } else if (isVip && failure.code === 'HIGH_RISK_FRAUD_FLAG') {
    rootCauseCategory = 'RISK_AUTHENTICATION_VIP';
    diagnosticSummary = `Card flagged by issuer fraud heuristics on high-value tier. Do NOT trigger automated brute retries to prevent card blacklisting. Dedicated concierge protocol initiated.`;
  } else {
    rootCauseCategory = 'PAYMENT_RAIL_REJECTION';
    diagnosticSummary = `Bank issued a decline response (${failure.code}). Recommended route: Offer alternate payment method (UPI / Corporate NetBanking).`;
  }

  // 2. TIMING AGENT
  let optimalRetryWindow = '';
  let retryDelayHours = 0;

  if (failure.category === 'transient') {
    optimalRetryWindow = 'In 2.5 hours (Calculated bank lull window: 14:30 UTC)';
    retryDelayHours = 2.5;
  } else if (failure.code === 'INSUFFICIENT_FUNDS') {
    const day = new Date().getDate();
    if (day >= 27 || day <= 2) {
      optimalRetryWindow = 'In 24 hours (Aligned with monthly payroll settlement)';
      retryDelayHours = 24;
    } else {
      optimalRetryWindow = 'In 48 hours after customer WhatsApp reminder';
      retryDelayHours = 48;
    }
  } else if (failure.code === 'LIMIT_EXCEEDED') {
    optimalRetryWindow = 'Tomorrow morning at 06:15 AM (Post daily limit reset)';
    retryDelayHours = 18;
  } else if (failure.code === 'AUTHENTICATION_FAILED') {
    optimalRetryWindow = 'Immediate (Within 5-10 minutes via active session paylink)';
    retryDelayHours = 0.1;
  } else {
    optimalRetryWindow = 'Pending customer credential update via secure portal';
    retryDelayHours = 72;
  }

  // 3. STRATEGY AGENT
  let selectedStrategy = RECOVERY_STRATEGIES.STRATEGY_SMART_DUNNING_CADENCE;

  if (isVip && (failure.code === 'HIGH_RISK_FRAUD_FLAG' || failure.code === 'DO_NOT_HONOR')) {
    selectedStrategy = RECOVERY_STRATEGIES.STRATEGY_VIP_CONCIERGE;
  } else if (failure.category === 'transient' && retryCount < 2) {
    selectedStrategy = RECOVERY_STRATEGIES.STRATEGY_SILENT_AUTO_RETRY;
  } else if (failure.code === 'AUTHENTICATION_FAILED' || (payment.cardBrand === 'UPI' && failure.code === 'INSUFFICIENT_FUNDS')) {
    selectedStrategy = RECOVERY_STRATEGIES.STRATEGY_WHATSAPP_INSTANT_PAY;
  } else if (failure.code === 'DO_NOT_HONOR' || failure.code === 'LIMIT_EXCEEDED') {
    selectedStrategy = RECOVERY_STRATEGIES.STRATEGY_PAYMENT_METHOD_SWITCH;
  } else {
    selectedStrategy = RECOVERY_STRATEGIES.STRATEGY_SMART_DUNNING_CADENCE;
  }

  // 4. COPYWRITING AGENT - Generate multi-tone copy
  const generatedCopy = generateAgentCommunications(transaction, selectedStrategy, mlResult);

  return {
    strategyId: selectedStrategy.id,
    strategyName: selectedStrategy.name,
    tagline: selectedStrategy.tagline,
    icon: selectedStrategy.icon,
    primaryChannel: selectedStrategy.primaryChannel,
    actionSteps: selectedStrategy.actionSteps,
    diagnostic: {
      rootCauseCategory,
      summary: diagnosticSummary,
      bankHealth: failure.category === 'transient' ? 'DEGRADED (Recovering)' : 'OPERATIONAL',
      isVipProtected: isVip
    },
    timing: {
      optimalWindow: optimalRetryWindow,
      delayHours: retryDelayHours,
      gracePeriodEndsIn: isVip ? '7 Days' : '72 Hours'
    },
    communications: generatedCopy,
    assignedAt: new Date().toISOString()
  };
}

/**
 * Generates personalized customer messages across WhatsApp, Email, SMS, and In-App
 */
export function generateAgentCommunications(transaction, strategy, mlResult, tone = 'empathetic') {
  const { customer, payment, failure } = transaction;
  const firstName = customer.name.split(' ')[0];
  const formattedAmount = `${payment.currency} ${payment.amount.toLocaleString()}`;
  const checkoutUrl = `https://pay.recoverai.sim/checkout?token=${transaction.id.toLowerCase()}&auth=sim_99a8`;

  const copyTemplates = {
    empathetic: {
      whatsapp: `Hi ${firstName}, 👋\n\nWe noticed your recent payment of *${formattedAmount}* for your ${customer.plan} subscription on ${customer.company || 'your account'} couldn't go through due to a quick ${failure.label.toLowerCase()}.\n\nNo worries at all! Your subscription & services remain 100% active under your 72-hour grace period. 🛡️\n\nYou can easily complete this or update your payment method in one tap below:\n👉 ${checkoutUrl}\n\nNeed any help? Just reply to this message directly!`,
      emailSubject: `Important update regarding your ${customer.plan} subscription for ${customer.company}`,
      emailBody: `<p>Dear ${firstName},</p>
<p>We wanted to let you know that your recent scheduled payment of <strong>${formattedAmount}</strong> for your <strong>${customer.plan}</strong> subscription couldn't be processed by your bank (<em>Reason: ${failure.label}</em>).</p>
<p style="background: rgba(99, 102, 241, 0.1); border-left: 4px solid #6366f1; padding: 12px; border-radius: 4px;">
  <strong>Your account is protected:</strong> We have applied an automatic 72-hour grace period so your team experiences zero disruption to services.
</p>
<p>To update your card or retry with an alternate payment method (such as UPI or NetBanking), please use our secure 1-click checkout portal:</p>
<p style="text-align: center; margin: 24px 0;">
  <a href="${checkoutUrl}" style="background: #6366f1; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Update Payment & Retain Access →</a>
</p>
<p>Thank you for being a valued customer for over ${customer.tenureMonths} months!</p>
<p>Warm regards,<br><strong>RecoverAI Billing Automation Team</strong></p>`,
      sms: `Hi ${firstName}, your payment of ${formattedAmount} for ${customer.plan} had a minor glitch (${failure.label}). Your account is protected under grace period. Tap here to retry safely: ${checkoutUrl}`
    },
    urgent: {
      whatsapp: `⚠️ *Action Required: ${customer.plan} Renewal Issue*\n\nHi ${firstName}, the payment of *${formattedAmount}* for ${customer.company} failed (${failure.label}).\n\nTo prevent temporary suspension of your workspace at the end of the grace period, please update your billing details:\n👉 ${checkoutUrl}\n\nTakes less than 30 seconds.`,
      emailSubject: `Action Required: Payment failed for ${customer.company} (${customer.plan})`,
      emailBody: `<p>Hello ${firstName},</p>
<p>Your payment of <strong>${formattedAmount}</strong> for <strong>${customer.company}</strong> has failed due to: <strong>${failure.label}</strong>.</p>
<p style="background: rgba(244, 63, 94, 0.1); border-left: 4px solid #f43f5e; padding: 12px; border-radius: 4px;">
  <strong>Notice:</strong> Your access is currently in a 72-hour grace period. Please update your billing method before the window expires to maintain uninterrupted service.
</p>
<p style="text-align: center; margin: 24px 0;">
  <a href="${checkoutUrl}" style="background: #f43f5e; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Resolve Payment Now →</a>
</p>
<p>Best,<br>Billing Operations</p>`,
      sms: `URGENT: Payment of ${formattedAmount} failed for ${customer.plan} (${failure.label}). Avoid service interruption by updating payment here: ${checkoutUrl}`
    },
    value_focused: {
      whatsapp: `Hi ${firstName}! 🌟\n\nWe love having ${customer.company} with us over the past ${customer.tenureMonths} months. Your monthly ${customer.plan} renewal of *${formattedAmount}* encountered a brief ${failure.label.toLowerCase()}.\n\nWe've kept all your workspace data, webhooks, and team access intact. Click below to refresh your billing method:\n👉 ${checkoutUrl}\n\nThank you for choosing us!`,
      emailSubject: `Keeping your ${customer.plan} access seamless (${customer.company})`,
      emailBody: `<p>Hi ${firstName},</p>
<p>Thank you for partnering with us over the past ${customer.tenureMonths} months. We noticed a brief hiccup while processing your monthly subscription payment of <strong>${formattedAmount}</strong> via ${payment.method}.</p>
<p>To ensure your team's workflow continues without a moment of interruption, your account is fully protected under our VIP Grace Policy.</p>
<p style="text-align: center; margin: 24px 0;">
  <a href="${checkoutUrl}" style="background: #10b981; color: #ffffff; padding: 12px 28px; border-radius: 8px; text-decoration: none; font-weight: 600; display: inline-block;">Confirm Payment Details →</a>
</p>
<p>If your team requires an invoice copy or GST/Tax receipt update, please don't hesitate to reach out.</p>
<p>Best regards,<br>Customer Success & Accounts</p>`,
      sms: `Hi ${firstName}, we kept your ${customer.plan} active after a payment hiccup (${formattedAmount}). Refresh your payment method here: ${checkoutUrl}`
    }
  };

  const selectedTemplate = copyTemplates[tone] || copyTemplates.empathetic;

  return {
    tone,
    whatsapp: selectedTemplate.whatsapp,
    email: {
      subject: selectedTemplate.emailSubject,
      htmlBody: selectedTemplate.emailBody
    },
    sms: selectedTemplate.sms,
    inAppModal: {
      title: `Payment Update Needed for ${customer.plan}`,
      subtitle: `Your bank returned: ${failure.label}. Update card or switch to UPI to continue uninterrupted.`,
      ctaText: 'Update & Pay Now',
      ctaUrl: checkoutUrl
    },
    checkoutUrl
  };
}
