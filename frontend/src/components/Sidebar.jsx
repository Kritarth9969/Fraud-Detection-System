import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  ListFilter,
  ShieldAlert,
  UploadCloud,
  FileBarChart2,
  ShieldCheck,
  Menu,
  X,
  Database,
} from 'lucide-react';

const navItems = [
  { to: '/', label: 'Executive Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transaction Analysis', icon: ListFilter },
  { to: '/anomalies', label: 'Anomaly Detection', icon: ShieldAlert },
  { to: '/upload', label: 'CSV Data Upload', icon: UploadCloud },
  { to: '/insights', label: 'Insights & Reports', icon: FileBarChart2 },
];

export default function Sidebar({ dbStatus }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="p-6 border-b border-slate-800/80 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20">
          <ShieldCheck className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-base font-bold text-white tracking-tight">SentinelRisk</h1>
          <p className="text-[11px] text-cyan-400 font-medium">Financial Analytics</p>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                isActive
                  ? 'bg-gradient-to-r from-blue-600/25 to-purple-600/20 text-white border border-blue-500/35 shadow-sm'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`
            }
          >
            <item.icon className="w-4 h-4 shrink-0" />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="p-4 border-t border-slate-800/80">
        <div className="rounded-xl bg-slate-900/90 border border-slate-800 p-3.5 text-xs">
          <div className="flex items-center gap-2 text-slate-300 font-semibold mb-1">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>Analytics Engine</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <span
              className={`w-2 h-2 rounded-full ${
                dbStatus?.status === 'ok' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
              }`}
            />
            <span>
              {dbStatus?.status === 'ok'
                ? `${dbStatus.transactions_in_db?.toLocaleString()} records active`
                : 'Connecting to API...'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile top bar */}
      <div className="lg:hidden flex items-center justify-between px-4 py-3 bg-navy-900/95 border-b border-slate-800 sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <ShieldCheck className="w-6 h-6 text-cyan-400" />
          <span className="font-bold text-white">SentinelRisk</span>
        </div>
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="p-2 rounded-lg text-slate-300 hover:bg-slate-800"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-black/60 backdrop-blur-sm">
          <div className="w-72 h-full bg-navy-900 border-r border-slate-800">
            {navContent}
          </div>
        </div>
      )}

      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-navy-900/80 backdrop-blur-xl border-r border-slate-800/80 z-30">
        {navContent}
      </aside>
    </>
  );
}
