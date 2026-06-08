import { useRef, useState, useCallback, type TouchEvent, type ReactNode } from 'react'

interface PullToRefreshProps {
  onRefresh: () => Promise<void> | void
  children: ReactNode
}

export default function PullToRefresh({ onRefresh, children }: PullToRefreshProps) {
  const [pullDistance, setPullDistance] = useState(0)
  const [refreshing, setRefreshing] = useState(false)
  const startY = useRef(0)
  const pulling = useRef(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const threshold = 60

  const onTouchStart = useCallback((e: TouchEvent) => {
    if (containerRef.current && containerRef.current.scrollTop === 0) {
      startY.current = e.touches[0].clientY
      pulling.current = true
    }
  }, [])

  const onTouchMove = useCallback((e: TouchEvent) => {
    if (!pulling.current || refreshing) return
    const dy = e.touches[0].clientY - startY.current
    if (dy > 0) {
      // Dampen the pull (square root for natural feel)
      setPullDistance(Math.sqrt(dy) * 4)
    }
  }, [refreshing])

  const onTouchEnd = useCallback(async () => {
    if (!pulling.current) return
    pulling.current = false
    if (pullDistance >= threshold && !refreshing) {
      setRefreshing(true)
      setPullDistance(threshold)
      await onRefresh()
      setRefreshing(false)
    }
    setPullDistance(0)
  }, [pullDistance, refreshing, onRefresh, threshold])

  return (
    <div
      ref={containerRef}
      className="flex-1 overflow-y-auto hide-scrollbar"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Pull indicator */}
      <div
        className="flex items-center justify-center overflow-hidden transition-all duration-200"
        style={{ height: pullDistance, opacity: Math.min(1, pullDistance / threshold) }}
      >
        <div className={`w-8 h-8 rounded-full border-2 border-gray-300 flex items-center justify-center ${
          refreshing ? 'border-blue-500' : pullDistance >= threshold ? 'border-green-500' : ''
        }`}>
          {refreshing ? (
            <svg className="w-4 h-4 animate-spin text-blue-500" fill="none" viewBox="0 0 24 24">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="20 60" strokeLinecap="round" />
            </svg>
          ) : pullDistance >= threshold ? (
            <span className="text-sm">✓</span>
          ) : (
            <span className="text-sm text-gray-400">↓</span>
          )}
        </div>
      </div>

      {children}
    </div>
  )
}
