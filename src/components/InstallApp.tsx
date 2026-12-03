import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { toast } from './Toast'

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    deferred = e as BeforeInstallPromptEvent
    listeners.forEach((l) => l())
  })
}

const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true)

/** Botão "Instalar app" do PWA dos moradores. */
export function InstallApp({ compact }: { compact?: boolean }) {
  const [, force] = useState(0)
  useEffect(() => {
    const l = () => force((x) => x + 1)
    listeners.add(l)
    return () => void listeners.delete(l)
  }, [])

  if (isStandalone()) return null

  async function install() {
    if (deferred) {
      await deferred.prompt()
      const { outcome } = await deferred.userChoice
      if (outcome === 'accepted') toast.ok('App instalado', 'O Vila Serena agora fica na sua tela inicial.')
      deferred = null
      force((x) => x + 1)
    } else {
      toast.info('Instale pelo navegador',
        /iphone|ipad/i.test(navigator.userAgent)
          ? 'No Safari, toque em Compartilhar e depois em "Adicionar à Tela de Início".'
          : 'Abra o menu do navegador e escolha "Instalar app" ou "Adicionar à tela inicial".')
    }
  }

  return (
    <button onClick={install}
      className="focus-ring flex w-full items-center gap-3 rounded-2xl bg-white px-3 py-2.5 text-left text-ink transition-colors hover:bg-white/90">
      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-sidebar text-white"><Download size={15} /></span>
      <span className="min-w-0">
        <span className="block text-[13px] font-semibold">Instalar o app</span>
        {!compact && <span className="block text-[11.5px] text-muted">Acesse direto da tela inicial</span>}
      </span>
    </button>
  )
}
