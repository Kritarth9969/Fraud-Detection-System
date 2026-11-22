import { useState, useCallback } from 'react'
import { useApi } from '../hooks/useApi'
import { getMlMetrics, retrainModel } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorState from '../components/ErrorState'
import {
  Brain, Activity, RefreshCw,
} from 'lucide-react'
import { RadialBarChart, RadialBar, ResponsiveContainer, PolarAngleAxis } from 'recharts'

function MetricGauge({ label, value }) {
  const pct = (value * 100).toFixed(1)
  const color = value >= 0.9 ? '#34d399' : value >= 0.75 ? '#f59e0b' : '#f87171'
  const data = [{ value: parseFloat(pct), fill: color }]
  return (
    <div className="flex flex-col items-center">
      <div className="w-24 h-24 relative">
        <ResponsiveContainer width="100%" height="100%">
          <RadialBarChart cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" data={data} startAngle={90} endAngle={-270}>
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar background={{ fill: '#1e293b' }} dataKey="value" angleAxisId={0} cornerRadius={4} />
          </RadialBarChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-sm font-bold" style={{ color }}>{pct}%</span>
        </div>
      </div>
      <span className="text-xs text-slate-400 mt-1 text-center">{label}</span>
    </div>
  )
}

function ConfusionMatrix({ cm }) {
  if (!cm) return null
  const { tn, fp, fn, tp } = cm
  const total = tn + fp + fn + tp
  const cells = [
    { label: 'True Neg', value: tn, color: 'text-emerald-400 bg-emerald-500/10', sub: 'Correctly identified legit' },
    { label: 'False Pos', value: fp, color: 'text-amber-400 bg-amber-500/10', sub: 'Legit flagged as fraud' },
    { label: 'False Neg', value: fn, color: 'text-red-400 bg-red-500/10', sub: 'Fraud missed' },
    { label: 'True Pos', value: tp, color: 'text-blue-400 bg-blue-500/10', sub: 'Correctly identified fraud' },
  ]
  return (
    <div>
      <h4 className="text-sm text-slate-400 mb-3 font-medium">Confusion Matrix — {total.toLocaleString()} test samples</h4>
      <div className="grid grid-cols-2 gap-3">
        {cells.map(c => (
          <div key={c.label} className={`rounded-lg p-4 ${c.color}`}>
            <div className="text-2xl font-bold">{c.value.toLocaleString()}</div>
            <div className="text-xs font-medium mt-0.5">{c.label}</div>
            <div className="text-xs opacity-70 mt-0.5">{c.sub}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default function RiskAnalysis() {
  const metricsFn = useCallback(() => getMlMetrics(), [])
  const { data: metrics, loading, error, refetch } = useApi(metricsFn)
  const [retraining, setRetraining] = useState(false)

  const handleRetrain = async () => {
    if (!confirm('This will retrain the ML model on current database data. Continue?')) return
    setRetraining(true)
    try {
      await retrainModel()
      refetch()
      alert('Model retrained successfully!')
    } catch (e) {
      alert('Retraining failed: ' + (e?.response?.data?.detail || e.message))
    } finally {
      setRetraining(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Risk Analysis & ML Metrics</h2>
          <p className="text-slate-400 text-sm">Model performance evaluated on real test data</p>
        </div>
        <button onClick={refetch} className="btn-secondary flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {loading ? (
        <LoadingSpinner />
      ) : error ? (
        <ErrorState message={error} onRetry={refetch} />
      ) : metrics ? (
        <>
          {/* Model info */}
          <div className="card p-5 flex flex-wrap items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
              <Brain className="w-6 h-6 text-blue-400" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-white font-bold text-lg">{metrics.model_name}</div>
              <div className="text-slate-400 text-sm">
                Trained {metrics.training_date ? new Date(metrics.training_date).toLocaleDateString() : 'N/A'} ·{' '}
                {metrics.training_samples?.toLocaleString()} train / {metrics.test_samples?.toLocaleString()} test samples
              </div>
            </div>
            <button
              onClick={handleRetrain}
              disabled={retraining}
              className="btn-primary flex items-center gap-2 text-sm"
            >
              <Activity className="w-4 h-4" />
              {retraining ? 'Retraining…' : 'Retrain Model'}
            </button>
          </div>

          {/* Gauges */}
          <div className="card p-6">
            <h3 className="text-white font-semibold mb-5">Performance Metrics</h3>
            <div className="flex flex-wrap justify-around gap-6">
              <MetricGauge label="Accuracy" value={metrics.accuracy} />
              <MetricGauge label="Precision" value={metrics.precision} />
              <MetricGauge label="Recall" value={metrics.recall} />
              <MetricGauge label="F1 Score" value={metrics.f1_score} />
              <MetricGauge label="ROC-AUC" value={metrics.roc_auc} />
            </div>
          </div>

          {/* Confusion Matrix + features */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="card p-5">
              <ConfusionMatrix cm={metrics.confusion_matrix} />
            </div>
            <div className="card p-5">
              <h4 className="text-sm text-slate-400 mb-3 font-medium">
                Features Used ({metrics.feature_names?.length})
              </h4>
              <div className="flex flex-wrap gap-2">
                {metrics.feature_names?.map(f => (
                  <span key={f} className="px-2 py-1 bg-slate-700 text-slate-300 text-xs rounded">{f}</span>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
