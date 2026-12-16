'use client'

import type { ReactNode } from 'react'
import { PencilIcon } from './icons'
import { ModalButton } from './Modal'

type PencilButtonProps = { label: string; title: string; children: (close: () => void) => ReactNode }

/** The negative margins keep a comfortable touch area without making the row taller. */
export function PencilButton({ label, title, children }: PencilButtonProps) {
  return (
    <ModalButton
      label={<PencilIcon />}
      ariaLabel={label}
      title={title}
      className="-my-2.5 -mr-2 inline-grid align-middle size-10 flex-none place-items-center rounded-lg text-soft hover:bg-ink/10 hover:text-ink"
    >
      {children}
    </ModalButton>
  )
}
