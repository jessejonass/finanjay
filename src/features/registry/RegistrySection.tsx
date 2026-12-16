import { ColorTag } from '@/components/ColorTag'
import { Section } from '@/components/Section'
import { AddRegistryButton, EditRegistryButton, type RegistryItem, type RegistryType } from './RegistryForm'
import { SOURCE_KIND_LABELS } from './source-kinds'

type RegistrySectionProps = {
  title: string
  tone: 'people' | 'bills' | 'mine'
  type: RegistryType
  addLabel: string
  emptyText: string
  items: (RegistryItem & { isArchived: boolean })[]
}

export function RegistrySection({ title, tone, type, addLabel, emptyText, items }: RegistrySectionProps) {
  const active = items.filter((item) => !item.isArchived)

  return (
    <Section title={title} tone={tone}>
      {active.length === 0 && <p className="px-1 py-4 text-soft">{emptyText}</p>}
      <ul>
        {active.map((item) => (
          <li key={item.id} className="flex min-h-12 items-center gap-3 border-b border-line px-1">
            {item.color ? <ColorTag name={item.name} color={item.color} /> : item.name}
            {item.kind && <span className="text-sm text-soft">{SOURCE_KIND_LABELS[item.kind]}</span>}
            <span className="ml-auto">
              <EditRegistryButton
                type={type}
                item={{ id: item.id, name: item.name, color: item.color, kind: item.kind }}
              />
            </span>
          </li>
        ))}
      </ul>
      <AddRegistryButton type={type} label={addLabel} />
    </Section>
  )
}
