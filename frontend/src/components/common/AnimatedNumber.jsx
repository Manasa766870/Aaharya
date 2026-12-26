import { useEffect, useState } from 'react'

export default function AnimatedNumber({ value, decimals = 0, duration = 650, suffix = '' }) {
  const target = Number(value)
  const valid = Number.isFinite(target)
  const [display, setDisplay] = useState(valid ? 0 : null)

  useEffect(() => {
    if (!valid) {
      setDisplay(null)
      return
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || target === 0) {
      setDisplay(target)
      return
    }
    let frame
    const start = performance.now()
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setDisplay(target * eased)
      if (progress < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [target, duration, valid])

  if (display === null) return <span>—</span>
  return (
    <span>
      {display.toLocaleString('en-IN', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  )
}
