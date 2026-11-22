import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import MainLayout from './layouts/MainLayout'
import Dashboard from './pages/Dashboard'
import TransactionAnalysis from './pages/TransactionAnalysis'
import FraudDetection from './pages/FraudDetection'
import RiskAnalysis from './pages/RiskAnalysis'
import DataUpload from './pages/DataUpload'
import Reports from './pages/Reports'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="transactions" element={<TransactionAnalysis />} />
          <Route path="fraud-detection" element={<FraudDetection />} />
          <Route path="risk-analysis" element={<RiskAnalysis />} />
          <Route path="data-upload" element={<DataUpload />} />
          <Route path="reports" element={<Reports />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
