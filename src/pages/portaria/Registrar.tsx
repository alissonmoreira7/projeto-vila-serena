import { useEffect, useMemo, useState } from 'react'
import { Check, Clock, Info, Keyboard, Lock, ScanLine, Warehouse } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Chip, Field, Input, Notice, PageHeader, Steps } from '../../components/ui'
import { PhotoCapture } from '../../components/PhotoCapture'
import { QrScanner } from '../../components/QrScanner'
import { SlotGrid, SlotLegend, buildSlots } from '../../components/SlotGrid'
import { RecipientPicker, type Recipient } from '../../components/RecipientPicker'
import { toast } from '../../components/Toast'
import { useStore, isOnline, locationLabel } from '../../lib/store'
import { CARRIERS } from '../../lib/mock'
import { fmtDateTime, cx } from '../../lib/format'
import type { Pkg } from '../../lib/types'

type Errors = Partial<Record<'carrier' | 'code' | 'apt' | 'photo' | 'slot', string>>

export default function Registrar() {
  const apartments = useStore((s) => s.apartments)
  const residents = useStore((s) => s.residents)
  const packages = useStore((s) => s.packages)
  const slotIds = useStore((s) => s.slots)
  const online = useStore(isOnline)
  const registerPackage = useStore((s) => s.registerPackage)

  const [carrier, setCarrier] = useState('Mercado Livre')
  const [otherCarrier, setOtherCarrier] = useState('')
  const [code, setCode] = useState('')
  const [recipient, setRecipient] = useState<Recipient | null>(null)
  const aptId = recipient?.aptId ?? ''
  const [photo, setPhoto] = useState('')
  const [slot, setSlot] = useState<number | null>(null)
  const [transition, setTransition] = useState(false)
  const [scan, setScan] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [last, setLast] = useState<Pkg | null>(null)
  const [clock, setClock] = useState(Date.now())

  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 15_000)
    return () => clearInterval(t)
  }, [])

  const slots = useMemo(() => buildSlots(slotIds, packages), [slotIds, packages])
  const freeCount = slots.filter((s) => !s.aptId).length
  const aptResidents = residents.filter((r) => r.aptId === aptId && r.active)
  const effectiveCarrier = carrier === 'Outra' ? otherCarrier.trim() : carrier

  // Se a lacuna escolhida passou a ser de outro apto ao trocar o apartamento, limpa a escolha
  useEffect(() => {
    if (slot == null) return
    const s = slots.find((x) => x.id === slot)
    if (s?.aptId && s.aptId !== aptId) setSlot(null)
  }, [aptId, slot, slots])

  function reset() {
    setCode(''); setRecipient(null); setPhoto(''); setSlot(null); setTransition(false); setErrors({}); setOtherCarrier('')
  }

  function submit() {
    const e: Errors = {}
    if (!effectiveCarrier) e.carrier = 'Informe o nome da transportadora ou escolha "Não informada".'
    if (!code.trim()) e.code = 'Leia a etiqueta ou digite o código do pacote.'
    if (!aptId) e.apt = 'Escolha o destinatário (nome do morador ou nº do apto).'
    if (!photo) e.photo = 'Recusado: tire a foto do volume antes de salvar.'
    if (slot == null && !transition) e.slot = 'Escolha uma lacuna livre (ou use a área de transição).'
    setErrors(e)
    if (Object.keys(e).length) {
      toast.error('Cadastro incompleto', Object.values(e)[0])
      return
    }
    const r = registerPackage({ code, carrier: effectiveCarrier, aptId, recipientId: recipient?.residentId, slotId: transition ? null : slot, photoIn: photo })
    if (!r.ok) {
      toast.error('Não foi possível salvar', r.error)
      return
    }
    setLast(r.data)
    toast.ok(`${r.data.id} guardado em ${locationLabel(r.data)}`,
      r.data.slotId == null ? 'O aviso aos moradores sai quando o pacote for para uma lacuna.'
        : online ? `Moradores do Apto ${aptId} avisados agora.` : 'Salvo no aparelho. Os avisos saem quando a internet voltar.')
    reset()
  }

  const steps = [
    { label: 'Código', done: !!code.trim() },
    { label: 'Destinatário', done: !!aptId },
    { label: 'Foto', done: !!photo },
    { label: 'Lacuna', done: slot != null || transition },
  ]

  return (
    <>
      <PageHeader title="Registrar encomenda" />

      {last && (
        <Notice tone="ok" icon={<Check size={18} />} className="mb-5"
          title={<>Encomenda <span className="tnum">{last.id}</span> registrada · {locationLabel(last)}</>}>
          {last.code} · {last.recipientName ? `${last.recipientName}, ` : ''}Apto {last.aptId} · {fmtDateTime(last.receivedAt)}. {last.slotId == null ? 'Aviso sai quando o pacote for para uma lacuna.' : last.synced ? 'Aviso enviado aos moradores.' : 'Aviso na fila: será enviado ao reconectar.'}
        </Notice>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.1fr_1fr]">
        <Card>
          <CardHeader title="Dados do pacote" />
          <div className="space-y-5 px-5 pb-6 pt-5 sm:px-6">
            <div>
              <p className="mb-1.5 text-[13px] font-semibold text-ink-soft">Transportadora ou plataforma</p>
              <div className="flex flex-wrap gap-2">
                {[...CARRIERS, 'Outra', 'Não informada'].map((c) => (
                  <Chip key={c} active={carrier === c} onClick={() => setCarrier(c)}>{c}</Chip>
                ))}
              </div>
              {carrier === 'Outra' && (
                <Input className={cx('mt-2', errors.carrier && 'border-danger')} placeholder="Nome da empresa" value={otherCarrier}
                  onChange={(e) => { setOtherCarrier(e.target.value); setErrors((x) => ({ ...x, carrier: undefined })) }} />
              )}
              {errors.carrier && <p className="mt-1.5 text-[12.5px] font-medium text-danger">{errors.carrier}</p>}
            </div>

            <Field label="Código do pacote" error={errors.code}>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Keyboard size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
                  <Input className={cx('tnum pl-10 font-plate uppercase', errors.code && 'border-danger')} value={code}
                    onChange={(e) => { setCode(e.target.value); setErrors((x) => ({ ...x, code: undefined })) }}
                    placeholder="Ex.: MLB3378120045" />
                </div>
                <Button type="button" variant="primary" size="md" className="h-11" icon={<ScanLine size={17} />} onClick={() => setScan(true)}>
                  Ler etiqueta
                </Button>
              </div>
            </Field>

            <div>
              <RecipientPicker value={recipient} residents={residents} apartments={apartments} error={errors.apt}
                onChange={(v) => { setRecipient(v); setErrors((x) => ({ ...x, apt: undefined })) }} />
              {aptId && aptResidents.length > 0 && (
                <p className="mt-2 text-[12.5px] text-muted">
                  Serão avisados: {aptResidents.map((r) => r.name).join(', ')}.
                </p>
              )}
            </div>

            <Field label="Data e hora de entrada">
              <div className="flex h-11 items-center gap-2.5 rounded-xl border border-line bg-paper px-3.5 text-[15px] text-muted">
                <Clock size={16} /> <span className="tnum">{fmtDateTime(clock)}</span>
                <Lock size={14} className="ml-auto text-faint" />
              </div>
            </Field>

            <PhotoCapture label="Foto do volume" value={photo} seed={code} stage="in" error={errors.photo}
              onChange={(v) => { setPhoto(v); setErrors((x) => ({ ...x, photo: undefined })) }} />
          </div>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Onde guardar" description={aptId ? `Apto ${aptId}` : undefined}
              action={<Badge tone={freeCount ? 'ok' : 'danger'}>{freeCount} livres</Badge>} />
            <div className="space-y-4 px-5 pb-5 pt-4 sm:px-6">
              <div className={cx(transition && 'pointer-events-none opacity-40')}>
                <SlotGrid slots={slots} selected={transition ? null : slot} forApt={aptId || undefined}
                  onSelect={(id) => { setSlot(id); setTransition(false); setErrors((x) => ({ ...x, slot: undefined })) }}
                  onBlocked={(s) => toast.error(`Lacuna ${s.id} recusada`, `Está ocupada pelo Apto ${s.aptId}. Escolha uma lacuna livre.`)} />
              </div>
              <SlotLegend withApt={!!aptId} />
              <button type="button" onClick={() => { setTransition(!transition); setSlot(null); setErrors((x) => ({ ...x, slot: undefined })) }}
                className={cx('focus-ring flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors',
                  transition ? 'border-accent bg-accent text-white' : 'border-dashed border-line-strong hover:border-ink/40')}>
                <Warehouse size={18} className={transition ? 'text-accent-bright' : 'text-muted'} />
                <span className="flex-1">
                  <span className="block text-[14px] font-semibold">Área de transição</span>
                  <span className={cx('block text-[12.5px]', transition ? 'text-white/70' : 'text-muted')}>Sem lacuna livre</span>
                </span>
                {transition && <Check size={18} />}
              </button>
              {errors.slot && <p className="text-[12.5px] font-medium text-danger">{errors.slot}</p>}
            </div>
          </Card>

          <Card className="p-5 sm:p-6">
            <Steps items={steps} />
            <Button variant="primary" size="xl" className="mt-5 w-full" onClick={submit}>
              Salvar e avisar moradores
            </Button>
            {!online && (
              <p className="mt-3 flex items-start gap-2 text-[12.5px] text-muted">
                <Info size={14} className="mt-0.5 shrink-0" />
                Sem internet: o registro fica no aparelho e sincroniza sozinho.
              </p>
            )}
          </Card>
        </div>
      </div>

      <QrScanner open={scan} onClose={() => setScan(false)} title="Ler etiqueta do pacote"
        onResult={(t) => { setCode(t.trim().toUpperCase()); toast.ok('Etiqueta lida', t) }} />
    </>
  )
}
