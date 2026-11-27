import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

export function StatusBadge({ isSuspicious }) {
  if (isSuspicious) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
        <AlertTriangle className="w-3.5 h-3.5" />
        Suspicious
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
      <CheckCircle2 className="w-3.5 h-3.5" />
      Legitimate
    </span>
  );
}

export function RiskLevelBadge({ level }) {
  const styles = {
    Critical: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    High: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    Medium: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    Low: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold border ${
        styles[level] || styles.Low
      }`}
    >
      {level}
    </span>
  );
}
