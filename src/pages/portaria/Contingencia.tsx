import { useState } from 'react'
import { CircleCheck, Info, UserRound } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Empty, Notice, PageHeader, Steps } from '../../components/ui'
import { PhotoCapture } from '../../components/PhotoCapture'
import { toast } from '../../components/Toast'
import { useStore, locationLabel } from '../../lib/store'
import { fmtRelative, cx } from '../../lib/format'
import { photoSrc } from '../../lib/photo'

/** US-007: retirada presencial quando o morador está sem celular ou sem bateria. */
export default function Contingencia() {
  const session = useStore((s) => s.session)
  const apartments = useStore((s) => s.apartments)
  const residents = useStore((s) => s.residents)
  const packages = useStore((s) => s.packages)
  const deliver = useStore((s) => s.deliver)

  const [aptId, setAptId] = useState('')
  const [residentId, setResidentId] = useState('')
  const [selected, setSelected] = useState<string[]>([])
  const [photo, setPhoto] = useState('')
  const [errors, setErrors] = useState<{ resident?: string; photo?: string; pkg?: string }>({})
  const [done, setDone] = useState<string | null>(null)

  const waitingByApt = (a: string) => packages.filter((p) => p.aptId === a && p.status === 'aguardando')
  const aptResidents = residents.filter((r) => r.aptId === aptId && r.active)
  const pkgs = aptId ? waitingByApt(aptId) : []
  const operator = session?.kind === 'portaria' ? session.operator : ''

  function pickApt(a: string) {
    setAptId(a); setResidentId(''); setPhoto(''); setErrors({}); setDone(null)
    setSelected(waitingByApt(a).map((p) => p.id))
  }

  function finish() {
    const e: typeof errors = {}
    if (!residentId) e.resident = 'Recusado: selecione qual morador cadastrado está recebendo.'
    if (!selected.length) e.pkg = 'Selecione ao menos uma encomenda.'
    if (!photo) e.photo = 'Recusado: a foto de entrega é obrigatória.'
    setErrors(e)
    if (Object.keys(e).length) return toast.error('Não é possível concluir', Object.values(e)[0])
    const r = deliver({ pkgIds: selected, method: 'manual', residentId, photoOut: photo })
    if (!r.ok) return toast.error('Não foi possível concluir', r.error)
    const name = residents.find((x) => x.id === residentId)?.name
    setDone(`${selected.join(', ')} entregue(s) para ${name}. Operador: ${operator}.`)
    toast.ok('Retirada manual registrada', r.data.freedSlots.length ? `Lacuna ${r.data.freedSlots.join(', ')} liberada.` : undefined)
    setAptId(''); setResidentId(''); setSelected([]); setPhoto('')
  }

  return (
    <>
      <PageHeader title="Retirada manual" />

      {done && <Notice tone="ok" icon={<CircleCheck size={18} />} className="mb-5" title="Entrega registrada">{done}</Notice>}

      <Card className="mb-5 p-5 sm:p-6">
        <Steps items={[
          { label: 'Apartamento', done: !!aptId },
          { label: 'Morador conferido', done: !!residentId },
          { label: 'Encomendas', done: selected.length > 0 },
          { label: 'Foto da entrega', done: !!photo },
        ]} />
      </Card>

      <div className="grid gap-5 xl:grid-cols-[1fr_1.15fr]">
        <div className="space-y-5">
          <Card>
            <CardHeader title="1. Apartamento" />
            <div className="grid grid-cols-4 gap-2 px-5 pb-6 pt-4 sm:px-6">
              {apartments.map((a) => {
                const n = waitingByApt(a.id).length
                return (
                  <button key={a.id} onClick={() => pickApt(a.id)} disabled={!n}
                    className={cx('focus-ring relative h-14 rounded-xl border text-[16px] font-bold transition-colors tnum',
                      aptId === a.id ? 'border-accent bg-accent text-white' : n ? 'border-line-strong bg-surface hover:border-ink/40' : 'border-line bg-paper text-faint')}>
                    {a.id}
                    {n > 0 && <span className={cx('absolute right-1.5 top-1.5 min-w-4 rounded-full px-1 text-[10px] leading-4',
                      aptId === a.id ? 'bg-accent-bright text-ink' : 'bg-warn text-white')}>{n}</span>}
                  </button>
                )
              })}
            </div>
          </Card>

          <Card>
            <CardHeader title="2. Quem está retirando?" />
            <div className="px-5 pb-6 pt-4 sm:px-6">
              {!aptId ? <p className="text-[13.5px] text-muted">Escolha o apartamento primeiro.</p> : (
                <div className="space-y-2">
                  {aptResidents.map((r) => (
                    <label key={r.id} className={cx('flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors',
                      residentId === r.id ? 'border-ink' : 'border-line hover:border-line-strong')}>
                      <input type="radio" name="resident" className="size-4 accent-[#0b2340]" checked={residentId === r.id}
                        onChange={() => { setResidentId(r.id); setErrors((x) => ({ ...x, resident: undefined })) }} />
                      <span className="flex-1">
                        <span className="block text-[14.5px] font-semibold">{r.name}</span>
                        <span className="block text-[12.5px] text-muted">{r.role === 'titular' ? 'Titular' : 'Dependente'}</span>
                      </span>
                      {r.blocked && <Badge tone="danger">Celular bloqueado</Badge>}
                    </label>
                  ))}
                  {!aptResidents.length && <Empty icon={<UserRound />} title="Sem moradores cadastrados" />}
                </div>
              )}
              {errors.resident && <p className="mt-2 text-[12.5px] font-medium text-danger">{errors.resident}</p>}
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader title="3. Encomendas e foto" description={aptId ? `Aguardando para o Apto ${aptId}` : 'Escolha o apartamento.'} />
          <div className="space-y-5 px-5 pb-6 pt-4 sm:px-6">
            {pkgs.map((p) => {
              const on = selected.includes(p.id)
              return (
                <label key={p.id} className={cx('flex cursor-pointer items-center gap-4 rounded-2xl border p-3', on ? 'border-ink' : 'border-line')}>
                  <input type="checkbox" className="size-5 accent-[#0b2340]" checked={on}
                    onChange={() => setSelected(on ? selected.filter((x) => x !== p.id) : [...selected, p.id])} />
                  <img src={photoSrc(p.photoIn)} alt="" className="size-12 rounded-lg object-cover ring-1 ring-line" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold"><span className="tnum">{p.id}</span> · {p.carrier}</p>
                    <p className="text-[12px] text-muted">Chegou {fmtRelative(p.receivedAt)}</p>
                  </div>
                  <span className="tnum text-[15px] font-bold">{locationLabel(p)}</span>
                </label>
              )
            })}
            {errors.pkg && <p className="text-[12.5px] font-medium text-danger">{errors.pkg}</p>}
            <PhotoCapture label="Foto da entrega" value={photo} seed={pkgs.find((p) => selected.includes(p.id))?.code ?? 'MANUAL'} stage="out"
              error={errors.photo} onChange={(v) => { setPhoto(v); setErrors((x) => ({ ...x, photo: undefined })) }} />
            <p className="flex items-start gap-2 text-[12.5px] text-muted">
              <Info size={14} className="mt-0.5 shrink-0" /> A entrega fica registrada com o operador responsável: <b className="text-ink-soft">{operator}</b>.
            </p>
            <Button variant="accent" size="xl" className="w-full" onClick={finish} disabled={!aptId}>Concluir retirada manual</Button>
          </div>
        </Card>
      </div>
    </>
  )
}
