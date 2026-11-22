import { useState, useRef } from 'react'
import { uploadCsv, generateTransactions } from '../services/api'
import { Upload, FileText, CheckCircle, AlertCircle, Zap, X } from 'lucide-react'

export default function DataUpload() {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [result, setResult] = useState(null)
  const [uploadError, setUploadError] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [genCount, setGenCount] = useState(50)
  const [genResult, setGenResult] = useState(null)
  const fileRef = useRef()

  const handleFileChange = (e) => {
    const f = e.target.files[0]
    if (f && f.name.endsWith('.csv')) {
      setFile(f); setResult(null); setUploadError(null)
    } else {
      setUploadError('Please select a valid CSV file.')
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    const f = e.dataTransfer.files[0]
    if (f && f.name.endsWith('.csv')) {
      setFile(f); setResult(null); setUploadError(null)
    } else {
      setUploadError('Please drop a valid CSV file.')
    }
  }

  const handleUpload = async () => {
    if (!file) return
    setUploading(true); setResult(null); setUploadError(null)
    try {
      const fd = new FormData()
      fd.append('file', file)
      const res = await uploadCsv(fd)
      setResult(res.data)
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
    } catch (err) {
      setUploadError(err?.response?.data?.detail || err.message || 'Upload failed')
    } finally {
      setUploading(false)
    }
  }

  const handleGenerate = async () => {
    setGenerating(true); setGenResult(null)
    try {
      const res = await generateTransactions(genCount, 'api')
      setGenResult(res.data)
    } catch (err) {
      setGenResult({ error: err?.response?.data?.detail || err.message })
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">Data Upload</h2>
        <p className="text-slate-400 text-sm">Upload transaction CSV files or generate synthetic data</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* CSV Upload */}
        <div className="card p-6 space-y-5">
          <h3 className="text-white font-semibold flex items-center gap-2">
            <Upload className="w-4 h-4 text-blue-400" /> Upload CSV File
          </h3>

          {/* Required columns */}
          <div className="bg-slate-700/50 rounded-lg p-3 text-xs text-slate-400">
            <div className="font-medium text-slate-300 mb-1">Required CSV Columns:</div>
            {['timestamp', 'amount', 'category', 'location', 'merchant'].map(c => (
              <span key={c} className="inline-block mr-2 mb-1 px-2 py-0.5 bg-slate-600 rounded text-slate-300">{c}</span>
            ))}
          </div>

          {/* Drop zone */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 flex flex-col items-center gap-3 cursor-pointer transition-colors ${
              file ? 'border-blue-500/50 bg-blue-500/5' : 'border-slate-600 hover:border-slate-500 hover:bg-slate-700/30'
            }`}
          >
            <input ref={fileRef} type="file" accept=".csv" onChange={handleFileChange} className="hidden" />
            {file ? (
              <>
                <FileText className="w-10 h-10 text-blue-400" />
                <span className="text-blue-300 font-medium text-sm">{file.name}</span>
                <span className="text-slate-500 text-xs">{(file.size / 1024).toFixed(1)} KB</span>
                <button onClick={(e) => { e.stopPropagation(); setFile(null) }} className="text-slate-500 hover:text-red-400">
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Upload className="w-10 h-10 text-slate-500" />
                <span className="text-slate-400 text-sm">Drop CSV here or <span className="text-blue-400">browse</span></span>
              </>
            )}
          </div>

          {uploadError && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-sm text-red-400 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" /> {uploadError}
            </div>
          )}

          {result && !result.error && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-4 space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-medium">
                <CheckCircle className="w-4 h-4" /> Upload Successful
              </div>
              <div className="text-sm text-slate-300 space-y-1">
                {result.message && <p>{result.message}</p>}
                {result.total_rows !== undefined && <p>Total rows: <strong>{result.total_rows}</strong></p>}
                {result.inserted !== undefined && <p>Inserted: <strong>{result.inserted}</strong></p>}
                {result.skipped !== undefined && <p>Skipped: <strong>{result.skipped}</strong></p>}
                {result.errors?.length > 0 && (
                  <div>
                    <p className="text-amber-400">Errors ({result.errors.length}):</p>
                    <ul className="list-disc list-inside text-xs text-slate-400">
                      {result.errors.slice(0, 5).map((e, i) => <li key={i}>{e}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={!file || uploading}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            {uploading ? 'Uploading…' : 'Upload Transactions'}
          </button>
        </div>

        {/* Generate Synthetic */}
        <div className="card p-6 space-y-5">
          <h3 className="text-white font-semibold flex items-center gap-2">
            <Zap className="w-4 h-4 text-amber-400" /> Generate Synthetic Data
          </h3>
          <p className="text-sm text-slate-400">Generate realistic synthetic transactions for testing. Data is inserted directly into the database.</p>

          <div>
            <label className="block text-xs text-slate-400 mb-2">Number of Transactions</label>
            <input
              type="number" min="1" max="1000"
              value={genCount}
              onChange={e => setGenCount(Number(e.target.value))}
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          {genResult && (
            <div className={`rounded-lg p-4 text-sm ${genResult.error ? 'bg-red-500/10 border border-red-500/30 text-red-400' : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'}`}>
              {genResult.error ? (
                <div className="flex items-center gap-2"><AlertCircle className="w-4 h-4" /> {genResult.error}</div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center gap-2 font-medium"><CheckCircle className="w-4 h-4" /> Generated Successfully</div>
                  <p className="text-slate-300">{genResult.message || `${genCount} transactions added`}</p>
                  {genResult.inserted !== undefined && <p className="text-slate-400">Inserted: {genResult.inserted}</p>}
                </div>
              )}
            </div>
          )}

          <button
            onClick={handleGenerate}
            disabled={generating}
            className="btn-primary w-full flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" />
            {generating ? 'Generating…' : `Generate ${genCount} Transactions`}
          </button>
        </div>
      </div>
    </div>
  )
}
