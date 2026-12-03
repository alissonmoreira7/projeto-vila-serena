import { useMemo, useState } from 'react'
import { Plus, Search, UserRound, X } from 'lucide-react'
import { Badge, Button, Card, Empty, Field, Input, PageHeader, Segmented, Select } from '../../components/ui'
import { Modal } from '../../components/Modal'
import { toast } from '../../components/Toast'
import { useStore } from '../../lib/store'

type Filter = 'todos' | 'titular' | 'dependente'

const norm = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

function NewResidentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const apartments = useStore((s) => s.apartments)
  const residents = useStore((s) => s.residents)
  const registerTitular = useStore((s) => s.registerTitular)
  const [form, setForm] = useState({ name: '', aptId: '', phone: '', email: '' })
  const [error, setError] = useState<string | null>(null)

  const titularOf = (aptId: string) => residents.find((r) => r.aptId === aptId && r.role === 'titular' && r.active)
  const set = (k: keyof typeof form, v: string) => { setForm({ ...form, [k]: v }); setError(null) }
  const close = () => { setForm({ name: '', aptId: '', phone: '', email: '' }); setError(null); onClose() }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const r = registerTitular(form)
    if (!r.ok) { setError(r.error); return }
    toast.ok(`${r.data.name} cadastrado no Apto ${r.data.aptId}`, `Convite de primeiro acesso enviado para ${r.data.email}.`)
    close()
  }

  return (
    <Modal open={open} onClose={close} title="Novo morador" size="sm"
      footer={<>
        <Button variant="ghost" onClick={close}>Cancelar</Button>
        <Button variant="primary" type="submit" form="new-resident">Cadastrar morador</Button>
      </>}>
      <form id="new-resident" onSubmit={submit} noValidate className="space-y-4">
        <Field label="Nome completo">
          <Input autoFocus value={form.name} onChange={(e) => set('name', e.target.value)} autoComplete="off" />
        </Field>
        <Field label="Apartamento">
          <Select value={form.aptId} onChange={(e) => set('aptId', e.target.value)}>
            <option value="">Escolha…</option>
            {apartments.map((a) => {
              const t = titularOf(a.id)
              return <option key={a.id} value={a.id} disabled={!!t}>Apto {a.id}{t ? `, titular ${t.name}` : ''}</option>
            })}
          </Select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="E-mail">
            <Input type="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="nome@email.com" />
          </Field>
          <Field label="Celular">
            <Input type="tel" inputMode="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} placeholder="(71) 9 0000-0000" />
          </Field>
        </div>
        <p className="rounded-xl bg-paper px-3.5 py-2.5 text-[12.5px] text-muted">
          Entra como titular. Os familiares são cadastrados por ele no app.
        </p>
        {error && <p className="text-[13px] font-medium text-danger">{error}</p>}
      </form>
    </Modal>
  )
}

export default function Moradores() {
  const residents = useStore((s) => s.residents)
  const [filter, setFilter] = useState<Filter>('todos')
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)

  const active = useMemo(
    () => residents.filter((r) => r.active).sort((a, b) =>
      a.aptId.localeCompare(b.aptId) || (a.role === b.role ? a.name.localeCompare(b.name) : a.role === 'titular' ? -1 : 1)),
    [residents],
  )
  const q = norm(query.trim())
  const rows = active
    .filter((r) => filter === 'todos' || r.role === filter)
    .filter((r) => !q || [r.name, r.aptId, r.email, r.phone].some((t) => norm(t).includes(q)))
  const titulares = active.filter((r) => r.role === 'titular').length

  return (
    <>
      <PageHeader title="Moradores"
        actions={<>
          <label className="relative block w-full sm:w-80">
            <span className="sr-only">Buscar morador</span>
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar nome, apto ou contato" className="h-10 bg-surface pl-10 pr-9 text-[14px]" />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Limpar busca"
                className="focus-ring absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-faint hover:text-ink">
                <X size={15} />
              </button>
            )}
          </label>
          <Button variant="primary" icon={<Plus size={17} />} onClick={() => setCreating(true)}>Novo morador</Button>
        </>} />

      <Card className="overflow-hidden">
        <div className="px-5 pt-5 sm:px-6">
          <Segmented value={filter} onChange={setFilter} options={[
            { value: 'todos', label: <>Todos <span className="font-plate ml-1 opacity-60">{active.length}</span></> },
            { value: 'titular', label: <>Titulares <span className="font-plate ml-1 opacity-60">{titulares}</span></> },
            { value: 'dependente', label: <>Familiares <span className="font-plate ml-1 opacity-60">{active.length - titulares}</span></> },
          ]} />
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[14px]">
            <thead>
              <tr className="border-y border-line bg-paper/60 text-[12.5px] text-muted">
                <th className="py-2.5 pl-5 pr-3 font-semibold sm:pl-6">Morador</th>
                <th className="px-3 py-2.5 font-semibold">Apto</th>
                <th className="px-3 py-2.5 font-semibold">Vínculo</th>
                <th className="px-3 py-2.5 font-semibold">E-mail</th>
                <th className="px-3 py-2.5 font-semibold">Celular</th>
                <th className="py-2.5 pl-3 pr-5 font-semibold sm:pr-6">Acesso</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const pending = r.device === 'Aguardando primeiro acesso'
                return (
                  <tr key={r.id} className="border-b border-line last:border-b-0">
                    <td className="py-3 pl-5 pr-3 sm:pl-6">
                      <span className="font-semibold">{r.name}</span>
                    </td>
                    <td className="font-plate px-3 py-3 font-semibold">{r.aptId}</td>
                    <td className="px-3 py-3">
                      {r.role === 'titular' ? <Badge tone="info">Titular</Badge> : <Badge tone="neutral">Familiar</Badge>}
                    </td>
                    <td className="max-w-[220px] truncate px-3 py-3 text-ink-soft">{r.email || <span className="text-faint">—</span>}</td>
                    <td className="font-plate px-3 py-3 text-ink-soft">{r.phone || <span className="text-faint">—</span>}</td>
                    <td className="py-3 pl-3 pr-5 sm:pr-6">
                      {r.blocked ? <Badge tone="danger" dot>Bloqueado</Badge>
                        : pending ? <Badge tone="warn" dot>Convite enviado</Badge>
                        : <Badge tone="ok" dot>Ativo</Badge>}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {rows.length === 0 && (
            <Empty icon={<UserRound />} title={q ? `Nada encontrado para "${query.trim()}"` : 'Nenhum morador'}
              action={q ? <Button size="sm" onClick={() => setQuery('')}>Limpar busca</Button> : undefined} />
          )}
        </div>
      </Card>

      <NewResidentModal open={creating} onClose={() => setCreating(false)} />
    </>
  )
}
