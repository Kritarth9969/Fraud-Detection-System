import { useCallback } from 'react'
import { useApi } from '../hooks/useApi'
import { getDashboardStats, getDashboardCharts } from '../services/api'
import KpiCard from '../components/KpiCard'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorState from '../components/ErrorState'
import FraudTrendChart from '../charts/FraudTrendChart'
import CategoryChart from '../charts/CategoryChart'
import HourlyChart from '../charts/HourlyChart'
import RiskDistChart from '../charts/RiskDistChart'
import LocationChart from '../charts/LocationChart'
import {
  Activity, ShieldX, ShieldCheck, TrendingUp,
  DollarSign, AlertTriangle, BarChart2, Zap,
  RefreshCw,
} from 'lucide-react'

function fmt(n, type = 'number') {
  if (n == null) return '—'
  if (type === 'currency') return '$' + Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  if (type === 'percent') return Number(n).toFixed(1) + '%'
  return Number(n).toLocaleString()
}

export default function Dashboard() {
  const statsFn = useCallback(() => getDashboardStats(), [])
  const chartsFn = useCallback(() => getDashboardCharts(), [])

  const { data: stats, loading: sLoad, error: sErr, refetch: sRefetch } = useApi(statsFn)
  const { data: charts, loading: cLoad, error: cErr, refetch: cRefetch } = useApi(chartsFn)

  const kpis = [
    { icon: Activity, label: 'Total Transactions', value: fmt(stats?.total_transactions), color: 'blue' },
    { icon: ShieldX, label: 'Fraud Transactions', value: fmt(stats?.fraud_count), color: 'red' },
    { icon: ShieldCheck, label: 'Legitimate Transactions', value: fmt(stats?.legitimate_count), color: 'emerald' },
    { icon: TrendingUp, label: 'Fraud Detection Rate', value: fmt(stats?.detection_rate, 'percent'), color: 'amber' },
    { icon: DollarSign, label: 'Total Transaction Amount', value: fmt(stats?.total_amount, 'currency'), color: 'purple' },
    { icon: AlertTriangle, label: 'Potential Fraud Loss', value: fmt(stats?.fraud_amount, 'currency'), color: 'orange' },
    { icon: BarChart2, label: 'Avg Transaction Amount', value: fmt(stats?.avg_transaction_amount, 'currency'), color: 'cyan' },
    { icon: Zap, label: 'High-Risk Transactions', value: fmt(stats?.high_risk_count), color: 'pink' },
  ]

  if (sErr && cErr) return <ErrorState message={sErr} onRetry={() => { sRefetch(); cRefetch() }} />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Analytics Overview</h2>
          <p className="text-slate-400 text-sm mt-0.5">Real-time fraud detection metrics</p>
        </div>
        <button
          onClick={() => { sRefetch(); cRefetch() }}
          className="btn-secondary flex items-center gap-2 text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Refresh
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => (
          <KpiCard key={k.label} {...k} loading={sLoad} />
        ))}
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="card p-5 xl:col-span-2">
          <h3 className="text-white font-semibold mb-4">Monthly Fraud Trends</h3>
          {cLoad ? <LoadingSpinner /> : cErr ? <ErrorState message={cErr} onRetry={cRefetch} /> : <FraudTrendChart data={charts?.trend} />}
        </div>
        <div className="card p-5">
          <h3 className="text-white font-semibold mb-4">Fraud by Location</h3>
          {cLoad ? <LoadingSpinner /> : cErr ? <ErrorState message={cErr} onRetry={cRefetch} /> : <LocationChart data={charts?.fraud_by_location} />}
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="card p-5 xl:col-span-2">
          <h3 className="text-white font-semibold mb-4">Fraud by Category</h3>
          {cLoad ? <LoadingSpinner /> : cErr ? <ErrorState message={cErr} onRetry={cRefetch} /> : <CategoryChart data={charts?.category_distribution} />}
        </div>
        <div className="card p-5">
          <h3 className="text-white font-semibold mb-4">Risk Score Distribution</h3>
          {cLoad ? <LoadingSpinner /> : cErr ? <ErrorState message={cErr} onRetry={cRefetch} /> : <RiskDistChart data={charts?.risk_distribution} />}
        </div>
      </div>

      {/* Hourly chart */}
      <div className="card p-5">
        <h3 className="text-white font-semibold mb-4">Hourly Fraud Distribution</h3>
        {cLoad ? <LoadingSpinner /> : cErr ? <ErrorState message={cErr} onRetry={cRefetch} /> : <HourlyChart data={charts?.hourly_distribution} />}
      </div>
    </div>
  )
}
