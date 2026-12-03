import { useEffect, useRef, useState } from 'react'
import { CameraOff, Loader2 } from 'lucide-react'
import { Modal } from './Modal'
import { Button } from './ui'

/** Leitor de QR Code / código de barras pela câmera do aparelho (RNF-014). */
export function QrScanner({ open, onClose, onResult, title = 'Ler código' }: {
  open: boolean; onClose: () => void; onResult: (text: string) => void; title?: string
}) {
  const [status, setStatus] = useState<'loading' | 'scanning' | 'error'>('loading')
  const [message, setMessage] = useState('')
  const done = useRef(false)
  const cb = useRef({ onClose, onResult })
  cb.current = { onClose, onResult }

  useEffect(() => {
    if (!open) return
    done.current = false
    setStatus('loading')
    let scanner: import('html5-qrcode').Html5Qrcode | null = null
    let cancelled = false

    ;(async () => {
      try {
        const { Html5Qrcode } = await import('html5-qrcode')
        if (cancelled) return
        scanner = new Html5Qrcode('qr-reader', { verbose: false })
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 240, height: 240 } },
          (text) => {
            if (done.current) return
            done.current = true
            cb.current.onResult(text)
            cb.current.onClose()
          },
          () => {},
        )
        if (cancelled) await scanner.stop().catch(() => {})
        else setStatus('scanning')
      } catch (e) {
        if (cancelled) return
        setStatus('error')
        setMessage(e instanceof Error ? e.message : String(e))
      }
    })()

    return () => {
      cancelled = true
      if (scanner?.isScanning) scanner.stop().then(() => scanner?.clear()).catch(() => {})
    }
  }, [open])

  return (
    <Modal open={open} onClose={onClose} title={title} size="sm" footer={<Button onClick={onClose}>Fechar</Button>}>
      <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl bg-ink">
        <div id="qr-reader" className="size-full" />
        {status === 'loading' && (
          <div className="absolute inset-0 grid place-items-center text-white/70"><Loader2 className="animate-spin" /></div>
        )}
        {status === 'error' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-white">
            <CameraOff />
            <p className="font-semibold">Câmera indisponível</p>
            <p className="text-[13px] text-white/60">
              Permita o acesso à câmera ou digite o código manualmente. {message && <span className="block pt-1 text-white/40">({message})</span>}
            </p>
          </div>
        )}
      </div>
      <p className="mt-3 text-center text-[13px] text-muted">Aponte para o QR Code ou para a etiqueta do pacote.</p>
    </Modal>
  )
}
