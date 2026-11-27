import React from 'react';

export default function KpiCard({ title, value, subtitle, icon: Icon, accent = 'cyan' }) {
  const accentMap = {
    cyan: 'from-cyan-500/20 to-blue-500/10 text-cyan-400 border-cyan-500/25',
    purple: 'from-purple-500/20 to-indigo-500/10 text-purple-400 border-purple-500/25',
    rose: 'from-rose-500/20 to-orange-500/10 text-rose-400 border-rose-500/25',
    amber: 'from-amber-500/20 to-orange-500/10 text-amber-400 border-amber-500/25',
    emerald: 'from-emerald-500/20 to-teal-500/10 text-emerald-400 border-emerald-500/25',
    blue: 'from-blue-500/20 to-indigo-500/10 text-blue-400 border-blue-500/25',
  };

  return (
    <div className="glass-card glass-card-interactive rounded-2xl p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            {title}
          </p>
          <h3 className="text-2xl font-bold text-white mt-2 tracking-tight font-mono">
            {value}
          </h3>
        </div>
        {Icon && (
          <div
            className={`w-11 h-11 rounded-xl bg-gradient-to-br border flex items-center justify-center shrink-0 ${
              accentMap[accent] || accentMap.cyan
            }`}
          >
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
      {subtitle && (
        <p className="text-xs text-slate-400 mt-3 pt-3 border-t border-slate-800/80">
          {subtitle}
        </p>
      )}
    </div>
  );
}
