import { useState } from 'react'
import { Lock, Pencil, Trash2, UserPlus } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Field, Input, Notice, PageHeader } from '../../components/ui'
import { Modal } from '../../components/Modal'
import { toast } from '../../components/Toast'
import { useStore, useCurrentResident } from '../../lib/store'
import type { Resident } from '../../lib/types'

type Form = { name: string; phone: string; email: string }
const empty: Form = { name: '', phone: '', email: '' }

/** RF-011 / US-004 / UC-006: titular gerencia dependentes do próprio apartamento */
export default function Familia() {
  const me = useCurrentResident()!
  const residents = useStore((s) => s.residents)
  const addDependent = useStore((s) => s.addDependent)
  const updateResident = useStore((s) => s.updateResident)
  const removeResident = useStore((s) => s.removeResident)

  const [modal, setModal] = useState<{ mode: 'add' } | { mode: 'edit'; r: Resident } | null>(null)
  const [form, setForm] = useState<Form>(empty)
  const [error, setError] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<Resident | null>(null)

  const family = residents.filter((r) => r.aptId === me.aptId && r.active).sort((a, b) => (a.role === 'titular' ? -1 : b.role === 'titular' ? 1 : 0))
  const isTitular = me.role === 'titular'

  function save() {
    const r = modal?.mode === 'edit' ? updateResident(me.id, modal.r.id, form) : addDependent(me.id, form)
    if (!r.ok) return setError(r.error)
    toast.ok(modal?.mode === 'edit' ? 'Dados atualizados' : `${form.name} vinculado ao Apto ${me.aptId}`,
      modal?.mode === 'edit' ? undefined : 'Ele já recebe os avisos e tem QR Code próprio.')
    setModal(null)
  }

  function remove(r: Resident) {
    const res = removeResident(me.id, r.id)
    setConfirm(null)
    if (!res.ok) return toast.error('Ação recusada', res.error)
    toast.ok(`${r.name} desvinculado`, 'O QR Code e os tokens dele foram invalidados.')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Minha família" meta={`Apto ${me.aptId}`}
        actions={isTitular && <Button variant="primary" icon={<UserPlus size={16} />} onClick={() => { setForm(empty); setError(null); setModal({ mode: 'add' }) }}>Adicionar familiar</Button>} />

      {!isTitular && (
        <Notice tone="neutral" icon={<Lock size={16} />} className="mb-4" title="Você é dependente nesta unidade">
          Somente o titular pode adicionar, editar ou remover moradores.
        </Notice>
      )}

      <Card>
        <CardHeader title={`${family.length} morador(es)`} />
        <ul className="mt-3 divide-y divide-line">
          {family.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 text-[14.5px] font-semibold">
                  {r.name} {r.id === me.id && <span className="text-[12px] font-normal text-muted">(você)</span>}
                </p>
                <p className="truncate text-[12.5px] text-muted">{r.phone || 'sem telefone'} · {r.email || 'sem e-mail'}</p>
              </div>
              <Badge tone={r.role === 'titular' ? 'info' : 'neutral'}>{r.role === 'titular' ? 'Titular' : 'Familiar'}</Badge>
              {r.blocked && <Badge tone="danger">Bloqueado</Badge>}
              {r.id !== me.id && (
                <div className="flex gap-1">
                  {isTitular && (
                    <Button size="sm" variant="ghost" icon={<Pencil size={14} />}
                      onClick={() => { setForm({ name: r.name, phone: r.phone, email: r.email }); setError(null); setModal({ mode: 'edit', r }) }}>Editar</Button>
                  )}
                  <Button size="sm" variant="danger-soft" icon={isTitular ? <Trash2 size={14} /> : <Lock size={13} />}
                    onClick={() => (isTitular ? setConfirm(r) : remove(r))}>Remover</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
        <div className="h-2" />
      </Card>

      <Modal open={!!modal} onClose={() => setModal(null)} title={modal?.mode === 'edit' ? 'Editar morador' : 'Adicionar morador'} size="sm"
        footer={<><Button onClick={() => setModal(null)}>Cancelar</Button><Button variant="primary" onClick={save}>Salvar</Button></>}>
        <div className="space-y-4">
          <Field label="Nome" error={error}><Input value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setError(null) }} autoFocus /></Field>
          <Field label="Celular"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(71) 9…" /></Field>
          <Field label="E-mail"><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          {modal?.mode === 'add' && <p className="text-[12.5px] text-muted">Recebe os avisos do Apto {me.aptId} e retira com o próprio QR Code.</p>}
        </div>
      </Modal>

      <Modal open={!!confirm} onClose={() => setConfirm(null)} title="Remover morador?" size="sm"
        footer={<><Button onClick={() => setConfirm(null)}>Cancelar</Button><Button variant="danger" onClick={() => confirm && remove(confirm)}>Remover</Button></>}>
        <p className="text-[14px] text-ink-soft"><b>{confirm?.name}</b> deixará de receber avisos. O QR Code e os tokens gerados por ele serão invalidados na hora.</p>
      </Modal>
    </div>
  )
}
