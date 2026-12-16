import type { Metadata } from 'next'
import { getRegistry } from '@/data/registry-data'
import { RegistrySection } from '@/features/registry/RegistrySection'

export const metadata: Metadata = { title: 'Cadastros' }

export default async function SettingsPage() {
  const { people, sources, banks } = await getRegistry()

  return (
    <main className="mx-auto max-w-7xl px-4 pt-8 pb-24 sm:px-6">
      <h1 className="text-3xl font-semibold">Cadastros</h1>
      <p className="mt-1 mb-8 text-soft">Valem para todos os meses.</p>
      <div className="grid items-start gap-9 lg:grid-cols-3">
        <RegistrySection
          title="Pessoas"
          tone="people"
          type="person"
          addLabel="Adicionar pessoa"
          emptyText="Adicione quem compra nos seus cartões."
          items={people}
        />
        <RegistrySection
          title="Cartões e valores fixos"
          tone="bills"
          type="bill_source"
          addLabel="Adicionar cartão ou valor fixo"
          emptyText="Adicione seus cartões e contas fixas."
          items={sources}
        />
        <RegistrySection
          title="Bancos"
          tone="mine"
          type="bank"
          addLabel="Adicionar banco"
          emptyText="Adicione os bancos para onde seu dinheiro vai."
          items={banks}
        />
      </div>
    </main>
  )
}
