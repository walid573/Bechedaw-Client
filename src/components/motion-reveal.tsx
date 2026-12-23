"use client"

import * as React from "react"
import { motion, useReducedMotion } from "motion/react"

interface RevealProps {
  children: React.ReactNode
  className?: string
  /** Stagger delay in seconds (keep small — sections animate one at a time). */
  delay?: number
}

/**
 * Subtle scroll-entrance wrapper used by homepage sections.
 *
 * Fades content up a few pixels the first time it scrolls into view, then
 * never again. Respects `prefers-reduced-motion`: when the user opts out of
 * motion the children render immediately in their final position with no
 * animation at all. Purely presentational — it never blocks data loading.
 */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const reduceMotion = useReducedMotion()

  if (reduceMotion) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-64px" }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
    >
      {children}
    </motion.div>
  )
}
