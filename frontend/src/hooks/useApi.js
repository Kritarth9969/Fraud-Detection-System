import { useState, useEffect, useCallback } from 'react'

/**
 * Generic data-fetching hook.
 * @param {Function} apiFn  — async function that returns an axios response
 * @param {any[]}    deps   — dependency array (like useEffect)
 * @param {boolean}  skip   — set true to skip the initial fetch
 */
export function useApi(apiFn, deps = [], skip = false) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(!skip)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await apiFn()
      setData(res.data)
    } catch (err) {
      if (err?.response?.status === 502) {
        setError('Backend server unreachable (502 Bad Gateway). Please start the FastAPI backend on port 8000.')
      } else if (!err?.response) {
        setError('Network connection error. Could not reach backend server.')
      } else {
        setError(err?.response?.data?.detail || err.message || 'Unknown error')
      }
    } finally {
      setLoading(false)
    }
  }, deps) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!skip) fetch()
  }, [fetch, skip])

  return { data, loading, error, refetch: fetch }
}
