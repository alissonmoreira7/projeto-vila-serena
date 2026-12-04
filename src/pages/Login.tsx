import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Building2, MailCheck, Smartphone } from 'lucide-react'
import { LogoFull } from '../components/Logo'
import { Modal } from '../components/Modal'
import { Button, Field, Input, Segmented, Select } from '../components/ui'
import { useStore } from '../lib/store'
import { PORTARIA_USERS } from '../lib/mock'

type Profile = 'portaria' | 'morador'

function RecoverPassword({ open, onClose, initial }: { open: boolean; onClose: () => void; initial: string }) {
  const [value, setValue] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const close = () => { setSent(false); setError(null); onClose() }
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return setError('Informe seu e-mail ou usuário.')
    setSent(true)
  }

  return (
    <Modal open={open} onClose={close} title="Recuperar senha" size="sm"
      footer={sent
        ? <Button variant="primary" onClick={close}>Voltar ao login</Button>
        : <>
            <Button variant="ghost" onClick={close}>Cancelar</Button>
            <Button variant="primary" type="submit" form="recover">Enviar link</Button>
          </>}>
      {sent ? (
        <div className="flex flex-col items-center py-2 text-center">
          <span className="grid size-12 place-items-center rounded-2xl bg-ok-soft text-ok"><MailCheck size={22} /></span>
          <p className="mt-3 font-semibold">Verifique seu e-mail</p>
          <p className="mt-1 max-w-xs text-[13.5px] text-muted">
            Se <b className="font-semibold text-ink-soft">{value.trim()}</b> estiver cadastrado, você vai receber um link para criar uma nova senha. O link vale por 30 minutos.
          </p>
        </div>
      ) : (
        <form id="recover" onSubmit={submit} noValidate>
          <Field label="E-mail ou usuário" error={error}>
            <Input autoFocus value={value} onChange={(e) => { setValue(e.target.value); setError(null) }} autoComplete="username" />
          </Field>
        </form>
      )}
    </Modal>
  )
}

export default function Login() {
  const navigate = useNavigate()
  const login = useStore((s) => s.login)
  const allResidents = useStore((s) => s.residents)
  const residents = allResidents.filter((r) => r.active)
  const [profile, setProfile] = useState<Profile>('portaria')
  const [user, setUser] = useState(PORTARIA_USERS[0].user)
  const [residentId, setResidentId] = useState('r-camila')
  const [password, setPassword] = useState('')
  const [recover, setRecover] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (password.length < 4) return setError('A senha precisa ter pelo menos 4 caracteres.')
    if (profile === 'portaria') {
      const u = PORTARIA_USERS.find((x) => x.user === user.trim().toLowerCase())
      if (!u) return setError('Usuário da portaria não encontrado. Use jorge.almeida.')
      login({ kind: 'portaria', operator: u.user, name: u.name })
      navigate('/portaria')
    } else {
      login({ kind: 'morador', residentId })
      navigate('/morador')
    }
  }

  const apts = [...new Set(residents.map((r) => r.aptId))].sort()

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden flex-col items-center justify-center overflow-hidden bg-sidebar p-12 text-center text-white lg:flex">
        <LogoFull light className="h-[190px] w-fit" />
        <div className="mt-14 max-w-md">
          <h1 className="display text-[40px] font-semibold leading-[1.04]">
            Cada encomenda no lugar certo, do portão até a sua mão.
          </h1>
          <p className="mt-4 text-[15.5px] leading-relaxed text-white/90">
            Registro com foto, lacunas numeradas, aviso só quando o pacote já está guardado e retirada com QR Code ou token de uso único.
          </p>
        </div>
      </aside>

      <main className="flex items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex justify-center lg:hidden"><LogoFull className="h-28" /></div>
          <h2 className="display text-[32px] font-semibold">Entrar</h2>
          <p className="mt-1 text-[14.5px] text-muted">Escolha como você usa o sistema.</p>

          <Segmented className="mt-6 w-full [&>button]:flex-1" value={profile}
            onChange={(v) => { setProfile(v); setError(null) }}
            options={[
              { value: 'portaria', label: <span className="flex items-center justify-center gap-2 py-0.5"><Building2 size={15} /> Portaria</span> },
              { value: 'morador', label: <span className="flex items-center justify-center gap-2 py-0.5"><Smartphone size={15} /> Morador</span> },
            ]} />

          <form onSubmit={submit} className="mt-6 space-y-4">
            {profile === 'portaria' ? (
              <Field label="Usuário">
                <Input value={user} onChange={(e) => setUser(e.target.value)} autoComplete="username" placeholder="jorge.almeida" />
              </Field>
            ) : (
              <Field label="Morador">
                <Select value={residentId} onChange={(e) => setResidentId(e.target.value)}>
                  {apts.map((a) => (
                    <optgroup key={a} label={`Apto ${a}`}>
                      {residents.filter((r) => r.aptId === a).map((r) => (
                        <option key={r.id} value={r.id}>{r.name} · {r.role === 'titular' ? 'Titular' : 'Dependente'}</option>
                      ))}
                    </optgroup>
                  ))}
                </Select>
              </Field>
            )}
            <Field label="Senha" error={error} hint="Demonstração: qualquer senha com 4 ou mais caracteres."
              aside={<button type="button" onClick={(e) => { e.preventDefault(); setRecover(true) }}
                className="focus-ring rounded text-[13px] font-medium text-muted hover:text-ink hover:underline">Esqueceu a senha?</button>}>
              <Input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError(null) }}
                autoComplete="current-password" placeholder="••••" />
            </Field>
            <Button type="submit" variant="primary" size="lg" className="w-full">Entrar</Button>
          </form>

          {profile === 'morador' && (
            <p className="mt-5 rounded-xl bg-paper px-4 py-3 text-[13px] text-muted ring-1 ring-line">
              No celular, depois de entrar, use <b className="text-ink-soft">Instalar o app</b> no menu para ter o Vila Serena na tela inicial.
            </p>
          )}

          <RecoverPassword key={String(recover)} open={recover} onClose={() => setRecover(false)}
            initial={profile === 'portaria' ? user : residents.find((x) => x.id === residentId)?.email ?? ''} />

          <div className="mt-8 flex items-center justify-between text-[13px]">
            <Link to="/requisitos" className="font-semibold text-accent hover:underline">Requisitos e rastreabilidade</Link>
            <button type="button" className="text-muted hover:text-ink"
              onClick={() => { useStore.getState().resetDemo(); setError(null) }}>
              Restaurar dados de demonstração
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}
