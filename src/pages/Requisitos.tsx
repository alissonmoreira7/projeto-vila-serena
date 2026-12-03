import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { LogoFull } from '../components/Logo'
import { Badge, Card, CardHeader } from '../components/ui'
import { RF, RNF, US, type Req } from '../lib/requirements'
import { useStore } from '../lib/store'

function ReqTable({ items }: { items: Req[] }) {
  return (
    <ul className="divide-y divide-line">
      {items.map((r) => (
        <li key={r.id} className="grid gap-1 px-5 py-3 sm:grid-cols-[88px_1fr_220px] sm:items-center sm:gap-4 sm:px-6">
          <span className="tnum font-plate text-[12.5px] font-bold text-accent">{r.id}</span>
          <span className="text-[13.5px]">{r.text}</span>
          <span className="text-[12.5px] text-muted sm:text-right">{r.where}</span>
        </li>
      ))}
    </ul>
  )
}

export default function Requisitos() {
  const navigate = useNavigate()
  const session = useStore((s) => s.session)
  const back = session?.kind === 'portaria' ? '/portaria' : session?.kind === 'morador' ? '/morador' : '/login'

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-5">
          <LogoFull className="h-12" />
          <button onClick={() => navigate(back)} className="flex items-center gap-1.5 text-[13.5px] font-semibold text-muted hover:text-ink">
            <ArrowLeft size={16} /> Voltar
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl space-y-6 px-5 py-8">
        <div>
          <h1 className="text-[28px] font-bold tracking-[-0.02em]">Requisitos e rastreabilidade</h1>
          <p className="mt-1 max-w-2xl text-[14.5px] text-muted">
            Onde cada requisito do documento da CyberSolutions aparece no protótipo, e como testar os critérios de aceitação das User Stories.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Badge tone="accent">{RF.length} requisitos funcionais</Badge>
            <Badge tone="accent">{RNF.length} não funcionais</Badge>
            <Badge tone="accent">{US.length} user stories</Badge>
          </div>
        </div>

        <Card>
          <CardHeader title="Roteiro de testes de aceitação" description="Entre com o perfil indicado e siga o teste. Os dados podem ser restaurados na tela de login." />
          <ul className="mt-3 grid gap-px bg-line sm:grid-cols-2">
            {US.map((u) => (
              <li key={u.id} className="bg-surface px-5 py-4 sm:px-6">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-[14px] font-semibold"><span className="tnum mr-1.5 font-plate text-[12.5px] text-accent">{u.id}</span>{u.title}</p>
                  {session && <Link to={u.path} className="text-faint hover:text-ink" aria-label={`Abrir ${u.id}`}><ArrowUpRight size={16} /></Link>}
                </div>
                <p className="mt-1 text-[13px] text-muted">{u.test}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card><CardHeader title="Requisitos funcionais" /><div className="mt-3"><ReqTable items={RF} /></div></Card>
        <Card><CardHeader title="Requisitos não funcionais" /><div className="mt-3"><ReqTable items={RNF} /></div></Card>

        <Card className="p-5 sm:p-6">
          <p className="text-[14px] font-semibold">Credenciais para a demonstração</p>
          <ul className="mt-2 space-y-1 text-[13.5px] text-muted">
            <li>Portaria: <b className="text-ink-soft">jorge.almeida</b> com qualquer senha de 4+ caracteres.</li>
            <li>Moradores: Camila (302, titular), Lucas (302, dependente), Marta (104, titular), entre outros.</li>
            <li>QR Codes: VS302-CAM1, VS302-LUC1, VS104-MAR1 · Tokens: TK-7QH4MZ (ativo), TK-9F2KQP (já usado).</li>
          </ul>
        </Card>
      </main>
    </div>
  )
}
