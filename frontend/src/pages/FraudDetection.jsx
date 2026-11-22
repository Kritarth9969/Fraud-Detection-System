import { useState } from 'react'
import { predictSingle } from '../services/api'
import { ShieldX, ShieldCheck, AlertCircle, Zap } from 'lucide-react'

const CATEGORIES = ['Electronics', 'Groceries', 'Travel', 'Entertainment', 'Healthcare', 'Clothing', 'Restaurants', 'Gas', 'Online Shopping', 'ATM Withdrawal', 'Wire Transfer', 'Cryptocurrency']
const COUNTRY_RISKS = [
  { value: 0, label: '0 — Very Low Risk' },
  { value: 1, label: '1 — Low Risk' },
  { value: 2, label: '2 — Medium Risk' },
  { value: 3, label: '3 — High Risk' },
  { value: 4, label: '4 — Very High Risk' },
]

const DEFAULT_FORM = {
  amount: '', category: 'Electronics', country_risk: 0,
  velocity: 1, account_age: 365, hour: 12, new_device: false, vpn: false,
}

function RiskMeter({ score }) {
  const color = score >= 70 ? '#f87171' : score >= 40 ? '#f59e0b' : '#34d399'
  return (
    <div className="mb-4">
      <div className="flex justify-between text-sm mb-1">
        <span className="text-slate-400">Risk Score</span>
        <span className="font-bold" style={{ color }}>{score?.toFixed(1)}</span>
      </div>
      <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${score}%`, backgroundColor: color }} />
      </div>
      <div className="flex justify-between text-xs text-slate-500 mt-1">
        <span>0 — Safe</span><span>50</span><span>100 — High Risk</span>
      </div>
    </div>
  )
}

export default function FraudDetection() {
  const [form, setForm] = useState(DEFAULT_FORM)
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm(f => ({ ...f, [name]: type === 'checkbox' ? checked : value }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError(null); setResult(null)
    try {
      const payload = {
        amount: parseFloat(form.amount),
        category: form.category,
        country_risk: parseInt(form.country_risk),
        velocity: parseInt(form.velocity),
        account_age: parseInt(form.account_age),
        hour: parseInt(form.hour),
        new_device: form.new_device,
        vpn: form.vpn,
      }
      const res = await predictSingle(payload)
      setResult(res.data)
    } catch (err) {
      setError(err?.response?.data?.detail || err.message)
    } finally {
      setLoading(false)
    }
  }

  const isFraud = result?.is_fraud

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">Fraud Detection</h2>
        <p className="text-slate-400 text-sm">Enter transaction details to get an ML-based fraud prediction</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Form */}
        <div className="card p-6">
          <h3 className="text-white font-semibold mb-5">Transaction Details</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Amount ($) *</label>
                <input
                  name="amount" required type="number" min="0.01" step="0.01"
                  value={form.amount} onChange={handleChange}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  placeholder="e.g. 2500"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Hour (0–23)</label>
                <input
                  name="hour" type="number" min="0" max="23"
                  value={form.hour} onChange={handleChange}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Category</label>
              <select
                name="category" value={form.category} onChange={handleChange}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1.5">Country Risk Level</label>
              <select
                name="country_risk" value={form.country_risk} onChange={handleChange}
                className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
              >
                {COUNTRY_RISKS.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Transaction Velocity</label>
                <input
                  name="velocity" type="number" min="1" max="100"
                  value={form.velocity} onChange={handleChange}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                  placeholder="Transactions per hour"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-400 mb-1.5">Account Age (days)</label>
                <input
                  name="account_age" type="number" min="0"
                  value={form.account_age} onChange={handleChange}
                  className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-6">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="new_device" checked={form.new_device} onChange={handleChange} className="w-4 h-4 accent-blue-500" />
                <span className="text-sm text-slate-300">New Device</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" name="vpn" checked={form.vpn} onChange={handleChange} className="w-4 h-4 accent-blue-500" />
                <span className="text-sm text-slate-300">VPN/Proxy Detected</span>
              </label>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-sm text-red-400 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full flex items-center justify-center gap-2">
              <Zap className="w-4 h-4" />
              {loading ? 'Analyzing…' : 'Predict Fraud Risk'}
            </button>
          </form>
        </div>

        {/* Result */}
        <div className="card p-6">
          <h3 className="text-white font-semibold mb-5">Prediction Result</h3>
          {!result && !loading && (
            <div className="flex flex-col items-center justify-center h-64 gap-3 text-center">
              <div className="w-16 h-16 rounded-full bg-slate-700 flex items-center justify-center">
                <Zap className="w-7 h-7 text-slate-500" />
              </div>
              <p className="text-slate-400">Fill in transaction details and click <strong className="text-slate-300">Predict</strong> to get a result</p>
            </div>
          )}
          {loading && (
            <div className="flex flex-col items-center justify-center h-64 gap-3">
              <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <p className="text-slate-400 text-sm">Analyzing transaction…</p>
            </div>
          )}
          {result && (
            <div className="space-y-5">
              {/* Verdict */}
              <div className={`rounded-xl p-5 border ${isFraud ? 'bg-red-500/10 border-red-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                <div className="flex items-center gap-3">
                  {isFraud
                    ? <ShieldX className="w-10 h-10 text-red-400" />
                    : <ShieldCheck className="w-10 h-10 text-emerald-400" />}
                  <div>
                    <div className={`text-2xl font-bold ${isFraud ? 'text-red-400' : 'text-emerald-400'}`}>{result.verdict}</div>
                    <div className="text-sm text-slate-400">Model: {result.model_used} · Confidence: {(result.confidence * 100).toFixed(1)}%</div>
                  </div>
                </div>
              </div>

              {/* Risk meter */}
              <RiskMeter score={result.risk_score} />

              {/* Reasons */}
              {result.reasons?.length > 0 && (
                <div>
                  <h4 className="text-sm text-slate-400 mb-2 font-medium">Risk Factors</h4>
                  <ul className="space-y-1">
                    {result.reasons.map((r, i) => (
                      <li key={i} className="text-sm text-slate-300 flex items-start gap-2">
                        <AlertCircle className="w-3.5 h-3.5 text-amber-400 mt-0.5 flex-shrink-0" />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Feature importance */}
              {result.feature_importance?.length > 0 && (
                <div>
                  <h4 className="text-sm text-slate-400 mb-2 font-medium">Feature Importance</h4>
                  <div className="space-y-2">
                    {result.feature_importance.slice(0, 6).map((f, i) => (
                      <div key={i}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-300">{f.feature}</span>
                          <span className="text-slate-400">{(f.importance * 100).toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
                          <div className="h-full bg-blue-500 rounded-full" style={{ width: `${f.importance * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
