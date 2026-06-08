import { useRef, useState, useCallback, type ReactNode, type TouchEvent } from 'react'

interface SwipeableCardProps {
  children: ReactNode
  onDelete: () => void
  deleteLabel?: string
}

export default function SwipeableCard({ children, onDelete, deleteLabel = '删除' }: SwipeableCardProps) {
  const [offsetX, setOffsetX] = useState(0)
  const startX = useRef(0)
  const startY = useRef(0)
  const currentX = useRef(0)
  const swiping = useRef(false)
  const deleteWidth = 80

  const onTouchStart = useCallback((e: TouchEvent) => {
    startX.current = e.touches[0].clientX
    startY.current = e.touches[0].clientY
    currentX.current = offsetX
    swiping.current = false
  }, [offsetX])

  const onTouchMove = useCallback((e: TouchEvent) => {
    const dx = e.touches[0].clientX - startX.current
    const dy = e.touches[0].clientY - startY.current

    // Only start horizontal swipe if horizontal movement > vertical
    if (!swiping.current && Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
      swiping.current = true
    }
    if (!swiping.current) return

    e.preventDefault()
    const newX = Math.min(0, Math.max(-deleteWidth, currentX.current + dx))
    setOffsetX(newX)
  }, [deleteWidth])

  const onTouchEnd = useCallback(() => {
    if (offsetX < -deleteWidth * 0.4) {
      setOffsetX(-deleteWidth) // snap open
    } else {
      setOffsetX(0) // snap closed
    }
  }, [offsetX, deleteWidth])

  const handleDelete = () => {
    setOffsetX(0)
    onDelete()
  }

  return (
    <div className="relative overflow-hidden rounded-xl mb-1.5">
      {/* Delete action behind */}
      <button
        onClick={handleDelete}
        className="absolute right-0 top-0 bottom-0 flex items-center justify-center bg-red-500 text-white font-semibold text-sm pressable"
        style={{ width: deleteWidth }}
      >
        {deleteLabel}
      </button>

      {/* Content */}
      <div
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        className="relative bg-white"
        style={{
          transform: `translateX(${offsetX}px)`,
          transition: swiping.current ? 'none' : 'transform 0.25s cubic-bezier(0.22, 0.61, 0.36, 1)',
        }}
      >
        {children}
      </div>
    </div>
  )
}
