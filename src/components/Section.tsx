import { useId, type ReactNode } from 'react'

const TONES = {
  people: 'border-people',
  bills: 'border-bills',
  reserve: 'border-reserve',
  mine: 'border-mine',
} as const

type SectionProps = {
  title: ReactNode
  tone: keyof typeof TONES
  total?: ReactNode
  note?: ReactNode
  children: ReactNode
}

export function Section({ title, tone, total, note, children }: SectionProps) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <div className={`flex items-baseline gap-3 border-b-[3px] px-1 pb-2.5 ${TONES[tone]}`}>
        <h2 id={id} className="text-lg font-semibold">
          {title}
        </h2>
        {note && <span className="text-soft">{note}</span>}
        {total && <span className="ml-auto text-lg font-semibold">{total}</span>}
      </div>
      {children}
    </section>
  )
}
