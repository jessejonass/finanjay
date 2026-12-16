'use client'

import { unstable_rethrow, useRouter } from 'next/navigation'
import { useRef, useState, useTransition } from 'react'
import type { ActionResult } from '@/actions/action-result'

/** Runs a server action once at a time, so a double click never saves twice. */
export function useAction<Input, Data>(
  action: (input: Input) => Promise<ActionResult<Data>>,
  onSuccess?: (data: Data) => void,
) {
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const isRunning = useRef(false)
  const router = useRouter()

  function run(input: Input) {
    if (isRunning.current) return
    isRunning.current = true
    setError(null)

    startTransition(async () => {
      try {
        const result = await action(input)
        if (result.ok) onSuccess?.(result.data)
        else setError(result.error)
      } catch (failure) {
        // Redirects to the login page travel as errors.
        unstable_rethrow(failure)
        // The write may have happened before the connection dropped.
        setError('Sem resposta do servidor. Confira se foi salvo antes de tentar de novo.')
        router.refresh()
      } finally {
        isRunning.current = false
      }
    })
  }

  return { run, isPending, error, setError }
}
