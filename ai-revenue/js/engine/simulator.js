/**
 * RecoverAI - Payment Retry Simulation & State Machine Engine
 * Handles transaction lifecycles, automated background processing,
 * customer checkout sandbox simulation, and live state propagation.
 */

import { predictRecoveryProbability } from './mlModel.js';
import { formulateAgentStrategy } from './agentLogic.js';
import { generateSyntheticTransaction } from './dataset.js';

export class SimulationEngine {
  constructor(initialTransactions = [], onStateChange = null) {
    this.transactions = [...initialTransactions];
    this.onStateChange = onStateChange;
    this.isAutoStreamActive = true;
    this.streamIntervalMs = 8000;
    this.streamTimer = null;
    this.processingQueue = new Set();

    // Run initial analysis pass on all seed transactions
    this.transactions.forEach(tx => {
      this.enrichTransactionWithAI(tx);
    });
  }

  setListener(callback) {
    this.onStateChange = callback;
  }

  notify() {
    if (this.onStateChange) {
      this.onStateChange([...this.transactions]);
    }
  }

  getAll() {
    return this.transactions;
  }

  getById(id) {
    return this.transactions.find(tx => tx.id === id);
  }

  /**
   * Enriches transaction with ML Prediction and Agent Strategy if missing
   */
  enrichTransactionWithAI(tx) {
    if (!tx.mlAnalysis) {
      tx.mlAnalysis = predictRecoveryProbability(tx);
    }
    if (!tx.agentStrategy) {
      tx.agentStrategy = formulateAgentStrategy(tx, tx.mlAnalysis);
    }
    return tx;
  }

  /**
   * Injects a newly failed transaction into the stream
   */
  injectFailure(customProps = {}) {
    const newTx = generateSyntheticTransaction(customProps);
    this.enrichTransactionWithAI(newTx);
    
    // Add to top of list
    this.transactions.unshift(newTx);
    
    // Add timeline event
    newTx.timeline.push({
      id: `t_${Math.random().toString(36).substring(2, 8)}`,
      time: new Date().toISOString(),
      title: 'Autonomous Ingestion Triggered',
      detail: `Agent ingested failure. Predicted recovery probability: ${newTx.mlAnalysis.probability}% (${newTx.mlAnalysis.riskLevel})`,
      type: 'agent_diagnostic',
      agent: 'RecoverAI Orchestrator'
    });

    this.notify();
    return newTx;
  }

  /**
   * Step 1: Autonomous Triaging & Strategy Dispatch
   */
  async autoTriageTransaction(txId) {
    const tx = this.getById(txId);
    if (!tx || tx.status === 'RECOVERED' || tx.status === 'LOST') return;

    tx.status = 'TRIAGING';
    tx.timeline.push({
      id: `t_${Math.random().toString(36).substring(2, 8)}`,
      time: new Date().toISOString(),
      title: 'AI Diagnostic Scan Active',
      detail: `Diagnostic Agent analyzed root cause: ${tx.agentStrategy.diagnostic.summary}`,
      type: 'agent_diagnostic',
      agent: 'Diagnostic Agent'
    });
    this.notify();

    // Short simulated processing pause
    await new Promise(r => setTimeout(r, 600));

    tx.status = 'STRATEGY_ASSIGNED';
    tx.timeline.push({
      id: `t_${Math.random().toString(36).substring(2, 8)}`,
      time: new Date().toISOString(),
      title: `Strategy Formulated: ${tx.agentStrategy.strategyName}`,
      detail: `Timing Agent scheduled retry window: ${tx.agentStrategy.timing.optimalWindow}. Channel: ${tx.agentStrategy.primaryChannel}`,
      type: 'agent_strategy',
      agent: 'Strategy Agent'
    });
    this.notify();

    // If strategy involves messaging, trigger communication
    if (tx.agentStrategy.primaryChannel !== 'SILENT_API') {
      await new Promise(r => setTimeout(r, 800));
      tx.status = 'CONTACTED';
      tx.timeline.push({
        id: `t_${Math.random().toString(36).substring(2, 8)}`,
        time: new Date().toISOString(),
        title: `Customer Communication Dispatched (${tx.agentStrategy.primaryChannel})`,
        detail: `Personalized ${tx.agentStrategy.communications.tone} copy sent with active 1-click checkout token.`,
        type: 'communication',
        agent: 'Copywriting Agent'
      });
      this.notify();
    }
  }

  /**
   * Step 2: Trigger Autonomous Simulated Payment Retry
   */
  async executeSimulatedRetry(txId, isForcedSuccess = false) {
    const tx = this.getById(txId);
    if (!tx) return;

    tx.status = 'RETRYING';
    tx.retryCount += 1;
    tx.timestamps.lastAttemptAt = new Date().toISOString();

    tx.timeline.push({
      id: `t_${Math.random().toString(36).substring(2, 8)}`,
      time: new Date().toISOString(),
      title: `Simulated Gateway Payment Retry (Attempt #${tx.retryCount})`,
      detail: `Submitting payment intent to simulated ${tx.payment.bank} acquiring switch...`,
      type: 'retry_attempt',
      agent: 'Payment Gateway Runner'
    });
    this.notify();

    // Wait simulated gateway latency
    await new Promise(r => setTimeout(r, 1200));

    // Determine recovery outcome
    // Success probability is influenced by ML score or forced success flag
    const roll = Math.random() * 100;
    const isSuccessful = isForcedSuccess || roll <= (tx.mlAnalysis.probability * 0.9 + 15);

    if (isSuccessful) {
      tx.status = 'RECOVERED';
      tx.timestamps.recoveredAt = new Date().toISOString();
      tx.timeline.push({
        id: `t_${Math.random().toString(36).substring(2, 8)}`,
        time: new Date().toISOString(),
        title: 'Payment Successfully Recovered! 🚀',
        detail: `Captured ${tx.payment.currency} ${tx.payment.amount.toLocaleString()} via ${tx.payment.method}. Subscription fully reactivated.`,
        type: 'success',
        agent: 'Simulated Gateway Switch'
      });
    } else {
      if (tx.retryCount >= tx.maxRetries) {
        tx.status = 'LOST';
        tx.timeline.push({
          id: `t_${Math.random().toString(36).substring(2, 8)}`,
          time: new Date().toISOString(),
          title: 'Maximum Retry Threshold Reached (Churn Flagged)',
          detail: `Transaction permanently lost after ${tx.maxRetries} attempts. Escalated to manual churn review.`,
          type: 'lost',
          agent: 'Risk & Churn Monitor'
        });
      } else {
        tx.status = 'FAILED';
        // Recalculate ML with penalty
        tx.mlAnalysis = predictRecoveryProbability(tx);
        tx.timeline.push({
          id: `t_${Math.random().toString(36).substring(2, 8)}`,
          time: new Date().toISOString(),
          title: `Retry Attempt #${tx.retryCount} Declined by Issuer`,
          detail: `Bank returned transient limit error. Rescheduling next window.`,
          type: 'failure',
          agent: 'Gateway Telemetry'
        });
      }
    }

    this.notify();
    return isSuccessful;
  }

  /**
   * Customer Checkout Sandbox Action: Customer updates card / UPI and pays
   */
  async simulateCustomerPaymentResolution(txId, paymentUpdateDetails = {}) {
    const tx = this.getById(txId);
    if (!tx) return;

    const newMethod = paymentUpdateDetails.method || 'Updated Card (Visa ending in 9482)';
    const newBrand = paymentUpdateDetails.brand || 'Visa';

    tx.payment.method = newMethod;
    tx.payment.cardBrand = newBrand;
    tx.status = 'RETRYING';
    
    tx.timeline.push({
      id: `t_${Math.random().toString(36).substring(2, 8)}`,
      time: new Date().toISOString(),
      title: 'Customer Submitted Updated Payment Method',
      detail: `Customer completed checkout via 1-click PayLink using ${newMethod}. Initiating 3DS confirmation...`,
      type: 'customer_action',
      agent: 'Simulated Customer Sandbox'
    });
    this.notify();

    await new Promise(r => setTimeout(r, 1400));

    tx.status = 'RECOVERED';
    tx.timestamps.recoveredAt = new Date().toISOString();
    tx.timeline.push({
      id: `t_${Math.random().toString(36).substring(2, 8)}`,
      time: new Date().toISOString(),
      title: 'Revenue Successfully Recovered via Customer Checkout! 🎉',
      detail: `Authorization captured for ${tx.payment.currency} ${tx.payment.amount.toLocaleString()}. Future mandate updated.`,
      type: 'success',
      agent: 'Payment Gateway'
    });

    this.notify();
    return true;
  }

  /**
   * Start Live Automatic Background Stream
   */
  startAutoStream() {
    if (this.streamTimer) clearInterval(this.streamTimer);
    this.isAutoStreamActive = true;

    this.streamTimer = setInterval(() => {
      // 1. Chance to inject a new failure
      if (Math.random() > 0.45 && this.transactions.length < 35) {
        this.injectFailure();
      }

      // 2. Chance to progress an ongoing pending transaction
      const pendingTxs = this.transactions.filter(t => t.status === 'FAILED' || t.status === 'STRATEGY_ASSIGNED' || t.status === 'CONTACTED');
      if (pendingTxs.length > 0) {
        const target = pendingTxs[Math.floor(Math.random() * pendingTxs.length)];
        if (target.status === 'FAILED') {
          this.autoTriageTransaction(target.id);
        } else if (target.status === 'STRATEGY_ASSIGNED' || target.status === 'CONTACTED') {
          // Trigger automated retry with high likelihood
          if (Math.random() > 0.4) {
            this.executeSimulatedRetry(target.id);
          }
        }
      }
    }, this.streamIntervalMs);
  }

  stopAutoStream() {
    if (this.streamTimer) {
      clearInterval(this.streamTimer);
      this.streamTimer = null;
    }
    this.isAutoStreamActive = false;
  }

  setStreamSpeed(intervalMs) {
    this.streamIntervalMs = intervalMs;
    if (this.isAutoStreamActive) {
      this.startAutoStream();
    }
  }
}
