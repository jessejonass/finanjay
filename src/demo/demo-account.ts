import type { History, MonthContent, MonthEntry, MonthPaycheck } from '@/data/month-view'
import type { NoteTable } from '@/data/notes-data'
import { addMonths, type MonthKey } from '@/domain/month'
import type { PaycheckItem } from '@/domain/types'

let nextId = 0
/** The forms only accept UUIDs. */
const id = () => `00000000-0000-4000-8000-${String(++nextId).padStart(12, '0')}`

const OCTOBER = '2026-10'
const NOVEMBER = '2026-11'
const DECEMBER = '2026-12'
const MONTHS = [OCTOBER, NOVEMBER, DECEMBER]

const person = (name: string) => ({ id: id(), name, isArchived: false })
const ana = person('Ana')
const bruno = person('Bruno')
const carla = person('Carla')
const diego = person('Diego')

const source = <Kind extends 'card' | 'fixed' | 'no_bill'>(name: string, kind: Kind, color: string) => ({
  id: id(), name, kind, color, isArchived: false,
})
const visa = source('Visa Azul', 'card', '#2f5fb3')
const master = source('Master Laranja', 'card', '#d9743a')
const elo = source('Elo Verde', 'card', '#3c8a5f')
const internet = source('Internet', 'fixed', '#7a5ea8')
const rent = source('Aluguel', 'fixed', '#8a6d4b')
const pix = source('PIX', 'no_bill', '#2a9d94')

const bank = (name: string, color: string) => ({ id: id(), name, color, isArchived: false })
const northBank = bank('Banco Norte', '#f2b880')
const southBank = bank('Banco Sul', '#a9c7f0')
const savings = bank('Poupança', '#b5dcb8')

type Purchase = Pick<MonthEntry, 'description' | 'amountCents'> & {
  person: typeof ana
  source: { id: string; kind: MonthEntry['sourceKind'] }
}

const toEntry = ({ person, source, ...purchase }: Purchase, month: MonthKey) => ({
  ...purchase,
  id: id(),
  month,
  personId: person.id,
  sourceId: source.id,
  sourceKind: source.kind,
  installmentNumber: null,
  installmentTotal: null,
})

function single(month: MonthKey, purchase: Purchase): MonthEntry[] {
  return [{ ...toEntry(purchase, month), purchaseKind: 'single' }]
}

function recurring(purchase: Purchase): MonthEntry[] {
  return MONTHS.map((month) => ({ ...toEntry(purchase, month), purchaseKind: 'recurring' }))
}

function installments(month: MonthKey, [first, total]: [number, number], purchase: Purchase): MonthEntry[] {
  return Array.from({ length: total - first + 1 }, (_, index) => ({
    ...toEntry(purchase, addMonths(month, index)),
    installmentNumber: first + index,
    installmentTotal: total,
    purchaseKind: 'installment',
  }))
}

const entries = [
  installments(OCTOBER, [2, 10], { person: ana, source: visa, description: 'Geladeira', amountCents: 240_00 }),
  recurring({ person: ana, source: visa, description: 'Streaming', amountCents: 44_90 }),
  single(NOVEMBER, { person: ana, source: elo, description: 'Mercado', amountCents: 212_35 }),
  single(DECEMBER, { person: ana, source: master, description: 'Farmácia', amountCents: 86_40 }),
  installments(DECEMBER, [1, 3], { person: ana, source: master, description: 'Presentes de Natal', amountCents: 130_00 }),
  installments(OCTOBER, [5, 12], { person: bruno, source: master, description: 'Notebook', amountCents: 389_00 }),
  single(OCTOBER, { person: bruno, source: master, description: 'Gasolina', amountCents: 180_00 }),
  single(NOVEMBER, { person: bruno, source: master, description: 'Gasolina', amountCents: 165_00 }),
  single(DECEMBER, { person: bruno, source: master, description: 'Gasolina', amountCents: 190_00 }),
  recurring({ person: bruno, source: internet, description: 'Metade da internet', amountCents: 60_00 }),
  installments(NOVEMBER, [1, 4], { person: carla, source: visa, description: 'Passagem aérea', amountCents: 312_50 }),
  installments(OCTOBER, [1, 2], { person: carla, source: elo, description: 'Tênis', amountCents: 149_95 }),
  single(DECEMBER, { person: carla, source: visa, description: 'Jantar', amountCents: 98_70 }),
  installments(OCTOBER, [2, 6], { person: diego, source: elo, description: 'Curso online', amountCents: 129_00 }),
  single(NOVEMBER, { person: diego, source: pix, description: 'Empréstimo', amountCents: 300_00 }),
  single(DECEMBER, { person: diego, source: visa, description: 'Livros', amountCents: 74_90 }),
].flat()

export const demoHistory: History = {
  registry: {
    people: [ana, bruno, carla, diego],
    sources: [visa, master, elo, internet, rent, pix],
    banks: [northBank, southBank, savings],
  },
  months: MONTHS.map((month) => ({ month, isClosed: month !== DECEMBER })),
  entries,
  records: [
    ...[ana, bruno, carla, diego].map(({ id }) => ({
      personId: id, month: OCTOBER, status: 'paid' as const, paidCents: null,
    })),
    ...[ana, bruno, carla].map(({ id }) => ({
      personId: id, month: NOVEMBER, status: 'paid' as const, paidCents: null,
    })),
    { personId: diego.id, month: NOVEMBER, status: 'partial', paidCents: 229_00 },
    { personId: ana.id, month: DECEMBER, status: 'paid', paidCents: null },
  ],
}

function bills(visaCents: number, masterCents: number, eloCents: number): MonthContent['bills'] {
  return [
    { sourceId: visa.id, amountCents: visaCents },
    { sourceId: master.id, amountCents: masterCents },
    { sourceId: elo.id, amountCents: eloCents },
    { sourceId: internet.id, amountCents: 119_90 },
    { sourceId: rent.id, amountCents: 1450_00 },
  ]
}

function item(
  description: string,
  bank: typeof northBank,
  amountCents: number,
  { offsetCents = 0, isPaid = true, kind = 'regular' }: Partial<PaycheckItem> = {},
): PaycheckItem {
  return { id: id(), kind, description, bankId: bank.id, amountCents, offsetCents, isPaid }
}

type PaycheckOptions = { giftsCents: number; travelCents: number; isPaid: boolean }

function paychecks({ giftsCents, travelCents, isPaid }: PaycheckOptions): MonthPaycheck[] {
  return [
    {
      id: id(),
      name: 'Quinzenal',
      amountCents: 2400_00,
      repeatsMonthly: true,
      items: [
        item('Mercado', northBank, 800_00, { offsetCents: 150_00 }),
        item('Condomínio', northBank, 480_00),
        item('Plano de saúde', southBank, 390_00),
        item('Combustível', southBank, 250_00),
        item('Presentes', northBank, giftsCents),
      ],
    },
    {
      id: id(),
      name: 'Mensal',
      amountCents: 4500_00,
      repeatsMonthly: true,
      items: [
        item('Minha fatura', northBank, 0, { kind: 'my_invoice', isPaid }),
        item('Reserva de emergência', savings, 500_00),
        item('Viagem de férias', savings, travelCents, { isPaid }),
        item('Academia', southBank, 119_90),
        item('Lazer', southBank, 250_00, { isPaid }),
      ],
    },
  ]
}

const cashback = (amountCents: number) => [{ id: id(), description: 'Cashback', amountCents }]

export const demoMonths: Record<MonthKey, MonthContent | undefined> = {
  [OCTOBER]: {
    bills: bills(1180_45, 1342_90, 512_30),
    paychecks: paychecks({ giftsCents: 120_00, travelCents: 300_00, isPaid: true }),
    standaloneOffsets: cashback(24_10),
  },
  [NOVEMBER]: {
    bills: bills(1386_20, 1295_75, 804_60),
    paychecks: paychecks({ giftsCents: 150_00, travelCents: 400_00, isPaid: true }),
    standaloneOffsets: cashback(38_20),
  },
  [DECEMBER]: {
    bills: bills(1642_80, 1518_35, 436_90),
    paychecks: paychecks({ giftsCents: 300_00, travelCents: 400_00, isPaid: false }),
    standaloneOffsets: cashback(62_55),
  },
}

const note = (description: string, amountCents: number) => ({ id: id(), description, amountCents })

export const demoNoteTables: NoteTable[] = [
  {
    id: id(),
    title: 'Viagem de férias',
    rows: [note('Hospedagem', 1280_00), note('Passagens', 940_00), note('Passeios', 450_00)],
  },
  {
    id: id(),
    title: 'Reforma do quarto',
    rows: [note('Tinta', 189_90), note('Armário', 1150_00), note('Luminária', 129_00)],
  },
  { id: id(), title: 'Assinaturas do ano', rows: [note('Domínio', 40_00), note('Armazenamento', 95_90)] },
]
