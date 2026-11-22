import { useState, useCallback } from 'react'
import { useApi } from '../hooks/useApi'
import { getTransactions, exportCsv, generateTransactions } from '../services/api'
import LoadingSpinner from '../components/LoadingSpinner'
import ErrorState from '../components/ErrorState'
import {
  Search, ChevronLeft, ChevronRight, Download, RefreshCw, Zap,
  ArrowUpDown, AlertCircle, CheckCircle,
} from 'lucide-react'

const CATEGORIES = ['', 'Electronics', 'Groceries', 'Travel', 'Entertainment', 'Healthcare', 'Clothing', 'Restaurants', 'Gas', 'Online Shopping', 'ATM Withdrawal', 'Wire Transfer', 'Cryptocurrency']
const STATUSES = ['', 'fraud', 'legitimate', 'pending']
const PAGE_SIZES = [10, 20, 50]

function RiskBadge({ score }) {
  const cls = score >= 70 ? 'text-red-400 bg-red-500/10' : score >= 40 ? 'text-amber-400 bg-amber-500/10' : 'text-emerald-400 bg-emerald-500/10'
  return <span className={`px-2 py-0.5 rounded text-xs font-medium ${cls}`}>{score?.toFixed(0)}</span>
}

export default function TransactionAnalysis() {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [category, setCategory] = useState('')
  const [sortBy, setSortBy] = useState('timestamp')
  const [sortDir, setSortDir] = useState('desc')
  const [generating, setGenerating] = useState(false)
  const [exporting, setExporting] = useState(false)

  const params = { page, page_size: pageSize, search: search || undefined, status_filter: status || undefined, category: category || undefined, sort_by: sortBy, sort_dir: sortDir }
  const fetchFn = useCallback(() => getTransactions(params), [page, pageSize, search, status, category, sortBy, sortDir])
  const { data, loading, error, refetch } = useApi(fetchFn)

  const handleSort = (col) => {
    if (sortBy === col) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortBy(col); setSortDir('desc') }
    setPage(1)
  }

  const handleSearch = (v) => { setSearch(v); setPage(1) }

  const handleExport = async () => {
    setExporting(true)
    try {
      const res = await exportCsv()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url; a.download = 'transactions.csv'; a.click()
      window.URL.revokeObjectURL(url)
    } catch (e) { alert('Export failed') } finally { setExporting(false) }
  }

  const handleGenerate = async () => {
    setGenerating(true)
    try { await generateTransactions(50); refetch() } catch (e) { alert('Generate failed') } finally { setGenerating(false) }
  }

  const SortIcon = ({ col }) => (
    <ArrowUpDown className={`w-3 h-3 inline ml-1 ${sortBy === col ? 'text-blue-400' : 'text-slate-600'}`} />
  )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Transaction Analysis</h2>
          <p className="text-slate-400 text-sm">{data?.total?.toLocaleString() ?? '—'} total transactions</p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleGenerate} disabled={generating} className="btn-secondary flex items-center gap-2 text-sm">
            <Zap className="w-4 h-4" /> {generating ? 'Generating…' : 'Generate 50'}
          </button>
          <button onClick={handleExport} disabled={exporting} className="btn-secondary flex items-center gap-2 text-sm">
            <Download className="w-4 h-4" /> {exporting ? 'Exporting…' : 'Export CSV'}
          </button>
          <button onClick={refetch} className="btn-secondary flex items-center gap-2 text-sm">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            className="w-full bg-slate-700 border border-slate-600 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            placeholder="Search transactions…"
            value={search}
            onChange={e => handleSearch(e.target.value)}
          />
        </div>
        <select
          className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
          value={status} onChange={e => { setStatus(e.target.value); setPage(1) }}
        >
          {STATUSES.map(s => <option key={s} value={s}>{s || 'All Statuses'}</option>)}
        </select>
        <select
          className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
          value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}
        >
          {CATEGORIES.map(c => <option key={c} value={c}>{c || 'All Categories'}</option>)}
        </select>
        <select
          className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
          value={pageSize} onChange={e => { setPageSize(Number(e.target.value)); setPage(1) }}
        >
          {PAGE_SIZES.map(n => <option key={n} value={n}>{n} / page</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? (
          <LoadingSpinner />
        ) : error ? (
          <ErrorState message={error} onRetry={refetch} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700 bg-slate-800/50">
                    {[
                      ['timestamp', 'Timestamp'],
                      ['amount', 'Amount'],
                      ['category', 'Category'],
                      ['merchant', 'Merchant'],
                      ['location', 'Location'],
                      ['risk_score', 'Risk'],
                      ['status', 'Status'],
                    ].map(([col, label]) => (
                      <th key={col} className="text-left px-4 py-3 text-slate-400 font-medium cursor-pointer hover:text-slate-200" onClick={() => handleSort(col)}>
                        {label}<SortIcon col={col} />
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-700/50">
                  {data?.items?.map(tx => (
                    <tr key={tx.id} className={`hover:bg-slate-700/30 transition-colors ${tx.is_fraud ? 'bg-red-500/5' : ''}`}>
                      <td className="px-4 py-3 text-slate-300 whitespace-nowrap">
                        {new Date(tx.timestamp).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="px-4 py-3 text-white font-medium">${Number(tx.amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                      <td className="px-4 py-3 text-slate-300">{tx.category}</td>
                      <td className="px-4 py-3 text-slate-300 max-w-32 truncate">{tx.merchant}</td>
                      <td className="px-4 py-3 text-slate-300">{tx.location}</td>
                      <td className="px-4 py-3"><RiskBadge score={tx.risk_score} /></td>
                      <td className="px-4 py-3">
                        {tx.is_fraud
                          ? <span className="badge-fraud flex items-center gap-1 w-fit"><AlertCircle className="w-3 h-3" />Fraud</span>
                          : <span className="badge-legit flex items-center gap-1 w-fit"><CheckCircle className="w-3 h-3" />Legit</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-700">
              <span className="text-sm text-slate-400">
                Page {data?.page} of {data?.pages} ({data?.total} total)
              </span>
              <div className="flex gap-2">
                <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="btn-secondary py-1 px-3 text-sm disabled:opacity-40">
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button disabled={page >= (data?.pages || 1)} onClick={() => setPage(p => p + 1)} className="btn-secondary py-1 px-3 text-sm disabled:opacity-40">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
