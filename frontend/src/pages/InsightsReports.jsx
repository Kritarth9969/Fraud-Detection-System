import React, { useEffect, useState } from 'react';
import { Lightbulb, TrendingUp, Download, CheckCircle, AlertTriangle } from 'lucide-react';
import { fetchInsights, getExportUrl } from '../services/api';

export default function InsightsReports() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInsights()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        Generating analytical insights...
      </div>
    );
  }

  const findings = data?.findings || [];
  const recommendations = data?.recommendations || [];
  const metrics = data?.summary_metrics || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Data Insights & Analytical Reports
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Automated exploratory findings and actionable risk-mitigation recommendations derived from PostgreSQL data
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={getExportUrl({ status: 'Suspicious' })}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/35 text-rose-300 text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4" /> Export Suspicious CSV
          </a>
          <a
            href={getExportUrl()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/35 text-cyan-300 text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4" /> Export Full Report CSV
          </a>
        </div>
      </div>

      {/* Quick Statistical Benchmark */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Avg Legitimate Amount</p>
          <p className="text-2xl font-bold font-mono text-emerald-400 mt-1">
            ${(metrics.avg_legitimate_amount ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Avg Suspicious Amount</p>
          <p className="text-2xl font-bold font-mono text-rose-400 mt-1">
            ${(metrics.avg_suspicious_amount ?? 0).toLocaleString()}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Highest-Risk Channel</p>
          <p className="text-xl font-bold text-amber-400 mt-1">{metrics.top_risk_type || '-'}</p>
        </div>
        <div className="glass-card rounded-2xl p-4">
          <p className="text-xs text-slate-400 uppercase font-semibold">Peak Anomaly Month</p>
          <p className="text-2xl font-bold font-mono text-purple-400 mt-1">
            {metrics.peak_month || '-'}
          </p>
        </div>
      </div>

      {/* Automated Analytical Findings */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 mb-2">
          <TrendingUp className="w-5 h-5 text-cyan-400" />
          <h3 className="text-lg font-bold text-white">Key Dataset Findings</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {findings.map((item, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-navy-950/70 border border-slate-800 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <h4 className="text-sm font-semibold text-cyan-300">{item.question}</h4>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                  {item.metric}
                </span>
              </div>
              <p className="text-sm text-slate-300 leading-relaxed">{item.answer}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Business Recommendations */}
      <div className="glass-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2.5 mb-2">
          <Lightbulb className="w-5 h-5 text-amber-400" />
          <h3 className="text-lg font-bold text-white">Actionable Risk & Business Recommendations</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec, idx) => (
            <div
              key={idx}
              className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 flex items-start gap-3"
            >
              {rec.priority === 'High' ? (
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-sm font-bold text-white">{rec.title}</h4>
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${
                      rec.priority === 'High'
                        ? 'bg-rose-500/20 text-rose-300'
                        : 'bg-blue-500/20 text-blue-300'
                    }`}
                  >
                    {rec.priority} Priority
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{rec.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
