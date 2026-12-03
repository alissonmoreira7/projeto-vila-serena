import { Fragment, useMemo, useState } from 'react'
import { ChevronDown, PackageOpen, Plus, Search, Warehouse, X } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Empty, Field, Input, PageHeader, Segmented, Select } from '../../components/ui'
import { SlotPlate, buildSlots } from '../../components/SlotGrid'
import { Modal } from '../../components/Modal'
import { PackageDetail } from '../../components/PackageDetail'
import { toast } from '../../components/Toast'
import { useStore } from '../../lib/store'
import { cx, fmtRelative } from '../../lib/format'
import { photoSrc } from '../../lib/photo'
import type { Pkg, SlotMeta } from '../../lib/types'

type Filter = 'todas' | 'livres' | 'ocupadas'

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

const slotName = (meta: Record<number, SlotMeta>, id: number) => meta[id]?.name ?? `Lacuna ${String(id).padStart(2, '0')}`

function TransitionItem({ p, freeFor, meta }: { p: Pkg; freeFor: number[]; meta: Record<number, SlotMeta> }) {
  const moveToSlot = useStore((s) => s.moveToSlot)
  const [target, setTarget] = useState('')
  return (
    <li className="flex flex-wrap items-center gap-3 px-5 py-3 sm:px-6">
      <img src={photoSrc(p.photoIn)} alt="" className="size-10 rounded-lg object-cover ring-1 ring-line" />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold"><span className="tnum">{p.id}</span>, apto <span className="font-plate">{p.aptId}</span></p>
        <p className="text-[12.5px] text-muted">{p.carrier}, chegou {fmtRelative(p.receivedAt)}</p>
      </div>
      <Select className="h-9 w-40 text-[14px]" value={target} onChange={(e) => setTarget(e.target.value)} aria-label="Lacuna de destino">
        <option value="">Lacuna…</option>
        {freeFor.map((id) => <option key={id} value={id}>{slotName(meta, id)}</option>)}
      </Select>
      <Button size="sm" variant="primary" disabled={!target} onClick={() => {
        const r = moveToSlot(p.id, Number(target))
        if (r.ok) toast.ok(`${p.id} movido para ${slotName(meta, Number(target))}`, 'Moradores avisados do novo local.')
        else toast.error('Não foi possível mover', r.error)
      }}>Mover</Button>
    </li>
  )
}

function NewSlotModal({ open, onClose, suggested }: { open: boolean; onClose: () => void; suggested: string }) {
  const addSlot = useStore((s) => s.addSlot)
  const [name, setName] = useState('')
  const [dims, setDims] = useState({ width: '', height: '', depth: '' })
  const [error, setError] = useState<string | null>(null)

  const close = () => { setName(''); setDims({ width: '', height: '', depth: '' }); setError(null); onClose() }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = addSlot({
      name: name.trim() || suggested,
      width: Number(dims.width), height: Number(dims.height), depth: Number(dims.depth),
    })
    if (!r.ok) { setError(r.error); return }
    toast.ok(`${r.data.name} cadastrada`, `${r.data.width} × ${r.data.height} × ${r.data.depth} cm, livre para uso.`)
    close()
  }

  const dim = (key: keyof typeof dims, label: string) => (
    <Field label={label}>
      <div className="relative">
        <Input type="number" inputMode="decimal" min={1} max={300} value={dims[key]} placeholder="0" aria-label={`${label} em centímetros`}
          onChange={(e) => { setDims({ ...dims, [key]: e.target.value }); setError(null) }} className="font-plate pr-10" />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] text-faint">cm</span>
      </div>
    </Field>
  )

  return (
    <Modal open={open} onClose={close} title="Nova lacuna" size="sm"
      footer={<>
        <Button variant="ghost" onClick={close}>Cancelar</Button>
        <Button variant="primary" type="submit" form="new-slot">Cadastrar lacuna</Button>
      </>}>
      <form id="new-slot" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nome">
          <Input autoFocus value={name} placeholder={suggested} onChange={(e) => { setName(e.target.value); setError(null) }} />
        </Field>
        <div className="grid grid-cols-3 gap-3">
          {dim('width', 'Largura')}
          {dim('height', 'Altura')}
          {dim('depth', 'Profundidade')}
        </div>
        {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
      </form>
    </Modal>
  )
}

export default function Lacunas() {
  const packages = useStore((s) => s.packages)
  const slotIds = useStore((s) => s.slots)
  const meta = useStore((s) => s.slotMeta)
  const slots = useMemo(() => buildSlots(slotIds, packages), [slotIds, packages])
  const [filter, setFilter] = useState<Filter>('todas')
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState<number | null>(null)
  const [creating, setCreating] = useState(false)
  const [detail, setDetail] = useState<Pkg | null>(null)

  const transition = packages.filter((p) => p.status === 'aguardando' && p.slotId == null)
  const occupied = slots.filter((s) => s.aptId).length
  const q = norm(query.trim())
  const rows = slots
    .filter((s) => (filter === 'todas' ? true : filter === 'livres' ? !s.aptId : !!s.aptId))
    .filter((s) => !q || [
      slotName(meta, s.id), String(s.id), s.aptId ?? '',
      ...s.packages.flatMap((p) => [p.id, p.code, p.recipientName ?? '', p.carrier]),
    ].some((t) => norm(t).includes(q)))
  const suggested = `Lacuna ${String(Math.max(0, ...slotIds) + 1).padStart(2, '0')}`
  const toggle = (id: number) => setOpen((cur) => (cur === id ? null : id))

  return (
    <>
      <PageHeader title="Lacunas"
        actions={<>
          <label className="relative block w-full sm:w-80">
            <span className="sr-only">Buscar lacuna</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => { setQuery(e.target.value); setOpen(null) }}
              placeholder="Buscar lacuna, apto ou morador" className="h-10 bg-surface pl-10 pr-9 text-[14px]" />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Limpar busca"
                className="focus-ring absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-faint hover:text-ink">
                <X size={15} />
              </button>
            )}
          </label>
          <Button variant="primary" icon={<Plus size={17} />} onClick={() => setCreating(true)}>Nova lacuna</Button>
        </>} />

      <Card className="overflow-hidden">
        <div className="px-5 pt-5 sm:px-6">
          <Segmented value={filter} onChange={(v) => { setFilter(v); setOpen(null) }} options={[
            { value: 'todas', label: <>Todas <span className="font-plate ml-1 opacity-60">{slots.length}</span></> },
            { value: 'livres', label: <>Livres <span className="font-plate ml-1 opacity-60">{slots.length - occupied}</span></> },
            { value: 'ocupadas', label: <>Ocupadas <span className="font-plate ml-1 opacity-60">{occupied}</span></> },
          ]} />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead>
              <tr className="border-y border-line bg-paper/60 text-[12.5px] text-muted">
                <th className="py-2.5 pl-5 pr-3 font-semibold sm:pl-6">Lacuna</th>
                <th className="px-3 py-2.5 text-right font-semibold">Largura</th>
                <th className="px-3 py-2.5 text-right font-semibold">Altura</th>
                <th className="px-3 py-2.5 text-right font-semibold">Profundidade</th>
                <th className="py-2.5 pl-10 pr-3 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Encomendas</th>
                <th className="w-12 py-2.5 pr-5 sm:pr-6"><span className="sr-only">Detalhes</span></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => {
                const m = meta[s.id]
                const isOpen = open === s.id
                const canOpen = s.packages.length > 0
                return (
                  <Fragment key={s.id}>
                    <tr onClick={() => canOpen && toggle(s.id)}
                      className={cx('border-b border-line transition-colors', canOpen && 'cursor-pointer hover:bg-paper/70', isOpen && 'bg-paper/70')}>
                      <td className="py-3 pl-5 pr-3 sm:pl-6">
                        <span className="flex items-center gap-3">
                          <SlotPlate n={s.id} className="text-[13px]" />
                          <span className="font-semibold">{slotName(meta, s.id)}</span>
                        </span>
                      </td>
                      <td className="font-plate px-3 py-3 text-right text-ink-soft">{m ? `${m.width} cm` : '—'}</td>
                      <td className="font-plate px-3 py-3 text-right text-ink-soft">{m ? `${m.height} cm` : '—'}</td>
                      <td className="font-plate px-3 py-3 text-right text-ink-soft">{m ? `${m.depth} cm` : '—'}</td>
                      <td className="py-3 pl-10 pr-3">
                        {s.aptId ? <Badge tone="warn" dot>Ocupada</Badge> : <Badge tone="ok" dot>Livre</Badge>}
                      </td>
                      <td className="px-3 py-3 text-ink-soft">
                        {s.aptId
                          ? <>Apto <span className="font-plate font-semibold text-ink">{s.aptId}</span>
                              <span className="text-muted">, {s.packages.length} {s.packages.length === 1 ? 'volume' : 'volumes'}</span></>
                          : <span className="text-faint">—</span>}
                      </td>
                      <td className="py-3 pr-5 text-right sm:pr-6">
                        {canOpen && (
                          <button type="button" aria-expanded={isOpen} aria-label={`Ver encomendas de ${slotName(meta, s.id)}`}
                            onClick={(e) => { e.stopPropagation(); toggle(s.id) }}
                            className="focus-ring grid size-8 place-items-center rounded-lg text-muted hover:bg-ink/5 hover:text-ink">
                            <ChevronDown size={17} className={cx('transition-transform', isOpen && 'rotate-180')} />
                          </button>
                        )}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className="border-b border-line bg-paper/40">
                        <td colSpan={7} className="px-5 py-1.5 sm:px-6">
                          <ul className="divide-y divide-line">
                            {s.packages.map((p) => (
                              <li key={p.id}>
                                <button onClick={() => setDetail(p)} className="flex w-full items-center gap-3 rounded-lg py-2.5 text-left">
                                  <img src={photoSrc(p.photoIn)} alt="" className="size-10 rounded-lg object-cover ring-1 ring-line" />
                                  <span className="min-w-0 flex-1">
                                    <span className="block text-[14px] font-semibold">{p.recipientName ?? `Apto ${p.aptId}`}
                                      <span className="font-normal text-muted">, {p.carrier}</span></span>
                                    <span className="font-plate block truncate text-[12px] text-muted">{p.id} · {p.code}</span>
                                  </span>
                                  <span className="text-[12.5px] text-muted">{fmtRelative(p.receivedAt)}</span>
                                </button>
                              </li>
                            ))}
                          </ul>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <Empty icon={<PackageOpen />}
              title={q ? `Nada encontrado para "${query.trim()}"` : filter === 'livres' ? 'Nenhuma lacuna livre' : 'Nenhuma lacuna ocupada'}
              action={q ? <Button size="sm" onClick={() => setQuery('')}>Limpar busca</Button> : undefined} />
          )}
        </div>
      </Card>

      <Card className="mt-5">
        <CardHeader title={<span className="flex items-center gap-2"><Warehouse size={16} /> Área de transição</span>} />
        {transition.length === 0 ? (
          <p className="px-5 pb-5 pt-3 text-[13.5px] text-muted sm:px-6">Nenhum pacote na área de transição.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line pb-2">
            {transition.map((p) => (
              <TransitionItem key={p.id} p={p} meta={meta}
                freeFor={slots.filter((s) => !s.aptId || s.aptId === p.aptId).map((s) => s.id)} />
            ))}
          </ul>
        )}
      </Card>

      <NewSlotModal open={creating} onClose={() => setCreating(false)} suggested={suggested} />
      <PackageDetail p={detail} onClose={() => setDetail(null)} showDeliver />
    </>
  )
}
