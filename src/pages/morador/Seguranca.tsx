import { useState } from 'react'
import { CheckCircle2, LifeBuoy, ShieldAlert, ShieldCheck, Smartphone } from 'lucide-react'
import { Badge, Button, Card, CardHeader, Field, Input, PageHeader, Textarea } from '../../components/ui'
import { Modal } from '../../components/Modal'
import { toast } from '../../components/Toast'
import { useStore, useCurrentResident } from '../../lib/store'
import { fmtDateTime } from '../../lib/format'

/** RF-021 / US-009 / UC-008: bloqueio emergencial e atualização de aparelho */
export default function Seguranca() {
  const me = useCurrentResident()!
  const emergencyBlock = useStore((s) => s.emergencyBlock)
  const registerNewDevice = useStore((s) => s.registerNewDevice)
  const openSupportTicket = useStore((s) => s.openSupportTicket)

  const [confirm, setConfirm] = useState(false)
  const [device, setDevice] = useState('')
  const [deviceError, setDeviceError] = useState<string | null>(null)
  const [ticket, setTicket] = useState('')

  function block() {
    const r = emergencyBlock(me.id)
    setConfirm(false)
    if (!r.ok) return toast.error('Erro', r.error)
    toast.ok('Bloqueio ativado', 'QR Code e tokens revogados. A portaria foi alertada.')
  }

  function newDevice() {
    const r = registerNewDevice(me.id, device)
    if (!r.ok) return setDeviceError(r.error)
    setDevice('')
    toast.ok('Novo aparelho liberado', `Seu novo QR Code é ${r.data}.`)
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Segurança" />

      <Card className={me.blocked ? 'border-danger/30' : ''}>
        <div className="flex items-center gap-4 p-5 sm:p-6">
          <span className={`grid size-12 place-items-center rounded-2xl ${me.blocked ? 'bg-danger text-white' : 'bg-ok-soft text-ok'}`}>
            {me.blocked ? <ShieldAlert size={22} /> : <ShieldCheck size={22} />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[16px] font-semibold">{me.blocked ? 'Acesso bloqueado' : 'Acesso protegido'}</p>
            <p className="flex items-center gap-1.5 text-[13px] text-muted"><Smartphone size={13} /> {me.device}</p>
            {me.blockedAt && <p className="text-[12.5px] text-danger">Bloqueado em {fmtDateTime(me.blockedAt)}</p>}
          </div>
          <Badge tone={me.blocked ? 'danger' : 'ok'} dot>{me.blocked ? 'Bloqueado' : 'Ativo'}</Badge>
        </div>
        {!me.blocked ? (
          <div className="border-t border-line p-5 sm:p-6">
            <ul className="mb-5 space-y-1.5 text-[13.5px] text-ink-soft">
              {['Seu QR Code atual deixa de funcionar na hora.',
                me.role === 'titular' ? 'Todos os tokens ativos do apartamento são cancelados.' : 'Os tokens gerados por você são cancelados.',
                'A portaria recebe um alerta e recusa qualquer tentativa com o código antigo.'].map((t) => (
                <li key={t} className="flex gap-2"><CheckCircle2 size={16} className="mt-0.5 shrink-0 text-accent" />{t}</li>
              ))}
            </ul>
            <Button variant="danger" size="lg" className="w-full sm:w-auto" icon={<ShieldAlert size={18} />} onClick={() => setConfirm(true)}>
              Perdi meu celular / fui roubado
            </Button>
          </div>
        ) : (
          <div className="border-t border-line p-5 sm:p-6">
            <p className="mb-3 text-[14px] font-semibold">Liberar novo aparelho</p>
            <Field label="Nome do novo aparelho" error={deviceError}>
              <div className="flex gap-2">
                <Input value={device} onChange={(e) => { setDevice(e.target.value); setDeviceError(null) }} placeholder="Ex.: iPhone 15 novo" />
                <Button variant="primary" className="h-11" onClick={newDevice}>Liberar</Button>
              </div>
            </Field>
          </div>
        )}
      </Card>

      <Card className="mt-5">
        <CardHeader title={<span className="flex items-center gap-2"><LifeBuoy size={16} /> Falar com a administração</span>} />
        <div className="space-y-3 px-5 pb-6 pt-4 sm:px-6">
          <Textarea value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="Descreva o que aconteceu…" />
          <Button onClick={() => {
            const r = openSupportTicket(me.id, ticket)
            if (!r.ok) return toast.error('Chamado não enviado', r.error)
            setTicket(''); toast.ok('Chamado enviado', 'A portaria e a administração foram notificadas.')
          }}>Enviar chamado</Button>
        </div>
      </Card>

      <Modal open={confirm} onClose={() => setConfirm(false)} title="Bloquear acesso agora?" size="sm"
        footer={<><Button onClick={() => setConfirm(false)}>Cancelar</Button><Button variant="danger" onClick={block}>Bloquear</Button></>}>
        <p className="text-[14px] text-ink-soft">O aparelho <b>{me.device}</b> será bloqueado imediatamente. Para voltar a retirar com QR Code, você vai liberar um novo aparelho.</p>
      </Modal>
    </div>
  )
}
