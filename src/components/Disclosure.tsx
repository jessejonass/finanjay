'use client'

import { useId, useState, type ReactNode } from 'react'

type DisclosureProps = { label: string; aside: ReactNode; children: ReactNode }

/** Like <details>, but the header can hold other controls next to the toggle. */
export function Disclosure({ label, aside, children }: DisclosureProps) {
  const [isOpen, setIsOpen] = useState(false)
  const id = useId()

  return (
    <div className="border-b border-line">
      <div className="flex min-h-13 flex-wrap items-center gap-x-3 px-1">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={id}
          onClick={() => setIsOpen(!isOpen)}
          className="flex min-h-13 flex-1 items-center gap-2.5 text-left"
        >
          <span
            aria-hidden
            className={`size-2 flex-none border-r-2 border-b-2 border-soft ${isOpen ? 'rotate-45' : '-rotate-45'}`}
          />
          {label}
        </button>
        {aside}
      </div>
      <div id={id} hidden={!isOpen}>
        {children}
      </div>
    </div>
  )
}
