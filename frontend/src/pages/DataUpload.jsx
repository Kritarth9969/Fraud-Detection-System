import React, { useEffect, useState } from 'react';
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  Download,
  RefreshCw,
} from 'lucide-react';
import { uploadDatasetCsv, fetchUploadBatches, getTemplateUrl } from '../services/api';

export default function DataUpload({ onDataUpdated }) {
  const [file, setFile] = useState(null);
  const [mode, setMode] = useState('append');
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [batches, setBatches] = useState([]);

  const loadBatches = () => {
    fetchUploadBatches()
      .then((res) => setBatches(res.batches || []))
      .catch(console.error);
  };

  useEffect(() => {
    loadBatches();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a CSV file to upload.');
      return;
    }
    setUploading(true);
    setError(null);
    setResult(null);

    try {
      const res = await uploadDatasetCsv(file, mode);
      setResult(res);
      loadBatches();
      if (onDataUpdated) onDataUpdated();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to process CSV file.');
    } finally {
      setUploading(false);
    }
  };

  const report = result?.quality_report;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            CSV Data Upload & Preprocessing
          </h2>
          <p className="text-sm text-slate-400 mt-1">
            Upload financial transaction CSVs for automated cleaning, missing-value detection, deduplication, and anomaly scoring
          </p>
        </div>

        <a
          href={getTemplateUrl()}
          download="transactions_template.csv"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-cyan-300 border border-slate-700 transition-colors shrink-0"
        >
          <Download className="w-4 h-4" /> Download Sample CSV
        </a>
      </div>

      {/* Upload Form Card */}
      <form onSubmit={handleUpload} className="glass-card rounded-2xl p-6 space-y-5">
        <div className="border-2 border-dashed border-slate-700 hover:border-cyan-500/60 rounded-2xl p-8 text-center transition-colors bg-navy-950/50">
          <UploadCloud className="w-10 h-10 text-cyan-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-white">
            {file ? file.name : 'Select a CSV transaction dataset to analyze'}
          </p>
          <p className="text-xs text-slate-400 mt-1 mb-4">
            Required columns: transaction_id, customer_id, transaction_date, amount, transaction_type, payment_method, merchant, location
          </p>
          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer transition-colors">
            <FileSpreadsheet className="w-4 h-4" />
            <span>Choose CSV File</span>
            <input
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-sm">
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="radio"
                name="mode"
                value="append"
                checked={mode === 'append'}
                onChange={() => setMode('append')}
                className="accent-cyan-500"
              />
              Append new records
            </label>
            <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
              <input
                type="radio"
                name="mode"
                value="replace"
                checked={mode === 'replace'}
                onChange={() => setMode('replace')}
                className="accent-cyan-500"
              />
              Replace existing dataset
            </label>
          </div>

          <button
            type="submit"
            disabled={uploading || !file}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 text-white text-sm font-semibold shadow-lg shadow-cyan-500/20 transition-all"
          >
            {uploading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" /> Processing & Analyzing...
              </>
            ) : (
              <>
                <UploadCloud className="w-4 h-4" /> Upload & Run Analysis
              </>
            )}
          </button>
        </div>
      </form>

      {/* Error Message */}
      {error && (
        <div className="glass-card rounded-2xl p-4 border border-rose-500/40 bg-rose-950/20 flex items-center gap-3 text-rose-300 text-sm">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Data Quality & Preprocessing Report */}
      {report && (
        <div className="space-y-6">
          <div className="glass-card rounded-2xl p-5 border border-emerald-500/35 bg-emerald-950/15 flex items-center gap-3 text-emerald-300 text-sm">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>{result.message}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div className="glass-card rounded-xl p-4">
              <p className="text-xs text-slate-400">Total Rows</p>
              <p className="text-xl font-bold font-mono text-white mt-1">{report.total_rows}</p>
            </div>
            <div className="glass-card rounded-xl p-4">
              <p className="text-xs text-slate-400">Valid Cleaned</p>
              <p className="text-xl font-bold font-mono text-emerald-400 mt-1">{report.valid_rows}</p>
            </div>
            <div className="glass-card rounded-xl p-4">
              <p className="text-xs text-slate-400">Missing Values</p>
              <p className="text-xl font-bold font-mono text-amber-400 mt-1">
                {report.missing_values_found}
              </p>
            </div>
            <div className="glass-card rounded-xl p-4">
              <p className="text-xs text-slate-400">Duplicates Removed</p>
              <p className="text-xl font-bold font-mono text-purple-400 mt-1">
                {report.duplicates_removed}
              </p>
            </div>
            <div className="glass-card rounded-xl p-4">
              <p className="text-xs text-slate-400">Suspicious Flagged</p>
              <p className="text-xl font-bold font-mono text-rose-400 mt-1">
                {report.suspicious_flagged}
              </p>
            </div>
          </div>

          {/* Dataset Preview Table */}
          {report.preview?.length > 0 && (
            <div className="glass-card rounded-2xl p-5">
              <h3 className="text-base font-bold text-white mb-3">
                Uploaded Dataset Preview (First 10 Rows)
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400 uppercase">
                      {report.columns.slice(0, 8).map((col) => (
                        <th key={col} className="py-2.5 px-3">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {report.preview.map((row, i) => (
                      <tr key={i} className="hover:bg-slate-800/30">
                        {report.columns.slice(0, 8).map((col) => (
                          <td key={col} className="py-2 px-3 font-mono text-slate-300">
                            {String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Recent Upload History */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="text-base font-bold text-white mb-4">Dataset Ingestion History</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                <th className="py-3 px-3">Filename</th>
                <th className="py-3 px-3">Total Rows</th>
                <th className="py-3 px-3">Valid Rows</th>
                <th className="py-3 px-3">Missing</th>
                <th className="py-3 px-3">Duplicates</th>
                <th className="py-3 px-3">Suspicious</th>
                <th className="py-3 px-3">Uploaded At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {batches.map((b) => (
                <tr key={b.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-3 font-mono text-xs text-cyan-400">{b.filename}</td>
                  <td className="py-3 px-3 font-mono">{b.total_rows}</td>
                  <td className="py-3 px-3 font-mono text-emerald-400">{b.valid_rows}</td>
                  <td className="py-3 px-3 font-mono text-amber-400">{b.missing_values_found}</td>
                  <td className="py-3 px-3 font-mono text-purple-400">{b.duplicates_removed}</td>
                  <td className="py-3 px-3 font-mono text-rose-400">{b.suspicious_flagged}</td>
                  <td className="py-3 px-3 text-xs text-slate-400">
                    {b.uploaded_at ? new Date(b.uploaded_at).toLocaleString() : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
