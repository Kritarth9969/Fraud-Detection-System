import { useCallback } from 'react'
import { useApi } from '../hooks/useApi'
import { getDashboardStats, getMlMetrics, exportCsv } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import { Download, FileBarChart, Shield, TrendingUp, AlertTriangle } from 'lucide-react'

function StatRow({ label, value }) {
  return (
    <div className="flex justify-between py-2 border-b border-slate-700/50 last:border-0">
      <span className="text-slate-400 text-sm">{label}</span>
      <span className="text-white text-sm font-medium">{value}</span>
    </div>
  )
}

export default function Reports() {
  const statsFn = useCallback(() => getDashboardStats(), [])
  const metricsFn = useCallback(() => getMlMetrics(), [])
  const { data: stats, loading: sLoad } = useApi(statsFn)
  const { data: metrics, loading: mLoad } = useApi(metricsFn)

  const handleExport = async () => {
    try {
      const res = await exportCsv()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url; a.download = 'fraudguard_transactions.csv'; a.click()
      window.URL.revokeObjectURL(url)
    } catch (e) { alert('Export failed') }
  }

  const fmt = (n, type) => {
    if (n == null) return '—'
    if (type === 'currency') return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    if (type === 'percent') return Number(n).toFixed(2) + '%'
    if (type === 'pct100') return (Number(n) * 100).toFixed(2) + '%'
    return Number(n).toLocaleString()
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Reports & Export</h2>
          <p className="text-slate-400 text-sm">Summary statistics and data export</p>
        </div>
        <button onClick={handleExport} className="btn-primary flex items-center gap-2">
          <Download className="w-4 h-4" /> Export All Transactions (CSV)
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Transaction Summary */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <FileBarChart className="w-4 h-4 text-blue-400" />
            <h3 className="text-white font-semibold">Transaction Summary</h3>
          </div>
          {sLoad ? <LoadingSpinner /> : stats ? (
            <div>
              <StatRow label="Total Transactions" value={fmt(stats.total_transactions)} />
              <StatRow label="Fraud Transactions" value={fmt(stats.fraud_count)} />
              <StatRow label="Legitimate Transactions" value={fmt(stats.legitimate_count)} />
              <StatRow label="High-Risk Transactions" value={fmt(stats.high_risk_count)} />
              <StatRow label="Fraud Detection Rate" value={fmt(stats.detection_rate, 'percent')} />
              <StatRow label="Total Transaction Amount" value={fmt(stats.total_amount, 'currency')} />
              <StatRow label="Total Fraud Amount" value={fmt(stats.fraud_amount, 'currency')} />
              <StatRow label="Legitimate Amount" value={fmt(stats.legitimate_amount, 'currency')} />
              <StatRow label="Avg Transaction Amount" value={fmt(stats.avg_transaction_amount, 'currency')} />
              <StatRow label="Pending Alerts" value={fmt(stats.pending_alerts)} />
            </div>
          ) : <p className="text-slate-500 text-sm">No data available</p>}
        </div>

        {/* ML Model Summary */}
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4">
            <Shield className="w-4 h-4 text-emerald-400" />
            <h3 className="text-white font-semibold">ML Model Summary</h3>
          </div>
          {mLoad ? <LoadingSpinner /> : metrics ? (
            <div>
              <StatRow label="Model Name" value={metrics.model_name} />
              <StatRow label="Training Date" value={metrics.training_date ? new Date(metrics.training_date).toLocaleString() : '—'} />
              <StatRow label="Training Samples" value={fmt(metrics.training_samples)} />
              <StatRow label="Test Samples" value={fmt(metrics.test_samples)} />
              <StatRow label="Accuracy" value={fmt(metrics.accuracy, 'pct100')} />
              <StatRow label="Precision" value={fmt(metrics.precision, 'pct100')} />
              <StatRow label="Recall" value={fmt(metrics.recall, 'pct100')} />
              <StatRow label="F1 Score" value={fmt(metrics.f1_score, 'pct100')} />
              <StatRow label="ROC-AUC" value={fmt(metrics.roc_auc, 'pct100')} />
              <StatRow label="Features Count" value={fmt(metrics.feature_names?.length)} />
            </div>
          ) : <p className="text-slate-500 text-sm">No model data available</p>}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card p-5">
        <h3 className="text-white font-semibold mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button onClick={handleExport} className="btn-secondary flex items-center gap-2 justify-center py-3">
            <Download className="w-4 h-4" /> Export Transactions CSV
          </button>
          <a href="/docs" target="_blank" rel="noopener noreferrer" className="btn-secondary flex items-center gap-2 justify-center py-3">
            <FileBarChart className="w-4 h-4" /> API Documentation
          </a>
          <a href="/health" target="_blank" rel="noopener noreferrer" className="btn-secondary flex items-center gap-2 justify-center py-3">
            <TrendingUp className="w-4 h-4" /> System Health
          </a>
        </div>
      </div>
    </div>
  )
}
