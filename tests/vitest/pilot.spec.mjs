import { describe, expect, it, vi } from 'vitest'
import { cn } from '@/lib/utils'
import { colorClipboard } from '@/editor/components/colorClipboard'

describe('Vitest pilot (Vite aliases + TypeScript)', () => {
  it('merges Tailwind classes through the @/lib alias', () => {
    const showHidden = false
    expect(cn('px-2 py-1', 'px-4', showHidden && 'hidden')).toBe('py-1 px-4')
  })

  it('notifies subscribers and defaults alpha through the @/editor alias', () => {
    const listener = vi.fn()
    const unsubscribe = colorClipboard.subscribe(listener)

    colorClipboard.copy([0.2, 0.4, 0.6])
    expect(listener).toHaveBeenCalledTimes(1)
    expect(colorClipboard.getSnapshot()).toEqual([0.2, 0.4, 0.6, 1])

    unsubscribe()
    colorClipboard.copy([0.1, 0.2, 0.3, 0.5])
    expect(listener).toHaveBeenCalledTimes(1)
    expect(colorClipboard.getSnapshot()).toEqual([0.1, 0.2, 0.3, 0.5])
  })
})
