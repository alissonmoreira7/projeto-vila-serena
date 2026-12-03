import { useRef, useState } from 'react'
import { Camera, ImagePlus, RotateCcw } from 'lucide-react'
import { compressImage, photoSrc, sampleKey } from '../lib/photo'
import { cx } from '../lib/format'
import { Button } from './ui'

/**
 * Captura a foto da embalagem. Em celular/tablet o input abre direto a câmera traseira
 * (capture="environment"). No computador abre o seletor de arquivo.
 */
export function PhotoCapture({ value, onChange, seed, stage, error, label }: {
  value: string; onChange: (v: string) => void; seed: string; stage: 'in' | 'out'; error?: string | null; label: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try {
      onChange(await compressImage(f))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <p className="mb-1.5 flex items-center justify-between text-[13px] font-semibold text-ink-soft">
        {label}
        <span className="text-[12px] font-medium text-danger">obrigatória</span>
      </p>
      <div className={cx('flex items-center gap-4 rounded-2xl border border-dashed p-3', error ? 'border-danger bg-danger-soft/50' : 'border-line-strong bg-paper/60')}>
        <button type="button" onClick={() => ref.current?.click()}
          className="focus-ring relative grid aspect-[4/3] w-32 shrink-0 place-items-center overflow-hidden rounded-xl bg-surface text-faint ring-1 ring-line sm:w-40">
          {value ? <img src={photoSrc(value)} alt="Foto da embalagem" className="size-full object-cover" />
            : <span className="flex flex-col items-center gap-1 text-[12px]"><Camera size={22} />{busy ? 'Processando…' : 'Sem foto'}</span>}
        </button>
        <div className="flex min-w-0 flex-col gap-2">
          <Button type="button" variant={value ? 'secondary' : 'primary'} size="lg" onClick={() => ref.current?.click()}
            icon={value ? <RotateCcw size={17} /> : <Camera size={18} />}>
            {value ? 'Refazer foto' : 'Fotografar volume'}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange(sampleKey(seed, stage))} icon={<ImagePlus size={15} />}
            className="justify-start px-2">
            Usar foto de demonstração
          </Button>
        </div>
        <input ref={ref} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      </div>
      {error && <p className="mt-1.5 text-[12.5px] font-medium text-danger">{error}</p>}
    </div>
  )
}
