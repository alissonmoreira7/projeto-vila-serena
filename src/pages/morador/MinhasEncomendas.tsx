import { useState } from 'react'
import { Link } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Expand, KeyRound, PackageCheck, ShieldAlert } from 'lucide-react'
import { Button, Card, Empty, Notice } from '../../components/ui'
import { SlotPlate } from '../../components/SlotGrid'
import { LogoMark } from '../../components/Logo'
import { Modal } from '../../components/Modal'
import { useStore, useCurrentResident } from '../../lib/store'
import { fmtDateTime, fmtRelative, firstName, greeting } from '../../lib/format'
import { photoSrc } from '../../lib/photo'
import type { Pkg } from '../../lib/types'

function PackageCard({ p, canAuthorize }: { p: Pkg; canAuthorize: boolean }) {
  const [zoom, setZoom] = useState(false)
  return (
    <li className="overflow-hidden rounded-3xl border border-line/80 bg-surface shadow-soft">
      <div className="flex items-center gap-4 p-4">
        <button onClick={() => setZoom(true)} className="relative size-[72px] shrink-0 overflow-hidden rounded-2xl ring-1 ring-line" aria-label="Ver foto da embalagem">
          <img src={photoSrc(p.photoIn)} alt="Foto da embalagem" className="size-full object-cover" />
        </button>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[16px] font-semibold">{p.carrier}</p>
          <p className="text-[13px] text-muted">Chegou {fmtRelative(p.receivedAt)}</p>
          {p.recipientName && <p className="truncate text-[13px] text-muted">Para {p.recipientName}</p>}
        </div>
        <div className="flex flex-col items-center gap-1 pl-1">
          {p.slotId == null
            ? <span className="font-plate rounded-[5px] bg-warn-soft px-2 pt-1 text-[13px] font-bold text-warn">T</span>
            : <SlotPlate n={p.slotId} className="text-[20px]" />}
          <span className="text-[11.5px] text-muted">{p.slotId == null ? 'transição' : 'lacuna'}</span>
        </div>
      </div>
      {canAuthorize && (
        <Link to={`/morador/autorizar?pacote=${p.id}`}
          className="flex items-center justify-center gap-2 border-t border-line py-3 text-[13.5px] font-semibold text-accent hover:bg-paper">
          <KeyRound size={15} /> Autorizar outra pessoa a retirar
        </Link>
      )}
      <Modal open={zoom} onClose={() => setZoom(false)} title={`Pacote ${p.id}`} size="sm">
        <img src={photoSrc(p.photoIn)} alt="Foto da embalagem" className="w-full rounded-xl" />
        <p className="mt-3 text-[13px] text-muted">Foto tirada pela portaria em {fmtDateTime(p.receivedAt)}.</p>
      </Modal>
    </li>
  )
}

export default function MinhasEncomendas() {
  const me = useCurrentResident()!
  const packages = useStore((s) => s.packages)
  const [big, setBig] = useState(false)
  const pending = packages.filter((p) => p.aptId === me.aptId && p.status === 'aguardando').sort((a, b) => b.receivedAt - a.receivedAt)

  return (
    <div className="mx-auto max-w-3xl">
      <p className="text-[14px] text-muted">Residencial Vila Serena, apto <span className="font-plate">{me.aptId}</span></p>
      <h1 className="display text-[32px] font-semibold leading-tight">{greeting()}, {firstName(me.name)}</h1>

      {me.blocked ? (
        <Notice tone="danger" icon={<ShieldAlert size={18} />} className="mt-5" title="Acesso bloqueado">
          Seu QR Code foi desativado após o bloqueio emergencial. <Link to="/morador/seguranca" className="font-semibold underline">Liberar novo aparelho</Link>
        </Notice>
      ) : (
        <div className="relative mt-6 overflow-hidden rounded-3xl bg-accent p-5 text-white shadow-lift sm:p-6">
          <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full border-[18px] border-white/[0.04]" />
          <div className="relative flex items-center gap-5">
            <button onClick={() => setBig(true)} className="focus-ring relative shrink-0 rounded-2xl bg-white p-2.5" aria-label="Ampliar QR Code">
              <QRCodeSVG value={me.qrCode} size={104} fgColor="#0b2340" />
              <span className="absolute -bottom-2 -right-2 grid size-7 place-items-center rounded-full bg-accent text-white ring-4 ring-ink"><Expand size={13} /></span>
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="grid size-7 place-items-center rounded-lg bg-white"><LogoMark className="h-5" /></span>
                <span className="text-[13px] text-white/60">Cartão de retirada</span>
              </div>
              <p className="display mt-2 truncate text-[22px] font-semibold">{me.name}</p>
              <p className="text-[13.5px] text-white/65">{me.role === 'titular' ? 'Titular' : 'Dependente'} do apto <span className="font-plate text-white">{me.aptId}</span></p>
              <p className="font-plate mt-2 text-[13px] tracking-[0.12em] text-accent-bright">{me.qrCode}</p>
            </div>
          </div>
          <p className="relative mt-4 border-t border-white/15 pt-3 text-[13px] text-white/75">Mostre na portaria para retirar.</p>
        </div>
      )}

      <div className="mt-7 flex items-end justify-between">
        <h2 className="display text-[20px] font-semibold">Prontas para retirar</h2>
        <span className="text-[13px] text-muted">{pending.length} na portaria</span>
      </div>

      {pending.length === 0 ? (
        <Card className="mt-3"><Empty icon={<PackageCheck />} title="Nenhuma encomenda esperando" text="Quando algo chegar, avisamos pelo app e pelos canais que você escolheu." /></Card>
      ) : (
        <ul className="mt-3 grid gap-3 sm:grid-cols-2">
          {pending.map((p) => <PackageCard key={p.id} p={p} canAuthorize={me.role === 'titular' && !me.blocked} />)}
        </ul>
      )}

      <Modal open={big} onClose={() => setBig(false)} title="QR Code de retirada" size="sm">
        <div className="flex flex-col items-center py-2">
          <div className="rounded-2xl bg-white p-4 ring-1 ring-line"><QRCodeSVG value={me.qrCode} size={240} fgColor="#0b2340" /></div>
          <p className="tnum mt-4 font-plate text-[18px] font-bold tracking-[0.15em]">{me.qrCode}</p>
          <p className="mt-1 text-[13px] text-muted">{me.name} · Apto {me.aptId}</p>
          <Button className="mt-5" onClick={() => setBig(false)}>Fechar</Button>
        </div>
      </Modal>
    </div>
  )
}
