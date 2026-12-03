import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import { Copy, KeyRound, Lock, MessageCircle, Share2, Timer } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Chip, Empty, Field, Input, Notice, PageHeader, Select } from '../../components/ui'
import { toast } from '../../components/Toast'
import { useStore, useCurrentResident, tokenStatus, locationLabel } from '../../lib/store'
import { fmtDateTime, fmtRemaining } from '../../lib/format'
import type { Token, TokenStatus } from '../../lib/types'

const VALIDITY = [2, 12, 24, 48]
const statusTone: Record<TokenStatus, 'ok' | 'neutral' | 'warn' | 'danger'> = { ativo: 'ok', usado: 'neutral', expirado: 'warn', revogado: 'danger' }
const reasonLabel = { bloqueio: 'bloqueio emergencial', manual: 'cancelado', substituido: 'substituído', desvinculado: 'morador desvinculado' }

function shareText(t: Token) {
  return `Você foi autorizado(a) a retirar a encomenda ${t.packageId} no Condomínio Vila Serena.\n`
    + `Apresente este token na portaria: ${t.code}\nVálido até ${fmtDateTime(t.expiresAt)}. Uso único.`
}

function TokenShare({ t }: { t: Token }) {
  async function share() {
    if (navigator.share) {
      try { await navigator.share({ title: 'Token de retirada', text: shareText(t) }) } catch { /* cancelado */ }
    } else {
      await navigator.clipboard.writeText(shareText(t))
      toast.ok('Mensagem copiada', 'Cole no WhatsApp ou SMS de quem vai retirar.')
    }
  }
  return (
    <Card className="overflow-hidden border-ink">
      <div className="flex flex-col items-center gap-5 bg-accent p-6 text-white sm:flex-row">
        <div className="rounded-2xl bg-white p-3"><QRCodeSVG value={t.code} size={132} fgColor="#0b2340" /></div>
        <div className="text-center sm:text-left">
          <p className="text-[13px] text-white/60">Token de uso único</p>
          <p className="tnum mt-1 font-plate text-[30px] font-bold tracking-[0.12em]">{t.code}</p>
          <p className="mt-1 text-[13.5px] text-white/70">Para <b className="text-white">{t.recipientName}</b> · encomenda {t.packageId}</p>
          <p className="mt-1 flex items-center justify-center gap-1.5 text-[13px] text-accent-bright sm:justify-start">
            <Timer size={14} /> expira em {fmtRemaining(t.expiresAt)} ({fmtDateTime(t.expiresAt)})
          </p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 p-4">
        <Button variant="primary" icon={<Share2 size={16} />} onClick={share}>Compartilhar</Button>
        <a href={`https://wa.me/?text=${encodeURIComponent(shareText(t))}`} target="_blank" rel="noreferrer">
          <Button icon={<MessageCircle size={16} />}>WhatsApp</Button>
        </a>
        <Button variant="ghost" icon={<Copy size={16} />} onClick={async () => {
          await navigator.clipboard.writeText(t.code); toast.ok('Token copiado')
        }}>Copiar código</Button>
      </div>
    </Card>
  )
}

export default function Tokens() {
  const me = useCurrentResident()!
  const [params] = useSearchParams()
  const packages = useStore((s) => s.packages)
  const tokens = useStore((s) => s.tokens)
  const generateToken = useStore((s) => s.generateToken)
  const revokeToken = useStore((s) => s.revokeToken)

  const pending = packages.filter((p) => p.aptId === me.aptId && p.status === 'aguardando')
  const [pkgId, setPkgId] = useState(params.get('pacote') ?? pending[0]?.id ?? '')
  const [name, setName] = useState('')
  const [hours, setHours] = useState(24)
  const [error, setError] = useState<string | null>(null)
  const [created, setCreated] = useState<string | null>(null)

  const mine = tokens.filter((t) => t.aptId === me.aptId).sort((a, b) => b.createdAt - a.createdAt)
  const createdToken = tokens.find((t) => t.code === created && tokenStatus(t) === 'ativo')
  const isTitular = me.role === 'titular'

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const r = generateToken(me.id, pkgId, name, hours)
    if (!r.ok) { setError(r.error); toast.error('Token não gerado', r.error); return }
    setError(null); setName(''); setCreated(r.data.code)
    toast.ok('Token gerado', 'Compartilhe com quem vai retirar.')
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Autorizar retirada" />

      {!isTitular ? (
        <Notice tone="neutral" icon={<Lock size={17} />} title="Disponível só para o morador titular">
          Para retirar suas encomendas, use o seu próprio QR Code em <b>Minhas encomendas</b>. Para autorizar outra pessoa, peça ao titular do Apto {me.aptId}.
        </Notice>
      ) : me.blocked ? (
        <Notice tone="danger" icon={<Lock size={17} />} title="Conta bloqueada">Libere um novo aparelho em Segurança para gerar tokens.</Notice>
      ) : (
        <div className="space-y-5">
          {createdToken && <TokenShare t={createdToken} />}
          <Card>
            <CardHeader title="Novo token" />
            {pending.length === 0 ? (
              <Empty icon={<KeyRound />} title="Nenhuma encomenda na portaria" text="Tokens só podem ser gerados para encomendas aguardando retirada." />
            ) : (
              <form onSubmit={submit} className="space-y-4 px-5 pb-6 pt-4 sm:px-6">
                <Field label="Encomenda">
                  <Select value={pkgId} onChange={(e) => setPkgId(e.target.value)}>
                    {pending.map((p) => <option key={p.id} value={p.id}>{p.id} · {p.carrier} · {locationLabel(p)}</option>)}
                  </Select>
                </Field>
                <Field label="Quem vai retirar" error={error}>
                  <Input value={name} onChange={(e) => { setName(e.target.value); setError(null) }} placeholder="Ex.: Rafael (vizinho do 201)" />
                </Field>
                <div>
                  <p className="mb-1.5 text-[13px] font-semibold text-ink-soft">Validade</p>
                  <div className="flex flex-wrap gap-2">
                    {VALIDITY.map((h) => <Chip key={h} active={hours === h} onClick={() => setHours(h)}>{h} horas</Chip>)}
                  </div>
                </div>
                <Button type="submit" variant="accent" size="lg" className="w-full sm:w-auto" icon={<KeyRound size={17} />}>Gerar token</Button>
              </form>
            )}
          </Card>
        </div>
      )}

      <h2 className="mb-3 mt-8 text-[17px] font-semibold tracking-tight">Tokens do apartamento</h2>
      {mine.length === 0 ? <Card><Empty icon={<KeyRound />} title="Nenhum token gerado" /></Card> : (
        <Card>
          <ul className="divide-y divide-line">
            {mine.map((t) => {
              const st = tokenStatus(t)
              return (
                <li key={t.code} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <div className="min-w-0 flex-1">
                    <p className="tnum font-plate text-[14px] font-bold tracking-wider">{t.code}</p>
                    <p className="text-[12.5px] text-muted">
                      {t.packageId} · para {t.recipientName} · {st === 'ativo' ? `expira em ${fmtRemaining(t.expiresAt)}`
                        : st === 'usado' ? `usado em ${fmtDateTime(t.usedAt!)}`
                        : st === 'revogado' ? reasonLabel[t.revokedReason ?? 'manual'] : `expirou em ${fmtDateTime(t.expiresAt)}`}
                    </p>
                  </div>
                  <Badge tone={statusTone[st]} dot>{st}</Badge>
                  {st === 'ativo' && isTitular && (
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setCreated(t.code)}>Ver</Button>
                      <Button size="sm" variant="danger-soft" onClick={() => {
                        const r = revokeToken(me.id, t.code)
                        if (r.ok) toast.ok('Token cancelado'); else toast.error('Erro', r.error)
                      }}>Cancelar</Button>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </Card>
      )}
    </div>
  )
}
