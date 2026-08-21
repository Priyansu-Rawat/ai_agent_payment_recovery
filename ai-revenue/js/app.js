/**
 * RecoverAI - Master Application Controller & View Orchestrator
 * Integrates simulation engine, ML models, agent decision logic,
 * sound synthesis, confetti animations, and real-time dashboard UI.
 */

import { createInitialSeedDataset, CUSTOMER_PERSONAS, FAILURE_REASONS } from './engine/dataset.js';
import { SimulationEngine } from './engine/simulator.js';
import { calculateAnalytics } from './engine/analytics.js';
import { generateAgentCommunications } from './engine/agentLogic.js';

// ============================================================================
// Global State & Audio Synthesis
// ============================================================================

let engine = null;
let selectedTransactionId = null;
let activeFilter = 'ALL';
let activeSearchQuery = '';
let activeInspectorTab = 'decision';
let isAudioEnabled = true;

// Web Audio API Context
let audioCtx = null;

function initAudio() {
  if (!audioCtx) {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContext();
    } catch (e) {
      console.warn('Web Audio API not supported', e);
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSuccessChime() {
  if (!isAudioEnabled) return;
  try {
    initAudio();
    if (!audioCtx) return;

    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime + index * 0.08);
      
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime + index * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.18, audioCtx.currentTime + index * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + index * 0.08 + 0.35);
      
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      
      osc.start(audioCtx.currentTime + index * 0.08);
      osc.stop(audioCtx.currentTime + index * 0.08 + 0.4);
    });
  } catch (e) {
    console.error('Audio playback error', e);
  }
}

function playAlertPing() {
  if (!isAudioEnabled) return;
  try {
    initAudio();
    if (!audioCtx) return;

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(440, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(220, audioCtx.currentTime + 0.15);
    
    gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.18);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.2);
  } catch (e) {
    console.error('Audio alert error', e);
  }
}

// ============================================================================
// Confetti Animation Engine
// ============================================================================

function launchConfettiCelebration() {
  const canvas = document.getElementById('confetti-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const colors = ['#10b981', '#6366f1', '#38bdf8', '#fbbf24', '#ec4899', '#a855f7'];

  for (let i = 0; i < 90; i++) {
    particles.push({
      x: canvas.width * 0.5 + (Math.random() - 0.5) * 200,
      y: canvas.height * 0.5 + (Math.random() - 0.5) * 100,
      vx: (Math.random() - 0.5) * 16,
      vy: Math.random() * -14 - 4,
      size: Math.random() * 8 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rotation: Math.random() * 360,
      vRotation: (Math.random() - 0.5) * 10,
      alpha: 1
    });
  }

  let animationFrame;
  function updateAndDraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let aliveCount = 0;

    particles.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.45; // gravity
      p.vx *= 0.98; // drag
      p.rotation += p.vRotation;
      p.alpha -= 0.012;

      if (p.alpha > 0 && p.y < canvas.height + 50) {
        aliveCount++;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rotation * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
        ctx.restore();
      }
    });

    if (aliveCount > 0) {
      animationFrame = requestAnimationFrame(updateAndDraw);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }

  updateAndDraw();
}

// ============================================================================
// Toast Notification Utility
// ============================================================================

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  const iconSvg = type === 'success'
    ? `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>`
    : `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#6366f1" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;

  toast.innerHTML = `
    ${iconSvg}
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    toast.style.transition = 'all 0.3s ease-out';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// ============================================================================
// Rendering: KPI Ribbon
// ============================================================================

function renderKPIs() {
  const allTxs = engine.getAll();
  const analytics = calculateAnalytics(allTxs);
  const { kpis } = analytics;

  const formatCurrency = (num) => '$' + num.toLocaleString();

  const elAtRisk = document.getElementById('kpi-at-risk');
  const elRecovered = document.getElementById('kpi-recovered');
  const elRate = document.getElementById('kpi-recovery-rate');
  const elArr = document.getElementById('kpi-arr-saved');
  const elAvgTime = document.getElementById('kpi-avg-time');
  const elInProgress = document.getElementById('kpi-in-progress-count');
  const elRecCount = document.getElementById('kpi-recovered-count');

  if (elAtRisk) elAtRisk.textContent = formatCurrency(kpis.totalAtRisk);
  if (elRecovered) elRecovered.textContent = formatCurrency(kpis.totalRecovered);
  if (elRate) elRate.textContent = `${kpis.recoveryRate}%`;
  if (elArr) elArr.textContent = formatCurrency(kpis.projectedAnnualMRR);
  if (elAvgTime) elAvgTime.textContent = `${kpis.avgRecoveryTimeMinutes}m`;
  if (elInProgress) elInProgress.textContent = kpis.inProgressCount;
  if (elRecCount) elRecCount.textContent = `+${kpis.recoveredCount} accounts`;
}

// ============================================================================
// Rendering: Transaction Stream List
// ============================================================================

function renderTransactionList() {
  const container = document.getElementById('transaction-list-container');
  const countBadge = document.getElementById('stream-count-badge');
  if (!container) return;

  const allTxs = engine.getAll();
  
  // Filter logic
  let filtered = allTxs.filter(tx => {
    // Search filter
    if (activeSearchQuery) {
      const q = activeSearchQuery.toLowerCase();
      const matchName = tx.customer.name.toLowerCase().includes(q);
      const matchCompany = (tx.customer.company || '').toLowerCase().includes(q);
      const matchId = tx.id.toLowerCase().includes(q);
      const matchBank = (tx.payment.bank || '').toLowerCase().includes(q);
      const matchReason = tx.failure.label.toLowerCase().includes(q);
      if (!matchName && !matchCompany && !matchId && !matchBank && !matchReason) {
        return false;
      }
    }

    // Pill filter
    if (activeFilter === 'FAILED') return tx.status === 'FAILED';
    if (activeFilter === 'ACTIVE') return ['TRIAGING', 'STRATEGY_ASSIGNED', 'CONTACTED', 'RETRYING'].includes(tx.status);
    if (activeFilter === 'RECOVERED') return tx.status === 'RECOVERED';
    if (activeFilter === 'VIP') return tx.customer.ltv > 50000 || tx.customer.plan.includes('VIP');

    return true;
  });

  if (countBadge) {
    countBadge.textContent = `${filtered.length} of ${allTxs.length}`;
  }

  // Ensure an active transaction is selected
  if (!selectedTransactionId && filtered.length > 0) {
    selectedTransactionId = filtered[0].id;
  }

  container.innerHTML = '';

  if (filtered.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-muted);">
        <p style="font-size: 14px; font-weight: 600;">No transactions match your filter</p>
        <p style="font-size: 12px; margin-top: 6px;">Try adjusting search terms or status pills</p>
      </div>
    `;
    return;
  }

  filtered.forEach(tx => {
    const isSelected = tx.id === selectedTransactionId;
    const card = document.createElement('div');
    card.className = `transaction-card ${isSelected ? 'selected' : ''}`;
    card.setAttribute('data-id', tx.id);

    // Status color determination
    let statusColor = '#64748b';
    let statusBadgeClass = 'badge-failed';
    let statusLabel = tx.status;

    if (tx.status === 'RECOVERED') {
      statusColor = '#10b981';
      statusBadgeClass = 'badge-recovered';
      statusLabel = 'Recovered';
    } else if (tx.status === 'FAILED') {
      statusColor = '#f43f5e';
      statusBadgeClass = 'badge-failed';
      statusLabel = 'Failed';
    } else if (tx.status === 'TRIAGING') {
      statusColor = '#06b6d4';
      statusBadgeClass = 'badge-triaging';
      statusLabel = 'AI Triage';
    } else if (tx.status === 'STRATEGY_ASSIGNED') {
      statusColor = '#a855f7';
      statusBadgeClass = 'badge-strategy';
      statusLabel = 'Strategy Active';
    } else if (tx.status === 'CONTACTED') {
      statusColor = '#f59e0b';
      statusBadgeClass = 'badge-contacted';
      statusLabel = 'Contacted';
    } else if (tx.status === 'RETRYING') {
      statusColor = '#6366f1';
      statusBadgeClass = 'badge-retrying';
      statusLabel = 'Retrying';
    } else if (tx.status === 'LOST') {
      statusColor = '#475569';
      statusBadgeClass = 'badge-lost';
      statusLabel = 'Lost / Churned';
    }

    card.style.setProperty('--card-status-color', statusColor);

    const isVip = tx.customer.ltv > 50000 || tx.customer.plan.includes('VIP');
    const prob = tx.mlAnalysis ? tx.mlAnalysis.probability : 70;

    card.innerHTML = `
      <div class="tx-header">
        <div class="tx-customer-name">
          ${tx.customer.name}
          ${isVip ? '<span class="tx-vip-badge">VIP</span>' : ''}
        </div>
        <div class="tx-amount">${tx.payment.currency} ${tx.payment.amount.toLocaleString()}</div>
      </div>

      <div class="tx-reason-row">
        <svg class="tx-reason-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
        <span>${tx.failure.label}</span>
      </div>

      <div class="tx-footer">
        <div class="tx-probability" title="Recovery Probability">
          <div class="tx-prob-bar">
            <div class="tx-prob-fill" style="width: ${prob}%; background-color: ${tx.mlAnalysis ? tx.mlAnalysis.riskColor : '#10b981'};"></div>
          </div>
          <span>${prob}%</span>
        </div>
        <span class="tx-status-badge ${statusBadgeClass}">${statusLabel}</span>
      </div>
    `;

    card.addEventListener('click', () => {
      selectedTransactionId = tx.id;
      renderTransactionList();
      renderInspector();
    });

    container.appendChild(card);
  });
}

// ============================================================================
// Rendering: Deep-Dive Autonomous AI Inspector
// ============================================================================

function renderInspector() {
  const container = document.getElementById('inspector-container');
  if (!container) return;

  const tx = engine.getById(selectedTransactionId);
  if (!tx) {
    container.innerHTML = `
      <div style="text-align: center; padding: 80px 20px; color: var(--text-muted);">
        <p style="font-size: 16px; font-weight: 700;">No Transaction Selected</p>
        <p style="font-size: 13px; margin-top: 6px;">Select a failed payment transaction from the stream on the left to view autonomous agent diagnostics.</p>
      </div>
    `;
    return;
  }

  const ml = tx.mlAnalysis;
  const strat = tx.agentStrategy;
  const isVip = tx.customer.ltv > 50000 || tx.customer.plan.includes('VIP');

  container.innerHTML = `
    <!-- Inspector Header & Tab Bar -->
    <div class="panel-header">
      <div class="panel-title-group">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--accent-primary-light)" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83"/>
        </svg>
        <h2 class="panel-title">Autonomous AI Inspector: ${tx.id}</h2>
      </div>
      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-size: 11px; font-family: var(--font-mono); color: var(--text-muted);">${tx.payment.gatewayInvoiceId}</span>
      </div>
    </div>

    <div class="inspector-panel">

      <!-- Customer Hero Banner -->
      <div class="inspector-hero">
        <div class="customer-detail-block">
          <div class="customer-name-lg">
            ${tx.customer.name}
            ${isVip ? '<span class="tx-vip-badge">ENTERPRISE VIP</span>' : ''}
          </div>
          <div class="customer-meta-row">
            <div class="meta-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
              <span>${tx.customer.company || 'Direct Account'} (${tx.customer.plan})</span>
            </div>
            <div class="meta-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
              <span>${tx.customer.email}</span>
            </div>
            <div class="meta-item">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
              <span>${tx.payment.method}</span>
            </div>
            <div class="meta-item" style="color: #10b981; font-weight: 700;">
              <span>LTV: $${tx.customer.ltv.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <!-- ML Recovery Probability Gauge -->
        <div class="probability-gauge-card">
          <div class="prob-circle" style="--prob-accent: ${ml.riskColor}; --prob-glow: ${ml.riskColor}40;">
            ${ml.probability}%
          </div>
          <div class="prob-text-group">
            <span class="prob-label">ML Recovery Score</span>
            <span class="prob-tier" style="color: ${ml.riskColor};">${ml.riskLevel}</span>
            <span class="prob-confidence">Confidence: ${ml.confidence}% (${ml.marginOfError})</span>
          </div>
        </div>
      </div>

      <!-- Action Control Bar -->
      <div class="inspector-action-bar">
        <div class="action-bar-left">
          <button id="btn-run-triage" class="btn btn-secondary btn-sm" ${tx.status === 'RECOVERED' ? 'disabled' : ''}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
            Auto-Triage Diagnosis
          </button>
          
          <button id="btn-open-comm-studio" class="btn btn-secondary btn-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
            Open Comm Studio
          </button>

          <button id="btn-exec-retry" class="btn btn-primary btn-sm" ${tx.status === 'RECOVERED' ? 'disabled' : ''}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>
            Trigger Gateway Retry
          </button>
        </div>

        <div class="action-bar-right">
          <button id="btn-open-checkout-sandbox" class="btn btn-success btn-sm">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect><line x1="1" y1="10" x2="23" y2="10"></line></svg>
            Test Customer Recovery Portal
          </button>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="inspector-tabs">
        <button class="inspector-tab ${activeInspectorTab === 'decision' ? 'active' : ''}" data-tab="decision">AI Decision & Strategy</button>
        <button class="inspector-tab ${activeInspectorTab === 'explainability' ? 'active' : ''}" data-tab="explainability">ML Explainability Factors</button>
        <button class="inspector-tab ${activeInspectorTab === 'timeline' ? 'active' : ''}" data-tab="timeline">Action Timeline & Audit Log</button>
        <button class="inspector-tab ${activeInspectorTab === 'analytics' ? 'active' : ''}" data-tab="analytics">Revenue Leakage Analytics</button>
      </div>

      <!-- TAB 1: AI Decision & Strategy -->
      <div id="inspector-tab-decision" style="display: ${activeInspectorTab === 'decision' ? 'block' : 'none'};">
        <div class="agent-grid">
          
          <!-- Diagnostic Agent -->
          <div class="agent-card">
            <div class="agent-card-header">
              <div class="agent-badge-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
              </div>
              <span>Diagnostic Agent</span>
            </div>
            <div class="agent-card-body">
              <p><strong>Root Cause:</strong> <span style="color: #38bdf8;">${strat.diagnostic.rootCauseCategory}</span></p>
              <p style="margin-top: 6px;">${strat.diagnostic.summary}</p>
              <div style="margin-top: 10px; font-size: 11px; padding: 6px 10px; background: var(--bg-surface-elevated); border-radius: 6px;">
                <strong>Bank Telemetry:</strong> ${strat.diagnostic.bankHealth} (${tx.payment.bank})
              </div>
            </div>
          </div>

          <!-- Strategy Agent -->
          <div class="agent-card">
            <div class="agent-card-header">
              <div class="agent-badge-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
              </div>
              <span>Strategy Orchestrator</span>
            </div>
            <div class="agent-card-body">
              <div style="font-weight: 700; color: #fff; font-size: 14px;">${strat.strategyName}</div>
              <div style="font-size: 12px; color: var(--text-muted); margin-bottom: 8px;">${strat.tagline}</div>
              
              <ul class="strategy-steps-list">
                ${strat.actionSteps.map((step, idx) => `
                  <li class="strategy-step-item">
                    <span class="step-number">${idx + 1}</span>
                    <span>${step}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          </div>

          <!-- Timing Agent & Smart Scheduler -->
          <div class="agent-card">
            <div class="agent-card-header">
              <div class="agent-badge-icon">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
              </div>
              <span>Timing Agent & Grace Protection</span>
            </div>
            <div class="agent-card-body">
              <p><strong>Calculated Retry Window:</strong></p>
              <div style="margin: 6px 0 10px; font-weight: 700; color: #10b981; font-size: 13px;">
                ${strat.timing.optimalWindow}
              </div>
              <p><strong>Active Grace Period:</strong> ${strat.timing.gracePeriodEndsIn}</p>
              <p style="font-size: 11px; color: var(--text-muted); margin-top: 6px;">
                Zero customer downtime guaranteed during automated retry cadence.
              </p>
            </div>
          </div>

        </div>
      </div>

      <!-- TAB 2: ML Explainability Factors -->
      <div id="inspector-tab-explainability" style="display: ${activeInspectorTab === 'explainability' ? 'block' : 'none'};">
        <div style="background: var(--bg-surface); border: 1px solid var(--border-medium); border-radius: var(--radius-md); padding: 20px;">
          <h3 style="font-size: 15px; font-weight: 700; margin-bottom: 16px;">ML Prediction Feature Importance & Attribution</h3>
          
          <div class="factors-list">
            ${ml.factors.map(f => `
              <div class="factor-item">
                <div class="factor-header">
                  <span class="factor-name">${f.name} <span style="font-weight: 400; color: var(--text-muted);">(${f.detail})</span></span>
                  <span class="factor-score">Score: ${f.score}/100 &bull; Weight: ${f.weight}</span>
                </div>
                <div class="factor-progress-bg">
                  <div class="factor-progress-fill" style="width: ${f.score}%; background: ${f.score > 70 ? 'linear-gradient(90deg, #6366f1, #10b981)' : 'linear-gradient(90deg, #f59e0b, #f43f5e)'}"></div>
                </div>
              </div>
            `).join('')}
          </div>

          <div style="margin-top: 20px; padding: 14px; background: var(--bg-surface-elevated); border-radius: 8px; border-left: 4px solid var(--accent-primary);">
            <strong style="font-size: 13px;">Decision Intelligence Summary:</strong>
            <ul style="margin: 8px 0 0 18px; font-size: 12px; color: var(--text-secondary);">
              ${ml.insights.map(ins => `<li style="margin-bottom: 4px;">${ins}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>

      <!-- TAB 3: Action Timeline & Audit Log -->
      <div id="inspector-tab-timeline" style="display: ${activeInspectorTab === 'timeline' ? 'block' : 'none'};">
        <div class="timeline-container">
          ${tx.timeline.map(ev => `
            <div class="timeline-event">
              <div class="timeline-dot" style="border-color: ${ev.type === 'success' ? '#10b981' : (ev.type === 'failure' ? '#f43f5e' : '#6366f1')}">
                ${ev.type === 'success' ? '✓' : (ev.type === 'failure' ? '!' : '●')}
              </div>
              <div class="timeline-content">
                <div class="timeline-title-row">
                  <span class="timeline-title">${ev.title}</span>
                  <span class="timeline-time">${new Date(ev.time).toLocaleTimeString()}</span>
                </div>
                <div class="timeline-detail">${ev.detail}</div>
                <div style="font-size: 10px; color: var(--text-muted); margin-top: 4px;">Agent: ${ev.agent}</div>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- TAB 4: Revenue Leakage Analytics -->
      <div id="inspector-tab-analytics" style="display: ${activeInspectorTab === 'analytics' ? 'block' : 'none'};">
        ${renderAnalyticsCharts()}
      </div>

    </div>
  `;

  wireInspectorEvents(tx);
}

// ============================================================================
// Rendering: Analytics Charts (Pure SVG)
// ============================================================================

function renderAnalyticsCharts() {
  const analytics = calculateAnalytics(engine.getAll());

  // Render SVG Failure Code breakdown
  const reasons = analytics.reasonBreakdown.slice(0, 5);
  const maxReasonAmount = Math.max(...reasons.map(r => r.amount), 1);

  const reasonBars = reasons.map(r => {
    const widthPct = Math.round((r.amount / maxReasonAmount) * 100);
    const recRate = r.count > 0 ? Math.round((r.recoveredCount / r.count) * 100) : 0;
    return `
      <div style="margin-bottom: 12px;">
        <div style="display: flex; justify-content: space-between; font-size: 12px; margin-bottom: 4px;">
          <span style="font-weight: 600; color: #fff;">${r.label}</span>
          <span style="color: var(--text-secondary);">$${r.amount.toLocaleString()} (${recRate}% recovered)</span>
        </div>
        <div style="height: 8px; background: rgba(255,255,255,0.06); border-radius: 4px; overflow: hidden;">
          <div style="width: ${widthPct}%; height: 100%; background: linear-gradient(90deg, #6366f1, #38bdf8); border-radius: 4px;"></div>
        </div>
      </div>
    `;
  }).join('');

  // Render Channel Performance Cards
  const channelCards = analytics.channelBreakdown.map(c => `
    <div style="background: var(--bg-surface-elevated); border: 1px solid var(--border-medium); border-radius: 8px; padding: 12px;">
      <div style="font-size: 11px; color: var(--text-secondary); text-transform: uppercase;">${c.name}</div>
      <div style="font-family: var(--font-heading); font-size: 20px; font-weight: 800; color: #10b981; margin: 4px 0;">
        ${c.rate}%
      </div>
      <div style="font-size: 11px; color: var(--text-muted);">
        ${c.recovered} of ${c.attempts} recovered
      </div>
    </div>
  `).join('');

  return `
    <div class="analytics-chart-container">
      <div class="chart-card">
        <h3 class="chart-title">Revenue Leakage by Failure Taxonomy</h3>
        <div>${reasonBars}</div>
      </div>

      <div class="chart-card">
        <h3 class="chart-title">Recovery Channel Conversion Efficacy</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px;">
          ${channelCards}
        </div>
      </div>
    </div>
  `;
}

// ============================================================================
// Event Wiring: Inspector Controls
// ============================================================================

function wireInspectorEvents(tx) {
  // Tab Switcher
  document.querySelectorAll('.inspector-tab').forEach(btn => {
    btn.addEventListener('click', (e) => {
      activeInspectorTab = e.currentTarget.getAttribute('data-tab');
      renderInspector();
    });
  });

  // Run Triage Action
  const btnTriage = document.getElementById('btn-run-triage');
  if (btnTriage) {
    btnTriage.addEventListener('click', async () => {
      btnTriage.disabled = true;
      btnTriage.textContent = 'Analyzing...';
      await engine.autoTriageTransaction(tx.id);
      showToast(`Diagnostic triage completed for ${tx.customer.name}`, 'info');
      renderInspector();
    });
  }

  // Open Comm Studio
  const btnComm = document.getElementById('btn-open-comm-studio');
  if (btnComm) {
    btnComm.addEventListener('click', () => {
      openCommStudioModal(tx);
    });
  }

  // Gateway Retry Action
  const btnRetry = document.getElementById('btn-exec-retry');
  if (btnRetry) {
    btnRetry.addEventListener('click', async () => {
      btnRetry.disabled = true;
      btnRetry.textContent = 'Retrying Gateway...';
      const success = await engine.executeSimulatedRetry(tx.id);
      if (success) {
        playSuccessChime();
        launchConfettiCelebration();
        showToast(`🎉 Successfully recovered ${tx.payment.currency} ${tx.payment.amount.toLocaleString()} from ${tx.customer.name}!`, 'success');
      } else {
        showToast(`Retry failed. Bank returned decline response.`, 'info');
      }
      renderInspector();
      renderKPIs();
    });
  }

  // Open Customer Checkout Sandbox
  const btnCheckout = document.getElementById('btn-open-checkout-sandbox');
  if (btnCheckout) {
    btnCheckout.addEventListener('click', () => {
      openCheckoutModal(tx);
    });
  }
}

// ============================================================================
// Modal 1: Communication Studio
// ============================================================================

function openCommStudioModal(tx) {
  const modal = document.getElementById('modal-comm-studio');
  if (!modal) return;

  let activeTone = 'empathetic';
  let activeChannel = 'whatsapp';

  const updatePreview = () => {
    const comms = generateAgentCommunications(tx, tx.agentStrategy, tx.mlAnalysis, activeTone);

    // WhatsApp
    const waText = document.getElementById('wa-text-content');
    if (waText) waText.textContent = comms.whatsapp;

    // Email
    const emailSubj = document.getElementById('email-subject-display');
    const emailBody = document.getElementById('email-body-display');
    if (emailSubj) emailSubj.textContent = comms.email.subject;
    if (emailBody) emailBody.innerHTML = comms.email.htmlBody;

    // SMS
    const smsText = document.getElementById('sms-text-display');
    if (smsText) smsText.textContent = comms.sms;
  };

  // Tone radio listeners
  modal.querySelectorAll('input[name="comm-tone"]').forEach(radio => {
    radio.onchange = (e) => {
      activeTone = e.target.value;
      updatePreview();
    };
  });

  // Channel tab listeners
  modal.querySelectorAll('.comm-tab-btn').forEach(btn => {
    btn.onclick = (e) => {
      modal.querySelectorAll('.comm-tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeChannel = btn.getAttribute('data-tab');

      document.getElementById('comm-preview-whatsapp').style.display = activeChannel === 'whatsapp' ? 'block' : 'none';
      document.getElementById('comm-preview-email').style.display = activeChannel === 'email' ? 'block' : 'none';
      document.getElementById('comm-preview-sms').style.display = activeChannel === 'sms' ? 'block' : 'none';
    };
  });

  // WhatsApp Paylink Button opens checkout
  const waPayBtn = document.getElementById('wa-preview-paylink-btn');
  if (waPayBtn) {
    waPayBtn.onclick = () => {
      modal.classList.remove('open');
      openCheckoutModal(tx);
    };
  }

  // Dispatch Action
  const btnDispatch = document.getElementById('btn-dispatch-comm');
  if (btnDispatch) {
    btnDispatch.onclick = () => {
      tx.status = 'CONTACTED';
      tx.timeline.push({
        id: `t_${Math.random().toString(36).substring(2, 8)}`,
        time: new Date().toISOString(),
        title: `Dispatched ${activeTone} message via ${activeChannel.toUpperCase()}`,
        detail: `Communication sent with secure 1-click PayLink.`,
        type: 'communication',
        agent: 'Customer Dunning Studio'
      });
      engine.notify();
      modal.classList.remove('open');
      showToast(`Message successfully dispatched to ${tx.customer.name}`, 'success');
      renderInspector();
    };
  }

  updatePreview();
  modal.classList.add('open');
}

// ============================================================================
// Modal 2: Customer Checkout Sandbox
// ============================================================================

function openCheckoutModal(tx) {
  const modal = document.getElementById('modal-customer-checkout');
  if (!modal) return;

  const elCompany = document.getElementById('checkout-customer-company');
  const elPlan = document.getElementById('checkout-plan-name');
  const elAmount = document.getElementById('checkout-amount-display');
  const elCardName = document.getElementById('checkout-card-name');

  if (elCompany) elCompany.textContent = tx.customer.company || tx.customer.name;
  if (elPlan) elPlan.textContent = `${tx.customer.plan} Subscription Renewal`;
  if (elAmount) elAmount.textContent = `${tx.payment.currency} ${tx.payment.amount.toLocaleString()}`;
  if (elCardName) elCardName.value = tx.customer.name;

  // Toggle Card vs UPI form
  const cardForm = document.getElementById('checkout-card-form');
  const upiForm = document.getElementById('checkout-upi-form');

  modal.querySelectorAll('input[name="checkout-method"]').forEach(radio => {
    radio.onchange = (e) => {
      if (e.target.value === 'card') {
        cardForm.style.display = 'block';
        upiForm.style.display = 'none';
      } else {
        cardForm.style.display = 'none';
        upiForm.style.display = 'block';
      }
    };
  });

  const btnSubmit = document.getElementById('btn-submit-customer-recovery');
  if (btnSubmit) {
    btnSubmit.onclick = async () => {
      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Processing Authorization...';

      const selectedMethod = modal.querySelector('input[name="checkout-method"]:checked').value;
      const paymentDetails = selectedMethod === 'card'
        ? { method: 'Updated Visa ending in 9482', brand: 'Visa' }
        : { method: 'Instant UPI AutoPay (okhdfcbank)', brand: 'UPI' };

      await engine.simulateCustomerPaymentResolution(tx.id, paymentDetails);

      playSuccessChime();
      launchConfettiCelebration();
      modal.classList.remove('open');
      btnSubmit.disabled = false;
      btnSubmit.textContent = 'Authorize & Settle Payment';

      showToast(`🎉 Revenue Recovered! ${tx.payment.currency} ${tx.payment.amount.toLocaleString()} captured.`, 'success');
      renderInspector();
      renderKPIs();
    };
  }

  modal.classList.add('open');
}

// ============================================================================
// Modal 3: Manual Payment Failure Injector
// ============================================================================

function openInjectFailureModal() {
  const modal = document.getElementById('modal-inject-failure');
  if (!modal) return;

  const customerSelect = document.getElementById('inject-customer-select');
  const reasonSelect = document.getElementById('inject-reason-select');

  if (customerSelect && customerSelect.children.length === 0) {
    CUSTOMER_PERSONAS.forEach((p, idx) => {
      const opt = document.createElement('option');
      opt.value = idx;
      opt.textContent = `${p.name} — ${p.company} (${p.plan}, LTV: $${p.ltv.toLocaleString()})`;
      customerSelect.appendChild(opt);
    });
  }

  if (reasonSelect && reasonSelect.children.length === 0) {
    Object.values(FAILURE_REASONS).forEach(r => {
      const opt = document.createElement('option');
      opt.value = r.code;
      opt.textContent = `${r.label} (${r.category.toUpperCase()})`;
      reasonSelect.appendChild(opt);
    });
  }

  const btnSubmit = document.getElementById('btn-submit-inject-failure');
  if (btnSubmit) {
    btnSubmit.onclick = () => {
      const personaIdx = Number(customerSelect.value) || 0;
      const reasonCode = reasonSelect.value;
      const amount = Number(document.getElementById('inject-amount-input').value) || 2499;
      const currency = document.getElementById('inject-currency-select').value || 'INR';

      const newTx = engine.injectFailure({
        persona: CUSTOMER_PERSONAS[personaIdx],
        reasonCode,
        amount,
        currency,
        minutesAgo: 0
      });

      selectedTransactionId = newTx.id;
      playAlertPing();
      modal.classList.remove('open');
      showToast(`Injected synthetic failure for ${newTx.customer.name}`, 'info');
      renderTransactionList();
      renderInspector();
      renderKPIs();
    };
  }

  modal.classList.add('open');
}

// ============================================================================
// Modal Close Handlers
// ============================================================================

function setupModalClosers() {
  document.querySelectorAll('[data-close-modal]').forEach(el => {
    el.addEventListener('click', (e) => {
      const modalId = e.currentTarget.getAttribute('data-close-modal');
      const modal = document.getElementById(modalId);
      if (modal) modal.classList.remove('open');
    });
  });

  // Close on backdrop click
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove('open');
      }
    });
  });
}

// ============================================================================
// Application Initialization
// ============================================================================

function initApp() {
  // 1. Seed dataset and Engine
  const seedDataset = createInitialSeedDataset(12);
  engine = new SimulationEngine(seedDataset, () => {
    renderKPIs();
    renderTransactionList();
    if (selectedTransactionId) {
      renderInspector();
    }
  });

  // 2. Start background stream
  engine.startAutoStream();

  // 3. Search and filter listeners
  const searchInput = document.getElementById('stream-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      activeSearchQuery = e.target.value;
      renderTransactionList();
    });
  }

  const filterPills = document.querySelectorAll('.filter-pill');
  filterPills.forEach(pill => {
    pill.addEventListener('click', (e) => {
      filterPills.forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      activeFilter = pill.getAttribute('data-filter');
      renderTransactionList();
    });
  });

  // 4. Stream toggle button
  const streamToggleBtn = document.getElementById('btn-stream-toggle');
  const streamText = document.getElementById('stream-btn-text');
  const pulseInd = document.getElementById('telemetry-pulse');
  const telemetryText = document.getElementById('telemetry-text');

  if (streamToggleBtn) {
    streamToggleBtn.addEventListener('click', () => {
      if (engine.isAutoStreamActive) {
        engine.stopAutoStream();
        if (streamText) streamText.textContent = 'Resume Stream';
        if (pulseInd) pulseInd.classList.add('paused');
        if (telemetryText) telemetryText.textContent = 'Stream Paused';
        showToast('Background simulation stream paused', 'info');
      } else {
        engine.startAutoStream();
        if (streamText) streamText.textContent = 'Pause Stream';
        if (pulseInd) pulseInd.classList.remove('paused');
        if (telemetryText) telemetryText.textContent = 'Agent Orchestrator Online';
        showToast('Background simulation stream active', 'info');
      }
    });
  }

  // 5. Sound toggle
  const soundToggleBtn = document.getElementById('btn-sound-toggle');
  const soundText = document.getElementById('sound-btn-text');
  if (soundToggleBtn) {
    soundToggleBtn.addEventListener('click', () => {
      isAudioEnabled = !isAudioEnabled;
      if (soundText) soundText.textContent = isAudioEnabled ? 'Audio On' : 'Muted';
      showToast(isAudioEnabled ? 'Sound alerts enabled' : 'Sound alerts muted', 'info');
    });
  }

  // 6. Header Buttons
  const btnInject = document.getElementById('btn-inject-failure');
  if (btnInject) btnInject.addEventListener('click', openInjectFailureModal);

  const btnRules = document.getElementById('btn-open-rules');
  if (btnRules) {
    btnRules.addEventListener('click', () => {
      const modalRules = document.getElementById('modal-rules');
      if (modalRules) modalRules.classList.add('open');
    });
  }

  const btnBulkTriage = document.getElementById('btn-bulk-triage');
  if (btnBulkTriage) {
    btnBulkTriage.addEventListener('click', async () => {
      const failed = engine.getAll().filter(t => t.status === 'FAILED');
      if (failed.length === 0) {
        showToast('All failures are already triaged!', 'info');
        return;
      }
      showToast(`Auto-triaging ${failed.length} failed payments...`, 'info');
      for (const t of failed) {
        await engine.autoTriageTransaction(t.id);
      }
      showToast('All pending payments triaged with active strategies', 'success');
      renderKPIs();
      renderTransactionList();
      renderInspector();
    });
  }

  setupModalClosers();

  // Initial render pass
  renderKPIs();
  renderTransactionList();
  renderInspector();
}

// Boot up once DOM is loaded
window.addEventListener('DOMContentLoaded', initApp);
