import { AlertCircle } from 'lucide-react'

export default function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3">
      <AlertCircle className="w-10 h-10 text-red-400" />
      <span className="text-slate-300 font-medium">Failed to load data</span>
      <span className="text-slate-500 text-sm text-center max-w-xs">{message}</span>
      {onRetry && (
        <button onClick={onRetry} className="btn-primary mt-2">
          Retry
        </button>
      )}
    </div>
  )
}
