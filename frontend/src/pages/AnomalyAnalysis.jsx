import React, { useEffect, useState } from 'react';
import { ShieldAlert, Info, BarChart3, Eye } from 'lucide-react';
import { fetchAnomalies } from '../services/api';
import { RiskLevelBadge, StatusBadge } from '../components/StatusBadge';
import TransactionModal from '../components/TransactionModal';

export default function AnomalyAnalysis() {
  const [data, setData] = useState(null);
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState(null);

  useEffect(() => {
    setLoading(true);
    fetchAnomalies({ risk_level: riskFilter })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [riskFilter]);

  const summary = data?.summary || {};

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">
          Fraud Detection & Anomaly Analysis
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Statistical outlier detection (IQR & Z-Score), behavioral velocity checks, and multivariate Isolation Forest scoring
        </p>
      </div>

      {/* Important Analytical Disclaimer Banner */}
      <div className="glass-card rounded-2xl p-4 border border-cyan-500/30 bg-cyan-950/20 flex items-start gap-3">
        <Info className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
        <div className="text-sm text-slate-300">
          <strong className="text-white">Analytical Interpretation:</strong> Flagged anomalies represent{' '}
          <span className="text-cyan-300 font-medium">potential risk indicators</span> based on statistical deviation and behavioral patterns—not automatically confirmed fraud. Each record includes a human-readable explanation for analyst review.
        </div>
      </div>

      {/* Statistical Threshold Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">IQR Upper Threshold</p>
          <p className="text-2xl font-bold text-white font-mono mt-1">
            ${(summary.iqr_upper_threshold ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">Q3 + 1.5 × IQR outlier boundary</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Mean & Std Dev</p>
          <p className="text-2xl font-bold text-white font-mono mt-1">
            ${(summary.mean_amount ?? 0).toLocaleString()}
          </p>
          <p className="text-xs text-slate-500 mt-1">σ = ${(summary.std_amount ?? 0).toLocaleString()}</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Z-Score Cutoff</p>
          <p className="text-2xl font-bold text-purple-400 font-mono mt-1">
            &gt; {summary.z_score_cutoff ?? 2.5}σ
          </p>
          <p className="text-xs text-slate-500 mt-1">Standard deviations above mean</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Flagged Anomalies</p>
          <p className="text-2xl font-bold text-rose-400 font-mono mt-1">
            {summary.total_flagged ?? 0} / {summary.total_analyzed ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1">Transactions requiring review</p>
        </div>
      </div>

      {/* Risk Level Filter Pills */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-purple-400" />
          <span className="text-sm font-semibold text-white">Filter by Risk Level:</span>
          {['ALL', 'Critical', 'High', 'Medium'].map((lvl) => (
            <button
              key={lvl}
              onClick={() => setRiskFilter(lvl)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                riskFilter === lvl
                  ? 'bg-purple-600 text-white shadow-lg shadow-purple-500/25'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
      </div>

      {/* Flagged Transactions with Explanations */}
      <div className="space-y-3">
        {loading ? (
          <div className="glass-card rounded-2xl p-8 text-center text-slate-400">
            Running anomaly inspection...
          </div>
        ) : (data?.flagged_transactions || []).length === 0 ? (
          <div className="glass-card rounded-2xl p-8 text-center text-slate-400">
            No flagged transactions found for this risk level.
          </div>
        ) : (
          (data?.flagged_transactions || []).map((tx) => (
            <div
              key={tx.transaction_id}
              className="glass-card glass-card-interactive rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-l-4 border-l-rose-500"
            >
              <div className="space-y-2 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-sm font-bold text-cyan-400">
                    {tx.transaction_id}
                  </span>
                  <StatusBadge isSuspicious={tx.is_suspicious} />
                  <RiskLevelBadge level={tx.risk_level} />
                  <span className="text-xs font-mono text-slate-400">
                    Score: <strong className="text-white">{tx.risk_score}/100</strong>
                  </span>
                  <span className="text-xs text-slate-500">
                    • {tx.customer_id} • {tx.location}
                  </span>
                </div>

                <p className="text-sm text-slate-200 flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  <span>{tx.anomaly_explanation}</span>
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {(tx.anomaly_flags || []).map((flag) => (
                    <span
                      key={flag}
                      className="px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-[11px] font-mono text-amber-300"
                    >
                      {flag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4 lg:pl-4 lg:border-l lg:border-slate-800 shrink-0">
                <div className="text-right">
                  <p className="text-xs text-slate-400">Amount</p>
                  <p className="text-lg font-bold font-mono text-white">
                    ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <button
                  onClick={() => setSelectedTx(tx)}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" /> Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <TransactionModal transaction={selectedTx} onClose={() => setSelectedTx(null)} />
    </div>
  );
}
