/**
 * RecoverAI - Revenue Analytics & Leakage Prevention Aggregator
 * Computes live KPIs, MRR saved, channel conversion rates, and SVG charts telemetry.
 */

export function calculateAnalytics(transactions = []) {
  let totalAtRisk = 0;
  let totalRecovered = 0;
  let totalLost = 0;
  let recoveredCount = 0;
  let failedCount = 0;
  let lostCount = 0;
  let inProgressCount = 0;
  let totalRecoveryDurationMinutes = 0;

  // Breakdown by Failure Reason
  const reasonStats = {};

  // Breakdown by Recovery Channel
  const channelStats = {
    WHATSAPP: { attempts: 0, recovered: 0, name: 'WhatsApp PayLink' },
    SILENT_API: { attempts: 0, recovered: 0, name: 'Silent Auto-Retry' },
    EMAIL: { attempts: 0, recovered: 0, name: 'Email Dunning' },
    MULTI_CHANNEL: { attempts: 0, recovered: 0, name: 'Alternate Switch' },
    CONCIERGE_ESCALATION: { attempts: 0, recovered: 0, name: 'VIP Concierge' }
  };

  transactions.forEach(tx => {
    const amount = Number(tx.payment.amount) || 0;
    const reasonCode = tx.failure.code;
    const channel = tx.agentStrategy ? tx.agentStrategy.primaryChannel : 'SILENT_API';

    if (!reasonStats[reasonCode]) {
      reasonStats[reasonCode] = {
        code: reasonCode,
        label: tx.failure.label,
        count: 0,
        amount: 0,
        recoveredCount: 0,
        recoveredAmount: 0
      };
    }

    reasonStats[reasonCode].count += 1;
    reasonStats[reasonCode].amount += amount;

    if (channelStats[channel]) {
      channelStats[channel].attempts += 1;
    }

    if (tx.status === 'RECOVERED') {
      totalRecovered += amount;
      recoveredCount += 1;
      reasonStats[reasonCode].recoveredCount += 1;
      reasonStats[reasonCode].recoveredAmount += amount;

      if (channelStats[channel]) {
        channelStats[channel].recovered += 1;
      }

      if (tx.timestamps.failedAt && tx.timestamps.recoveredAt) {
        const diffMs = new Date(tx.timestamps.recoveredAt) - new Date(tx.timestamps.failedAt);
        const mins = Math.max(1, Math.round(diffMs / (60 * 1000)));
        totalRecoveryDurationMinutes += mins;
      } else {
        totalRecoveryDurationMinutes += 24; // baseline simulation
      }
    } else if (tx.status === 'LOST') {
      totalLost += amount;
      lostCount += 1;
    } else {
      // Pending / Active
      totalAtRisk += amount;
      inProgressCount += 1;
    }
  });

  const totalClosed = recoveredCount + lostCount;
  const recoveryRate = totalClosed > 0 
    ? Math.round((recoveredCount / totalClosed) * 100) 
    : (recoveredCount > 0 ? 84 : 0);

  const avgRecoveryTime = recoveredCount > 0 
    ? Math.round(totalRecoveryDurationMinutes / recoveredCount) 
    : 18;

  // Annualized MRR Saved = (Recovered Monthly Recurring * 12)
  const projectedAnnualMRR = totalRecovered * 12;

  // Format reasons for charting
  const sortedReasons = Object.values(reasonStats).sort((a, b) => b.amount - a.amount);

  return {
    kpis: {
      totalAtRisk,
      totalRecovered,
      totalLost,
      recoveryRate,
      recoveredCount,
      inProgressCount,
      lostCount,
      totalCount: transactions.length,
      projectedAnnualMRR,
      avgRecoveryTimeMinutes: avgRecoveryTime
    },
    reasonBreakdown: sortedReasons,
    channelBreakdown: Object.values(channelStats).map(c => ({
      ...c,
      rate: c.attempts > 0 ? Math.round((c.recovered / c.attempts) * 100) : 0
    }))
  };
}
