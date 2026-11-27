import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import AnomalyAnalysis from './pages/AnomalyAnalysis';
import DataUpload from './pages/DataUpload';
import InsightsReports from './pages/InsightsReports';
import { fetchHealth } from './services/api';

export default function App() {
  const [dbStatus, setDbStatus] = useState(null);

  const refreshHealth = () => {
    fetchHealth()
      .then(setDbStatus)
      .catch(() => setDbStatus({ status: 'offline' }));
  };

  useEffect(() => {
    refreshHealth();
  }, []);

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-navy-950 text-slate-100 flex flex-col lg:flex-row">
        <Sidebar dbStatus={dbStatus} />

        <main className="flex-1 lg:pl-64 min-w-0">
          <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/anomalies" element={<AnomalyAnalysis />} />
              <Route path="/upload" element={<DataUpload onDataUpdated={refreshHealth} />} />
              <Route path="/insights" element={<InsightsReports />} />
            </Routes>
          </div>
        </main>
      </div>
    </BrowserRouter>
  );
}
