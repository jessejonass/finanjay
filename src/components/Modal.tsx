'use client'

import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

type ModalProps = { title: string; onClose: () => void; children: ReactNode }

export function Modal({ title, onClose, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  // Outside the list it belongs to, so reordering that list never detaches an open dialog.
  return createPortal(
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-sheet p-6 text-ink backdrop:bg-black/50 max-sm:mb-4"
    >
      <h2 id={titleId} className="mb-5 text-xl font-semibold">
        {title}
      </h2>
      {children}
    </dialog>,
    document.body,
  )
}

type ModalButtonProps = {
  label: ReactNode
  ariaLabel?: string
  className?: string
  title: string
  children: (close: () => void) => ReactNode
}

/** The form only exists while open, so it always starts from fresh values. */
export function ModalButton({ label, ariaLabel, className, title, children }: ModalButtonProps) {
  const [isOpen, setIsOpen] = useState(false)
  const close = () => setIsOpen(false)

  return (
    <>
      <button type="button" aria-label={ariaLabel} className={className} onClick={() => setIsOpen(true)}>
        {label}
      </button>
      {isOpen && (
        <Modal title={title} onClose={close}>
          {children(close)}
        </Modal>
      )}
    </>
  )
}
