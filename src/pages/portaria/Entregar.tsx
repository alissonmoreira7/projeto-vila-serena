import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronDown, CircleCheck, KeyRound, QrCode, RotateCcw, ScanLine, ShieldAlert, UserCheck, XCircle } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Input, PageHeader } from '../../components/ui'
import { PhotoCapture } from '../../components/PhotoCapture'
import { QrScanner } from '../../components/QrScanner'
import { toast } from '../../components/Toast'
import { SlotPlate } from '../../components/SlotGrid'
import { useStore, tokenStatus, type CredentialCheck } from '../../lib/store'
import { fmtRelative, fmtRemaining, cx } from '../../lib/format'
import { photoSrc } from '../../lib/photo'

/** Atalhos para a apresentação: credenciais válidas e inválidas para testar os critérios. */
function DemoCredentials({ onPick }: { onPick: (c: string) => void }) {
  const [open, setOpen] = useState(false)
  const residents = useStore((s) => s.residents)
  const packages = useStore((s) => s.packages)
  const tokens = useStore((s) => s.tokens)
  const revoked = useStore((s) => s.revokedQrs)
  const waitingApts = new Set(packages.filter((p) => p.status === 'aguardando').map((p) => p.aptId))
  const qrs = residents.filter((r) => r.active && waitingApts.has(r.aptId))
  const item = (code: string, label: string, tone: 'ok' | 'danger' | 'warn' = 'ok') => (
    <button key={code + label} onClick={() => onPick(code)}
      className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-paper">
      <span className="tnum font-plate text-[13px] font-semibold">{code}</span>
      <Badge tone={tone}>{label}</Badge>
    </button>
  )
  return (
    <Card className="mt-5">
      <button onClick={() => setOpen(!open)} className="flex w-full items-center justify-between px-5 py-4 text-left sm:px-6">
        <span>
          <span className="block text-[14px] font-semibold">Credenciais de demonstração</span>
          <span className="block text-[12.5px] text-muted">Sem câmera na apresentação? Toque para preencher.</span>
        </span>
        <ChevronDown size={18} className={cx('text-muted transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div className="grid gap-4 border-t border-line px-3 py-3 sm:grid-cols-2 sm:px-4">
          <div>
            <p className="px-3 pb-1 text-[13px] font-semibold text-ink-soft">QR Code de moradores</p>
            {qrs.map((r) => item(r.qrCode, `${r.name.split(' ')[0]} · ${r.aptId}${r.blocked ? ' · bloqueado' : ''}`, r.blocked ? 'danger' : 'ok'))}
            {Object.entries(revoked).filter(([, v]) => v.reason === 'bloqueio').map(([code, v]) =>
              item(code, `QR antigo · ${residents.find((r) => r.id === v.residentId)?.name.split(' ')[0]}`, 'danger'))}
          </div>
          <div>
            <p className="px-3 pb-1 text-[13px] font-semibold text-ink-soft">Tokens de uso único</p>
            {tokens.slice(0, 8).map((t) => {
              const st = tokenStatus(t)
              return item(t.code, `${t.packageId} · ${st}`, st === 'ativo' ? 'ok' : st === 'usado' ? 'warn' : 'danger')
            })}
          </div>
        </div>
      )}
    </Card>
  )
}

export default function Entregar() {
  const [params, setParams] = useSearchParams()
  const presetPkg = params.get('pacote') ?? undefined
  const packages = useStore((s) => s.packages)
  const validateCredential = useStore((s) => s.validateCredential)
  const deliver = useStore((s) => s.deliver)

  const [input, setInput] = useState('')
  const [scan, setScan] = useState(false)
  const [check, setCheck] = useState<CredentialCheck | null>(null)
  const [refusal, setRefusal] = useState<{ error: string; blocked?: boolean } | null>(null)
  const [selected, setSelected] = useState<string[]>([])
  const [photo, setPhoto] = useState('')
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [done, setDone] = useState<{ ids: string[]; slots: number[]; to: string } | null>(null)

  const preset = packages.find((p) => p.id === presetPkg && p.status === 'aguardando')

  useEffect(() => { setCheck(null); setRefusal(null) }, [presetPkg])

  function validate(raw = input) {
    setDone(null)
    const r = validateCredential(raw, preset?.id)
    if (!r.ok) {
      setCheck(null)
      setRefusal({ error: r.error, blocked: r.blocked })
      if (r.blocked) toast.error('Retirada bloqueada', 'Alerta registrado no painel da portaria.')
      return
    }
    setRefusal(null)
    setCheck(r.data)
    setSelected(r.data.packages.map((p) => p.id))
    setPhoto('')
    setPhotoError(null)
  }

  function finish() {
    if (!check) return
    if (!photo) {
      setPhotoError('Recusado: a foto da entrega é obrigatória para concluir a baixa.')
      toast.error('Falta a foto de entrega', 'Fotografe a embalagem no momento da entrega.')
      return
    }
    const r = deliver({
      pkgIds: selected,
      method: check.kind,
      photoOut: photo,
      residentId: check.kind === 'qr' ? check.resident.id : undefined,
      tokenCode: check.kind === 'token' ? check.token.code : undefined,
    })
    if (!r.ok) return toast.error('Não foi possível concluir', r.error)
    setDone({ ids: selected, slots: r.data.freedSlots, to: check.holder })
    toast.ok('Entrega concluída', r.data.freedSlots.length ? `Lacuna ${r.data.freedSlots.join(', ')} liberada.` : 'Baixa registrada.')
    restart(false)
  }

  function restart(clearDone = true) {
    setCheck(null); setRefusal(null); setInput(''); setPhoto(''); setPhotoError(null); setSelected([])
    if (clearDone) setDone(null)
    if (presetPkg) setParams({})
  }

  const chosen = check?.packages.filter((p) => selected.includes(p.id)) ?? []

  return (
    <>
      <PageHeader title="Entregar encomenda"
        actions={<Link to="/portaria/contingencia"><Button icon={<UserCheck size={16} />}>Morador sem celular</Button></Link>} />

      {done && (
        <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-ok/20 bg-ok-soft px-5 py-4">
          <CircleCheck className="text-ok" size={26} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-ok">Entrega concluída para {done.to}</p>
            <p className="text-[13.5px] text-ink-soft">
              {done.ids.join(', ')} marcada(s) como entregue. {done.slots.length ? `Lacuna ${done.slots.join(', ')} liberada.` : ''} Moradores avisados.
            </p>
          </div>
          <Button size="sm" onClick={() => setDone(null)}>Ok</Button>
        </div>
      )}

      <div className="grid gap-5 xl:grid-cols-[1fr_1.15fr]">
        <div>
          <Card>
            <CardHeader title="1. Validar credencial"
              description={preset ? `Encomenda ${preset.id}, apto ${preset.aptId}` : undefined} />
            <div className="space-y-4 px-5 pb-6 pt-5 sm:px-6">
              <Button variant="primary" size="xl" className="w-full" icon={<ScanLine size={20} />} onClick={() => setScan(true)}>
                Escanear QR Code
              </Button>
              <div className="flex items-center gap-3 text-[12px] font-medium text-faint">
                <span className="h-px flex-1 bg-line" /> ou digite <span className="h-px flex-1 bg-line" />
              </div>
              <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); validate() }}>
                <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="TK-XXXXXX ou VS302-XXXX"
                  className="tnum font-plate uppercase" aria-label="Código do QR ou token" />
                <Button type="submit" variant="accent" className="h-11">Validar</Button>
              </form>

              {refusal && (
                <div className={cx('flex gap-3 rounded-xl border p-4', refusal.blocked ? 'border-danger bg-danger text-white' : 'border-danger/20 bg-danger-soft text-danger')}>
                  {refusal.blocked ? <ShieldAlert size={22} className="shrink-0" /> : <XCircle size={20} className="shrink-0" />}
                  <div>
                    <p className="font-semibold">{refusal.blocked ? 'ALERTA: credencial bloqueada' : 'Retirada recusada'}</p>
                    <p className={cx('text-[13.5px]', refusal.blocked ? 'text-white/85' : 'text-ink-soft')}>{refusal.error}</p>
                  </div>
                </div>
              )}
            </div>
          </Card>
          <DemoCredentials onPick={(c) => { setInput(c); validate(c) }} />
        </div>

        <Card className={cx(!check && 'opacity-60')}>
          <CardHeader title="2. Buscar pacote e fotografar"
            description={check ? undefined : 'Disponível depois da validação.'}
            action={check && <Button size="sm" variant="ghost" icon={<RotateCcw size={14} />} onClick={() => restart()}>Recomeçar</Button>} />
          {!check ? (
            <div className="grid place-items-center px-6 py-16 text-center text-muted">
              <QrCode size={40} className="text-line-strong" />
              <p className="mt-3 max-w-xs text-[13.5px]">Assim que o código for validado, a encomenda e a lacuna aparecem aqui.</p>
            </div>
          ) : (
            <div className="space-y-5 px-5 pb-6 pt-4 sm:px-6">
              <div className="flex items-center gap-3 rounded-xl bg-paper p-3">
                <span className="grid size-10 place-items-center rounded-xl bg-accent text-white">
                  {check.kind === 'qr' ? <QrCode size={19} /> : <KeyRound size={19} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold">{check.holder}</p>
                  <p className="text-[12.5px] text-muted">
                    {check.kind === 'qr'
                      ? `${check.resident.role === 'titular' ? 'Titular' : 'Dependente'} · Apto ${check.aptId}`
                      : `Terceiro autorizado · token ${check.token.code} · expira em ${fmtRemaining(check.token.expiresAt)}`}
                  </p>
                </div>
                <Badge tone="ok" dot>Válido</Badge>
              </div>

              <ul className="space-y-2">
                {check.packages.map((p) => {
                  const on = selected.includes(p.id)
                  return (
                    <li key={p.id}>
                      <label className={cx('flex cursor-pointer items-center gap-4 rounded-2xl border p-3 transition-colors',
                        on ? 'border-ink bg-surface' : 'border-line bg-paper/50')}>
                        <input type="checkbox" className="size-5 accent-[#0b2340]" checked={on} disabled={check.kind === 'token'}
                          onChange={() => setSelected(on ? selected.filter((x) => x !== p.id) : [...selected, p.id])} />
                        <img src={photoSrc(p.photoIn)} alt="" className="size-14 rounded-lg object-cover ring-1 ring-line" />
                        <div className="min-w-0 flex-1">
                          <p className="text-[14.5px] font-semibold"><span className="tnum">{p.id}</span> · {p.carrier}</p>
                          <p className="tnum truncate font-plate text-[12px] text-muted">{p.code}</p>
                          <p className="text-[12px] text-muted">Chegou {fmtRelative(p.receivedAt)}</p>
                        </div>
                        <div className="text-right">
                          <p className="mb-1 text-[12px] text-muted">{p.slotId == null ? 'Transição' : 'Lacuna'}</p>
                          {p.slotId == null ? <p className="font-plate text-[26px] font-bold leading-none">T</p> : <SlotPlate n={p.slotId} className="text-[26px]" />}
                        </div>
                      </label>
                    </li>
                  )
                })}
              </ul>

              <PhotoCapture label="Foto da entrega" value={photo} seed={chosen[0]?.code ?? 'ENTREGA'} stage="out" error={photoError}
                onChange={(v) => { setPhoto(v); setPhotoError(null) }} />

              <Button variant="accent" size="xl" className="w-full" disabled={!selected.length} onClick={finish}>
                Concluir entrega {selected.length > 1 ? `(${selected.length})` : ''}
              </Button>
            </div>
          )}
        </Card>
      </div>

      <QrScanner open={scan} onClose={() => setScan(false)} title="Escanear QR Code ou token"
        onResult={(t) => { setInput(t); validate(t) }} />
    </>
  )
}
