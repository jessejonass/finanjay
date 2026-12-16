import { textColorOn } from '@/domain/color'

export function ColorTag({ name, color }: { name: string; color: string }) {
  return (
    <span
      className="inline-block max-w-full truncate rounded-md px-2 py-0.5 align-middle text-[13px] font-medium"
      style={{ background: color, color: textColorOn(color) }}
    >
      {name}
    </span>
  )
}
