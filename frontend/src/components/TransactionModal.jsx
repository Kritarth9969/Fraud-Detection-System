import React from 'react';
import { X, ShieldAlert, MapPin, CreditCard, Clock, User, Cpu } from 'lucide-react';
import { StatusBadge, RiskLevelBadge } from './StatusBadge';

export default function TransactionModal({ transaction, onClose }) {
  if (!transaction) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div className="glass-card w-full max-w-2xl rounded-2xl border border-slate-700/70 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-navy-900/90">
          <div>
            <p className="text-xs font-mono text-cyan-400">{transaction.transaction_id}</p>
            <h3 className="text-lg font-bold text-white mt-0.5">Transaction Risk Inspection</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Status & Amount Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-navy-950/70 border border-slate-800">
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-wider">Transaction Amount</p>
              <p className="text-3xl font-bold text-white font-mono mt-1">
                ${Number(transaction.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge isSuspicious={transaction.is_suspicious} />
              <RiskLevelBadge level={transaction.risk_level} />
              <div className="text-right pl-2 border-l border-slate-800">
                <p className="text-[11px] text-slate-400">Risk Score</p>
                <p className="text-lg font-bold font-mono text-white">
                  {transaction.risk_score} / 100
                </p>
              </div>
            </div>
          </div>

          {/* Metadata Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center gap-3">
              <User className="w-4 h-4 text-purple-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Customer ID</p>
                <p className="font-mono font-medium text-slate-100">{transaction.customer_id}</p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center gap-3">
              <Clock className="w-4 h-4 text-cyan-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Timestamp (UTC)</p>
                <p className="font-mono text-xs text-slate-100">
                  {new Date(transaction.transaction_date).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center gap-3">
              <CreditCard className="w-4 h-4 text-blue-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Type & Payment Method</p>
                <p className="font-medium text-slate-100">
                  {transaction.transaction_type.replace('_', ' ')} • {transaction.payment_method}
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 flex items-center gap-3">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-xs text-slate-400">Location & Merchant</p>
                <p className="font-medium text-slate-100">
                  {transaction.merchant} ({transaction.location})
                </p>
              </div>
            </div>
          </div>

          {/* Anomaly Explanation Box */}
          <div
            className={`p-4 rounded-xl border ${
              transaction.is_suspicious
                ? 'bg-rose-950/25 border-rose-500/30'
                : 'bg-emerald-950/20 border-emerald-500/25'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <ShieldAlert
                className={`w-4 h-4 ${
                  transaction.is_suspicious ? 'text-rose-400' : 'text-emerald-400'
                }`}
              />
              <h4 className="text-sm font-semibold text-white">
                {transaction.is_suspicious
                  ? 'Potential Risk Indicators Detected'
                  : 'Statistical & Behavioral Assessment'}
              </h4>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {transaction.anomaly_explanation}
            </p>
            {transaction.anomaly_flags?.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {transaction.anomaly_flags.map((flag) => (
                  <span
                    key={flag}
                    className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-slate-900/90 text-amber-300 border border-amber-500/30"
                  >
                    {flag}
                  </span>
                ))}
              </div>
            )}
            {transaction.is_suspicious && (
              <p className="text-[11px] text-slate-400 mt-3 italic">
                Note: Anomalies indicate statistical or behavioral risk requiring analyst review, not automatically confirmed fraud.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between text-xs text-slate-500 pt-2">
            <span className="flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5" /> Device ID: {transaction.device_id || 'N/A'}
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium transition-colors"
            >
              Close Inspector
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
