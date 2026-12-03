import { useNavigate } from 'react-router-dom'
import { Lock, PackageCheck } from 'lucide-react'
import { Modal } from './Modal'
import { Badge, Button } from './ui'
import { useStore, locationLabel, methodLabel } from '../lib/store'
import { fmtDateTime } from '../lib/format'
import { photoSrc } from '../lib/photo'
import type { Pkg } from '../lib/types'

export function StatusBadge({ p }: { p: Pkg }) {
  return p.status === 'aguardando'
    ? <Badge tone="warn" dot>Aguardando retirada</Badge>
    : <Badge tone="ok" dot>Entregue</Badge>
}

export function PhotoPair({ p }: { p: Pkg }) {
  const box = (src: string | undefined, label: string, when?: number) => (
    <figure className="min-w-0">
      <div className="aspect-[4/3] overflow-hidden rounded-xl bg-paper ring-1 ring-line">
        {src ? <img src={photoSrc(src)} alt={label} className="size-full object-cover" />
          : <div className="grid size-full place-items-center text-[12.5px] text-faint">Ainda não retirada</div>}
      </div>
      <figcaption className="mt-1.5 text-[12px] text-muted">
        <span className="font-semibold text-ink-soft">{label}</span>{when ? ` · ${fmtDateTime(when)}` : ''}
      </figcaption>
    </figure>
  )
  return (
    <div className="grid grid-cols-2 gap-3">
      {box(p.photoIn, 'Foto de entrada', p.receivedAt)}
      {box(p.photoOut, 'Foto de entrega', p.deliveredAt)}
    </div>
  )
}

/** Detalhe de auditoria: somente leitura. Não há ação de editar ou excluir (US-010, critério #2). */
export function PackageDetail({ p, onClose, showDeliver }: { p: Pkg | null; onClose: () => void; showDeliver?: boolean }) {
  const log = useStore((s) => s.log)
  const navigate = useNavigate()
  if (!p) return null
  const events = log.filter((e) => e.packageId === p.id).sort((a, b) => a.at - b.at)
  const row = (k: string, v: React.ReactNode) => (
    <div className="flex justify-between gap-4 border-b border-line py-2 text-[13.5px] last:border-0">
      <dt className="text-muted">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  )
  return (
    <Modal open onClose={onClose} size="lg" title={<span className="flex items-center gap-2">Encomenda <span className="tnum">{p.id}</span> <StatusBadge p={p} /></span>}
      footer={<>
        {showDeliver && p.status === 'aguardando' && (
          <Button variant="accent" icon={<PackageCheck size={17} />} onClick={() => navigate(`/portaria/entregar?pacote=${p.id}`)}>Entregar esta encomenda</Button>
        )}
        <Button onClick={onClose}>Fechar</Button>
      </>}>
      <div className="grid gap-6 md:grid-cols-[1fr_1.1fr]">
        <div>
          <PhotoPair p={p} />
          <dl className="mt-4">
            {row('Código da etiqueta', <span className="tnum font-plate text-[13px]">{p.code}</span>)}
            {row('Origem', p.carrier)}
            {row('Destinatário', p.recipientName ? `${p.recipientName} · Apto ${p.aptId}` : `Apto ${p.aptId}`)}
            {row('Local', locationLabel(p))}
            {row('Entrada', `${fmtDateTime(p.receivedAt)} · ${p.receivedBy}`)}
            {p.deliveredAt && row('Saída', `${fmtDateTime(p.deliveredAt)} · ${p.deliveredBy}`)}
            {p.deliveredTo && row('Recebido por', p.deliveredTo)}
            {p.method && row('Validação', methodLabel[p.method] + (p.tokenCode ? ` (${p.tokenCode})` : ''))}
            {!p.synced && row('Nuvem', <Badge tone="warn">Pendente de sincronização</Badge>)}
          </dl>
        </div>
        <div>
          <h3 className="mb-3 text-[14px] font-semibold text-ink-soft">Linha do tempo</h3>
          <ol className="relative space-y-4 border-l border-line pl-5">
            {events.map((e) => (
              <li key={e.id} className="relative">
                <span className="absolute -left-[25px] top-1 size-2.5 rounded-full border-2 border-surface bg-accent" />
                <p className="text-[13.5px] leading-snug">{e.action}</p>
                <p className="mt-0.5 text-[12px] text-muted">{fmtDateTime(e.at)} · {e.actor}</p>
              </li>
            ))}
          </ol>
          <div className="mt-6 flex items-start gap-2.5 rounded-xl bg-paper p-3 text-[12.5px] text-muted">
            <Lock size={15} className="mt-0.5 shrink-0" />
            Registro de auditoria imutável. A portaria não pode editar nem excluir encomendas, fotos ou movimentações.
          </div>
        </div>
      </div>
    </Modal>
  )
}
