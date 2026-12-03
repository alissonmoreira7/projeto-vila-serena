import { History } from 'lucide-react'
import { Badge, Card, Empty, PageHeader } from '../../components/ui'
import { PhotoPair } from '../../components/PackageDetail'
import { useStore, useCurrentResident, methodLabel } from '../../lib/store'
import { fmtDateTime } from '../../lib/format'

/** UC-007: histórico cronológico das encomendas já entregues à unidade */
export default function Historico() {
  const me = useCurrentResident()!
  const packages = useStore((s) => s.packages)
  const list = packages.filter((p) => p.aptId === me.aptId && p.status === 'entregue').sort((a, b) => (b.deliveredAt ?? 0) - (a.deliveredAt ?? 0))

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Histórico" description={`Encomendas já retiradas do Apto ${me.aptId}, com as fotos de entrada e de entrega.`} />
      {list.length === 0 ? <Card><Empty icon={<History />} title="Nenhuma retirada ainda" /></Card> : (
        <ol className="space-y-3">
          {list.map((p) => (
            <li key={p.id}>
              <Card className="p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="text-[15px] font-semibold">{p.carrier} <span className="tnum font-normal text-muted">· {p.id}</span></p>
                    <p className="text-[13px] text-muted">Retirada por <b className="text-ink-soft">{p.deliveredTo}</b></p>
                  </div>
                  <Badge tone="ok" dot>Entregue</Badge>
                </div>
                <PhotoPair p={p} />
                <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[12.5px]">
                  <dt className="text-muted">Chegada</dt><dd className="tnum text-right">{fmtDateTime(p.receivedAt)}</dd>
                  <dt className="text-muted">Retirada</dt><dd className="tnum text-right">{fmtDateTime(p.deliveredAt!)}</dd>
                  <dt className="text-muted">Validação</dt><dd className="text-right">{methodLabel[p.method!]}</dd>
                </dl>
              </Card>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
