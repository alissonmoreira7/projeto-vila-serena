import { useMemo, useState } from 'react'
import { Lock, PackageSearch, Search } from 'lucide-react'
import { Badge, Card, Empty, Input, PageHeader, Segmented, Select } from '../../components/ui'
import { PackageDetail, StatusBadge } from '../../components/PackageDetail'
import { useStore, locationLabel } from '../../lib/store'
import { fmtDateTime } from '../../lib/format'
import { photoSrc } from '../../lib/photo'
import { CARRIERS } from '../../lib/mock'
import type { Pkg } from '../../lib/types'

type StatusFilter = 'todas' | 'aguardando' | 'entregue'
const PERIODS = { tudo: 0, hoje: 1, '7d': 7, '30d': 30 } as const

/** RF-006 / RF-007 / US-010: consulta, filtros e histórico imutável */
export default function Encomendas() {
  const packages = useStore((s) => s.packages)
  const residents = useStore((s) => s.residents)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<StatusFilter>('todas')
  const [carrier, setCarrier] = useState('')
  const [period, setPeriod] = useState<keyof typeof PERIODS>('tudo')
  const [detail, setDetail] = useState<Pkg | null>(null)

  const list = useMemo(() => {
    const term = q.trim().toLowerCase()
    const since = PERIODS[period] ? Date.now() - PERIODS[period] * 86400_000 : 0
    return packages
      .filter((p) => status === 'todas' || p.status === status)
      .filter((p) => !carrier || p.carrier === carrier)
      .filter((p) => p.receivedAt >= since)
      .filter((p) => {
        if (!term) return true
        const names = residents.filter((r) => r.aptId === p.aptId).map((r) => r.name.toLowerCase())
        return p.code.toLowerCase().includes(term) || p.id.toLowerCase() === term || p.aptId.includes(term)
          || names.some((n) => n.includes(term)) || (p.deliveredTo ?? '').toLowerCase().includes(term)
      })
      .sort((a, b) => b.receivedAt - a.receivedAt)
  }, [packages, residents, q, status, carrier, period])

  return (
    <>
      <PageHeader title="Buscar e histórico"
        actions={<Badge tone="neutral" className="h-7 px-3"><Lock size={12} /> Registros imutáveis</Badge>} />

      <Card className="p-4 sm:p-5">
        <div className="relative">
          <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-faint" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} className="h-12 pl-11 text-[16px]"
            placeholder="Código do pacote, apartamento (ex.: 302) ou nome do morador" autoFocus />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Segmented value={status} onChange={setStatus} options={[
            { value: 'todas', label: 'Todas' }, { value: 'aguardando', label: 'Aguardando' }, { value: 'entregue', label: 'Entregues' },
          ]} />
          <Select value={carrier} onChange={(e) => setCarrier(e.target.value)} className="h-9 w-auto min-w-40 text-[13.5px]">
            <option value="">Todas as origens</option>
            {[...CARRIERS, 'Não informada'].map((c) => <option key={c}>{c}</option>)}
          </Select>
          <Select value={period} onChange={(e) => setPeriod(e.target.value as keyof typeof PERIODS)} className="h-9 w-auto min-w-36 text-[13.5px]">
            <option value="tudo">Todo o período</option>
            <option value="hoje">Últimas 24 h</option>
            <option value="7d">Últimos 7 dias</option>
            <option value="30d">Último mês</option>
          </Select>
          <span className="ml-auto text-[13px] text-muted">{list.length} resultado(s)</span>
        </div>
      </Card>

      <Card className="mt-4 overflow-hidden">
        {list.length === 0 ? <Empty icon={<PackageSearch />} title="Nada encontrado" text="Tente outro código, apartamento ou período." /> : (
          <>
            <table className="hidden w-full text-left text-[13.5px] md:table">
              <thead className="border-b border-line bg-paper/60 text-[12.5px] font-semibold text-muted">
                <tr>
                  <th className="px-5 py-3">Encomenda</th>
                  <th className="px-3 py-3">Apto</th>
                  <th className="px-3 py-3">Local</th>
                  <th className="px-3 py-3">Entrada</th>
                  <th className="px-3 py-3">Status</th>
                  <th className="px-5 py-3">Retirada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((p) => (
                  <tr key={p.id} onClick={() => setDetail(p)} className="cursor-pointer hover:bg-paper/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <img src={photoSrc(p.photoIn)} alt="" className="size-10 rounded-lg object-cover ring-1 ring-line" />
                        <div className="min-w-0">
                          <p className="font-semibold"><span className="tnum">{p.id}</span> · {p.carrier}</p>
                          <p className="tnum truncate font-plate text-[12px] text-muted">{p.code}</p>
                        </div>
                      </div>
                    </td>
                    <td className="tnum px-3 py-3 font-semibold">{p.aptId}</td>
                    <td className="px-3 py-3">{p.status === 'aguardando' ? <b>{locationLabel(p)}</b> : <span className="text-muted">{locationLabel(p)}</span>}</td>
                    <td className="tnum px-3 py-3 text-muted">{fmtDateTime(p.receivedAt)}</td>
                    <td className="px-3 py-3"><StatusBadge p={p} />{!p.synced && <Badge tone="warn" className="ml-1">offline</Badge>}</td>
                    <td className="px-5 py-3 text-muted">{p.deliveredAt ? <><span className="tnum">{fmtDateTime(p.deliveredAt)}</span><br /><span className="text-ink-soft">{p.deliveredTo}</span></> : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul className="divide-y divide-line md:hidden">
              {list.map((p) => (
                <li key={p.id}>
                  <button onClick={() => setDetail(p)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                    <img src={photoSrc(p.photoIn)} alt="" className="size-12 rounded-lg object-cover ring-1 ring-line" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-semibold"><span className="tnum">{p.id}</span> · Apto {p.aptId}</p>
                      <p className="text-[12.5px] text-muted">{p.carrier} · {fmtDateTime(p.receivedAt)}</p>
                      <div className="mt-1"><StatusBadge p={p} /></div>
                    </div>
                    <span className="text-[13px] font-bold">{p.status === 'aguardando' ? locationLabel(p) : ''}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
      <PackageDetail p={detail} onClose={() => setDetail(null)} showDeliver />
    </>
  )
}
