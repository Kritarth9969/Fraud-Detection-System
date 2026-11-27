import React, { useEffect, useState, useCallback } from 'react';
import {
  Search,
  ArrowUpDown,
  Eye,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { fetchTransactions } from '../services/api';
import { StatusBadge, RiskLevelBadge } from '../components/StatusBadge';
import TransactionModal from '../components/TransactionModal';

export default function Transactions() {
  const [transactions, setTransactions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, total_pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [selectedTx, setSelectedTx] = useState(null);

  const [query, setQuery] = useState({
    search: '',
    transaction_type: 'ALL',
    status: 'ALL',
    min_amount: '',
    max_amount: '',
    sort_by: 'transaction_date',
    sort_order: 'desc',
    page: 1,
    limit: 15,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { ...query };
      if (!params.min_amount) delete params.min_amount;
      if (!params.max_amount) delete params.max_amount;
      const res = await fetchTransactions(params);
      setTransactions(res.transactions || []);
      setPagination(res.pagination || { page: 1, total_pages: 1, total: 0 });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const toggleSort = (field) => {
    setQuery((prev) => ({
      ...prev,
      sort_by: field,
      sort_order: prev.sort_by === field && prev.sort_order === 'desc' ? 'asc' : 'desc',
      page: 1,
    }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white tracking-tight">Transaction Analysis</h2>
        <p className="text-sm text-slate-400 mt-1">
          Search, filter, sort, and inspect individual financial records with anomaly indicators
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="glass-card rounded-2xl p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="lg:col-span-2 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search Transaction ID, Customer ID, Merchant..."
            value={query.search}
            onChange={(e) => setQuery((q) => ({ ...q, search: e.target.value, page: 1 }))}
            className="w-full bg-navy-950 border border-slate-700/80 rounded-xl pl-9 pr-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
          />
        </div>

        <select
          value={query.transaction_type}
          onChange={(e) => setQuery((q) => ({ ...q, transaction_type: e.target.value, page: 1 }))}
          className="bg-navy-950 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
        >
          <option value="ALL">All Types</option>
          <option value="POS_PURCHASE">POS Purchase</option>
          <option value="ONLINE_PAYMENT">Online Payment</option>
          <option value="ATM_WITHDRAWAL">ATM Withdrawal</option>
          <option value="WIRE_TRANSFER">Wire Transfer</option>
          <option value="CASH_OUT">Cash Out</option>
          <option value="CRYPTO_PURCHASE">Crypto Purchase</option>
        </select>

        <select
          value={query.status}
          onChange={(e) => setQuery((q) => ({ ...q, status: e.target.value, page: 1 }))}
          className="bg-navy-950 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-cyan-500"
        >
          <option value="ALL">All Statuses</option>
          <option value="Legitimate">Legitimate</option>
          <option value="Suspicious">Suspicious</option>
        </select>

        <input
          type="number"
          placeholder="Min Amount ($)"
          value={query.min_amount}
          onChange={(e) => setQuery((q) => ({ ...q, min_amount: e.target.value, page: 1 }))}
          className="bg-navy-950 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />

        <input
          type="number"
          placeholder="Max Amount ($)"
          value={query.max_amount}
          onChange={(e) => setQuery((q) => ({ ...q, max_amount: e.target.value, page: 1 }))}
          className="bg-navy-950 border border-slate-700/80 rounded-xl px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
        />
      </div>

      {/* Transactions Table */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-2">
            <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400" />
            Showing <strong className="text-white">{transactions.length}</strong> of{' '}
            <strong className="text-white">{pagination.total?.toLocaleString()}</strong> records
          </span>
          <span>Click any row or "Inspect" for anomaly explanation</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 bg-navy-900/60 text-xs uppercase text-slate-400">
                <th className="py-3.5 px-4">Transaction ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th
                  onClick={() => toggleSort('transaction_date')}
                  className="py-3.5 px-4 cursor-pointer hover:text-white select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    Date <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="py-3.5 px-4">Type</th>
                <th
                  onClick={() => toggleSort('amount')}
                  className="py-3.5 px-4 cursor-pointer hover:text-white select-none"
                >
                  <span className="inline-flex items-center gap-1">
                    Amount <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="py-3.5 px-4">Location</th>
                <th className="py-3.5 px-4">Risk</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    Loading transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    No transactions match your current filters.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => (
                  <tr
                    key={tx.transaction_id}
                    onClick={() => setSelectedTx(tx)}
                    className={`cursor-pointer transition-colors ${
                      tx.is_suspicious
                        ? 'bg-rose-950/15 hover:bg-rose-950/30 border-l-2 border-l-rose-500'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono text-xs text-cyan-400">{tx.transaction_id}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-300">{tx.customer_id}</td>
                    <td className="py-3 px-4 text-xs text-slate-400">
                      {new Date(tx.transaction_date).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-300">
                      {tx.transaction_type.replace('_', ' ')}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-white">
                      ${tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-300">{tx.location}</td>
                    <td className="py-3 px-4">
                      <RiskLevelBadge level={tx.risk_level} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusBadge isSuspicious={tx.is_suspicious} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedTx(tx);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                      >
                        <Eye className="w-3.5 h-3.5" /> Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
          <span>
            Page <strong className="text-white">{pagination.page}</strong> of{' '}
            <strong className="text-white">{pagination.total_pages}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              disabled={pagination.page <= 1}
              onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 inline-flex items-center gap-1"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              disabled={pagination.page >= pagination.total_pages}
              onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 inline-flex items-center gap-1"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <TransactionModal transaction={selectedTx} onClose={() => setSelectedTx(null)} />
    </div>
  );
}
