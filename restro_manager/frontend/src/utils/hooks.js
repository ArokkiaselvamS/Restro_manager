import { useState, useEffect, useCallback, useRef } from 'react'

/**
 * usePolling — Polls an async function at a given interval.
 * Automatically pauses when tab is hidden to save resources.
 *
 * @param {Function} fetcher  - Async function that returns data
 * @param {number}   interval - Poll interval in ms (default 5000)
 * @param {boolean}  enabled  - Whether polling is active
 */
export function usePolling(fetcher, interval = 5000, enabled = true) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const fetcherRef = useRef(fetcher)
  fetcherRef.current = fetcher

  const load = useCallback(async () => {
    try {
      const result = await fetcherRef.current()
      setData(result)
      setError(null)
    } catch (e) {
      setError(e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    load()
    const id = setInterval(() => {
      if (!document.hidden) load()
    }, interval)
    const onVisible = () => { if (!document.hidden) load() }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [enabled, interval, load])

  return { data, loading, error, refetch: load }
}

/**
 * useOrderBadge — Returns count of orders matching a status for nav badges.
 */
export function useOrderBadge(orders, statuses) {
  return orders.filter(o => statuses.includes(o.status)).length
}

/**
 * useLocalStorage — Persistent state backed by localStorage.
 */
export function useLocalStorage(key, defaultValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored !== null ? JSON.parse(stored) : defaultValue
    } catch { return defaultValue }
  })

  const set = useCallback((val) => {
    const next = typeof val === 'function' ? val(value) : val
    setValue(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch {}
  }, [key, value])

  return [value, set]
}

/**
 * useDebounce — Debounce a value (useful for search inputs).
 */
export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(id)
  }, [value, delay])
  return debounced
}

/**
 * useClickOutside — Calls handler when a click occurs outside the ref element.
 */
export function useClickOutside(ref, handler) {
  useEffect(() => {
    const listener = (e) => {
      if (!ref.current || ref.current.contains(e.target)) return
      handler(e)
    }
    document.addEventListener('mousedown', listener)
    return () => document.removeEventListener('mousedown', listener)
  }, [ref, handler])
}
