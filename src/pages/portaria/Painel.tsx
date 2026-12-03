import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AlertTriangle, ChevronRight, LayoutGrid, LifeBuoy, PackageCheck, PackagePlus, ShieldAlert, UserCheck, X } from 'lucide-react'
import { Badge, Card, CardHeader, Empty, PageHeader } from '../../components/ui'
import { PackageDetail } from '../../components/PackageDetail'
import { SlotGrid, SlotPlate, buildSlots } from '../../components/SlotGrid'
import { useStore } from '../../lib/store'
import { fmtRelative, fmtTime, greeting, isSameDay, firstName, cx } from '../../lib/format'
import { photoSrc } from '../../lib/photo'
import type { Pkg } from '../../lib/types'

function Figure({ label, value, of }: { label: string; value: number; of?: number }) {
  return (
    <div className="bg-surface px-5 py-4 sm:px-6">
      <p className="text-[13px] text-muted">{label}</p>
      <p className="font-plate mt-1 text-[34px] font-bold leading-none text-ink">
        {value}{of != null && <span className="text-[20px] font-semibold text-faint">/{of}</span>}
      </p>
    </div>
  )
}

function ActionRow({ to, icon, title, text }: { to: string; icon: React.ReactNode; title: string; text: string }) {
  return (
    <Link to={to} className="focus-ring group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-paper/70 sm:px-6">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold">{title}</span>
        <span className="block text-[13px] text-muted">{text}</span>
      </span>
      <ChevronRight size={18} className="text-faint transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

export default function Painel() {
  const navigate = useNavigate()
  const session = useStore((s) => s.session)
  const packages = useStore((s) => s.packages)
  const slotIds = useStore((s) => s.slots)
  const alerts = useStore((s) => s.alerts)
  const markAlertsSeen = useStore((s) => s.markAlertsSeen)
  const dismissAlert = useStore((s) => s.dismissAlert)
  const [detail, setDetail] = useState<Pkg | null>(null)

  useEffect(() => {
    const t = setTimeout(markAlertsSeen, 1500)
    return () => clearTimeout(t)
  }, [alerts.length, markAlertsSeen])

  const now = Date.now()
  const slots = useMemo(() => buildSlots(slotIds, packages), [slotIds, packages])
  const waiting = packages.filter((p) => p.status === 'aguardando')
  const free = slots.filter((s) => !s.aptId).length
  const today = packages.filter((p) => isSameDay(p.receivedAt, now)).length
  const deliveredToday = packages.filter((p) => p.deliveredAt && isSameDay(p.deliveredAt, now)).length
  const transition = waiting.filter((p) => p.slotId == null).length
  const oldest = [...waiting].sort((a, b) => a.receivedAt - b.receivedAt).slice(0, 6)
  const name = session?.kind === 'portaria' ? firstName(session.name) : ''

  const summary = waiting.length === 0
    ? 'Nenhuma encomenda esperando na portaria.'
    : `${waiting.length} ${waiting.length === 1 ? 'encomenda aguarda' : 'encomendas aguardam'} retirada${transition ? `, ${transition} na área de transição` : ''}.`

  return (
    <>
      <PageHeader meta={new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
        title={`${greeting()}, ${name}`} description={summary} />

      {alerts.length > 0 && (
        <div className="mb-6 space-y-2">
          {alerts.slice(0, 4).map((a) => (
            <div key={a.id} className={cx('flex items-start gap-3 rounded-2xl border px-4 py-3.5',
              a.kind === 'suporte' ? 'border-info/20 bg-info-soft' : 'border-danger/25 bg-danger-soft')}>
              <span className={cx('mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg text-white', a.kind === 'suporte' ? 'bg-info' : 'bg-danger')}>
                {a.kind === 'suporte' ? <LifeBuoy size={16} /> : a.kind === 'bloqueio' ? <ShieldAlert size={16} /> : <AlertTriangle size={16} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={cx('text-[14.5px] font-semibold', a.kind === 'suporte' ? 'text-info' : 'text-danger')}>
                  {a.title} {!a.seen && <Badge tone="dark" className="ml-1">novo</Badge>}
                </p>
                <p className="text-[13.5px] text-ink-soft">{a.body}</p>
                <p className="mt-0.5 text-[12px] text-muted">{fmtRelative(a.at)}</p>
              </div>
              <button onClick={() => dismissAlert(a.id)} aria-label="Dispensar alerta"
                className="focus-ring grid size-7 place-items-center rounded-lg text-muted hover:bg-ink/5"><X size={15} /></button>
            </div>
          ))}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <Card className="overflow-hidden">
          <div className="grid grid-cols-2 gap-px border-b border-line bg-line sm:grid-cols-4">
            <Figure label="Aguardando" value={waiting.length} />
            <Figure label="Recebidas hoje" value={today} />
            <Figure label="Entregues hoje" value={deliveredToday} />
            <Figure label="Lacunas livres" value={free} of={slots.length} />
          </div>
          <div className="p-5 sm:p-6">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="display text-[17px] font-semibold">Escaninhos agora</h2>
              <Link to="/portaria/lacunas" className="text-[13.5px] font-semibold text-accent hover:underline">Ver lacunas</Link>
            </div>
            <SlotGrid slots={slots} onSelect={() => navigate('/portaria/lacunas')} />
          </div>
        </Card>

        <div className="flex flex-col gap-5">
          <Link to="/portaria/registrar"
            className="focus-ring group relative flex min-h-[176px] flex-col justify-between overflow-hidden rounded-3xl bg-accent p-6 text-white shadow-lift">
            <span className="grid size-11 place-items-center rounded-xl bg-white/15 text-white"><PackagePlus size={22} /></span>
            <span>
              <span className="display block text-[24px] font-semibold">Registrar encomenda</span>
              <span className="mt-1 block max-w-[30ch] text-[14px] text-white/75">Leia a etiqueta, fotografe a caixa e escolha o escaninho.</span>
            </span>
            <ChevronRight size={22} className="absolute right-6 top-6 text-white/40 transition-transform group-hover:translate-x-1" />
          </Link>
          <Card className="divide-y divide-line overflow-hidden">
            <ActionRow to="/portaria/entregar" icon={<PackageCheck size={19} />} title="Entregar encomenda" text="Ler o QR Code do morador ou um token" />
            <ActionRow to="/portaria/contingencia" icon={<UserCheck size={19} />} title="Retirada manual" text="Morador sem celular ou sem bateria" />
            <ActionRow to="/portaria/lacunas" icon={<LayoutGrid size={19} />} title="Lacunas" text="Status, dimensões e cadastro" />
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader title="Há mais tempo na portaria"
          action={<Link to="/portaria/encomendas" className="text-[13.5px] font-semibold text-accent hover:underline">Ver todas</Link>} />
        {oldest.length === 0 ? <Empty icon={<PackageCheck />} title="Nenhuma encomenda aguardando" text="Quando algo chegar, registre em Registrar encomenda." /> : (
          <ul className="mt-3 divide-y divide-line">
            {oldest.map((p) => (
              <li key={p.id}>
                <button onClick={() => setDetail(p)} className="flex w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-paper/70 sm:px-6">
                  <img src={photoSrc(p.photoIn)} alt="" className="size-11 shrink-0 rounded-lg object-cover ring-1 ring-line" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[14.5px] font-semibold">{p.recipientName ?? `Apto ${p.aptId}`}
                      <span className="font-normal text-muted">, apto <span className="font-plate">{p.aptId}</span></span>
                    </p>
                    <p className="text-[13px] text-muted">{p.carrier}, chegou {fmtRelative(p.receivedAt)} às {fmtTime(p.receivedAt)}</p>
                  </div>
                  {p.slotId == null ? <Badge tone="warn">Transição</Badge> : <SlotPlate n={p.slotId} className="text-[15px]" />}
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="h-2" />
      </Card>
      <PackageDetail p={detail} onClose={() => setDetail(null)} showDeliver />
    </>
  )
}
