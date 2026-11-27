import React, { useEffect, useState, useCallback } from 'react';
import {
  Activity,
  DollarSign,
  ShieldAlert,
  Percent,
  AlertOctagon,
  CheckCircle2,
  Filter,
  RotateCcw,
  Eye,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  BarChart,
  Bar,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { fetchDashboard } from '../services/api';
import KpiCard from '../components/KpiCard';
import { StatusBadge, RiskLevelBadge } from '../components/StatusBadge';
import TransactionModal from '../components/TransactionModal';

const PIE_COLORS = ['#10b981', '#f43f5e'];

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-navy-900/95 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs shadow-xl">
      {label && <p className="font-semibold text-slate-200 mb-1">{label}</p>}
      {payload.map((entry, idx) => (
        <p key={idx} className="flex items-center gap-2 text-slate-300">
          <span
            className="w-2 h-2 rounded-full"
            style={{ backgroundColor: entry.color || entry.fill }}
          />
          <span>{entry.name}:</span>
          <span className="font-mono font-semibold text-white">
            {typeof entry.value === 'number' ? entry.value.toLocaleString() : entry.value}
          </span>
        </p>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);

  const [filters, setFilters] = useState({
    transaction_type: 'ALL',
    location: 'ALL',
    month: 'ALL',
    status: 'ALL',
  });

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDashboard(filters);
      setData(res);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load dashboard analytics.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const resetFilters = () =>
    setFilters({ transaction_type: 'ALL', location: 'ALL', month: 'ALL', status: 'ALL' });

  if (loading && !data) {
    return (
      <div className="flex items-center justify-center h-96 text-slate-400">
        <div className="flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-cyan-400 border-t-transparent rounded-full animate-spin" />
          <span>Loading financial analytics...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card rounded-2xl p-6 border border-rose-500/30 text-rose-300">
        {error}
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const opts = data?.filter_options || { types: [], locations: [], months: [] };

  return (
    <div className="space-y-6">
      {/* Page Header & Filters */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Executive Risk & Fraud Dashboard
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Real-time statistical monitoring and anomaly intelligence across financial transactions
          </p>
        </div>

        {/* Interactive Dashboard Filters */}
        <div className="glass-card rounded-2xl p-3 flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-400 px-2">
            <Filter className="w-3.5 h-3.5" /> Filters
          </div>

          <select
            value={filters.month}
            onChange={(e) => setFilters((f) => ({ ...f, month: e.target.value }))}
            className="bg-navy-950 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Months</option>
            {opts.months.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>

          <select
            value={filters.transaction_type}
            onChange={(e) => setFilters((f) => ({ ...f, transaction_type: e.target.value }))}
            className="bg-navy-950 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Types</option>
            {opts.types.map((t) => (
              <option key={t} value={t}>
                {t.replace('_', ' ')}
              </option>
            ))}
          </select>

          <select
            value={filters.location}
            onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
            className="bg-navy-950 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Locations</option>
            {opts.locations.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>

          <select
            value={filters.status}
            onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
            className="bg-navy-950 border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="Legitimate">Legitimate</option>
            <option value="Suspicious">Suspicious</option>
          </select>

          <button
            onClick={resetFilters}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Reset Filters"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 6 Required KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Total Transactions"
          value={kpis.total_transactions?.toLocaleString() ?? '0'}
          subtitle={`Avg $${kpis.avg_transaction_amount?.toLocaleString() ?? 0}`}
          icon={Activity}
          accent="cyan"
        />
        <KpiCard
          title="Total Volume"
          value={`$${(kpis.total_amount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          subtitle={`Max $${(kpis.max_transaction_amount ?? 0).toLocaleString()}`}
          icon={DollarSign}
          accent="blue"
        />
        <KpiCard
          title="Suspicious Txns"
          value={kpis.suspicious_transactions?.toLocaleString() ?? '0'}
          subtitle="Flagged for review"
          icon={ShieldAlert}
          accent="rose"
        />
        <KpiCard
          title="Fraud / Risk Rate"
          value={`${kpis.fraud_percentage ?? 0}%`}
          subtitle="Of filtered volume"
          icon={Percent}
          accent="amber"
        />
        <KpiCard
          title="Suspicious Amount"
          value={`$${(kpis.total_suspicious_amount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          subtitle="Potential risk exposure"
          icon={AlertOctagon}
          accent="purple"
        />
        <KpiCard
          title="Legitimate Txns"
          value={kpis.legitimate_transactions?.toLocaleString() ?? '0'}
          subtitle="Within normal bounds"
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      {/* Charts Row 1: Monthly Trends + Fraud vs Legitimate */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">Monthly Transaction Trends</h3>
            <p className="text-xs text-slate-400">Legitimate vs. Suspicious transaction volume over time</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.monthly_trends || []}>
                <defs>
                  <linearGradient id="legitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="suspGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="legitimate"
                  name="Legitimate"
                  stroke="#06b6d4"
                  fill="url(#legitGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="suspicious"
                  name="Suspicious"
                  stroke="#f43f5e"
                  fill="url(#suspGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">Fraud vs Legitimate</h3>
            <p className="text-xs text-slate-400">Overall classification split</p>
          </div>
          <div className="h-72 flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.fraud_vs_legitimate || []}
                  cx="50%"
                  cy="45%"
                  innerRadius={62}
                  outerRadius={92}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {(data?.fraud_vs_legitimate || []).map((entry, idx) => (
                    <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2: Fraud Detection Trends + Amount Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">Fraud Detection Rate Trends</h3>
            <p className="text-xs text-slate-400">Monthly suspicious transaction percentage (%)</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data?.fraud_detection_trends || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} unit="%" />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey="fraudRate"
                  name="Suspicious Rate (%)"
                  stroke="#a855f7"
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: '#a855f7' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">Transaction Amount Distribution</h3>
            <p className="text-xs text-slate-400">Legitimate vs. Suspicious count by dollar bracket</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.amount_distribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis dataKey="range" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="legitimate" name="Legitimate" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} />
                <Bar dataKey="suspicious" name="Suspicious" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 3: Fraud by Type, Suspicious by Location, High-Risk Patterns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">Fraud by Transaction Type</h3>
            <p className="text-xs text-slate-400">Suspicious count per channel</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.fraud_by_type || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                <YAxis dataKey="type" type="category" width={110} stroke="#94a3b8" fontSize={11} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="suspicious" name="Suspicious" fill="#f59e0b" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">Suspicious Activity by Location</h3>
            <p className="text-xs text-slate-400">Top regions by flagged volume</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.suspicious_by_location || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                <YAxis dataKey="location" type="category" width={105} stroke="#94a3b8" fontSize={11} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="suspicious" name="Suspicious" fill="#06b6d4" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="mb-4">
            <h3 className="text-base font-bold text-white">High-Risk Transaction Patterns</h3>
            <p className="text-xs text-slate-400">Triggered statistical & behavioral indicators</p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.high_risk_patterns || []} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#94a3b8" fontSize={11} />
                <YAxis dataKey="pattern" type="category" width={125} stroke="#94a3b8" fontSize={10} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="count" name="Triggers" fill="#8b5cf6" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Suspicious Transactions Quick Table */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-base font-bold text-white">Recent Flagged Transactions</h3>
            <p className="text-xs text-slate-400">Latest anomalies requiring analyst attention</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="py-3 px-3">Transaction ID</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Type</th>
                <th className="py-3 px-3">Amount</th>
                <th className="py-3 px-3">Location</th>
                <th className="py-3 px-3">Risk</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {(data?.recent_suspicious || []).map((tx) => (
                <tr key={tx.transaction_id} className="hover:bg-slate-800/35 transition-colors">
                  <td className="py-3 px-3 font-mono text-xs text-cyan-400">{tx.transaction_id}</td>
                  <td className="py-3 px-3 font-mono text-xs text-slate-300">{tx.customer_id}</td>
                  <td className="py-3 px-3 text-xs text-slate-300">
                    {tx.transaction_type.replace('_', ' ')}
                  </td>
                  <td className="py-3 px-3 font-mono font-semibold text-white">
                    ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-300">{tx.location}</td>
                  <td className="py-3 px-3">
                    <RiskLevelBadge level={tx.risk_level} />
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge isSuspicious={tx.is_suspicious} />
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      onClick={() => setSelectedTx(tx)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <TransactionModal transaction={selectedTx} onClose={() => setSelectedTx(null)} />
    </div>
  );
}
