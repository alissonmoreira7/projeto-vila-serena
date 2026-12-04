/**
 * Teste de desempenho e estresse (RNF-012) das regras de negócio.
 * Simula um volume bem acima do real de um condomínio de 16 apartamentos.
 */
import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from '../../src/lib/store'

const S = () => useStore.getState()
const FOTO = 'data:image/png;base64,iVBORw0KGgo='
const APTOS = ['101', '102', '103', '104', '201', '202', '203', '204', '301', '302', '303', '304']

beforeEach(() => {
  S().resetDemo()
  S().setNetOnline(true)
  S().login({ kind: 'portaria', operator: 'Seu Jorge', name: 'Portaria' })
})

describe('Desempenho e estresse (RNF-012)', () => {
  it('CT-P-04 estresse: 500 cadastros seguidos em menos de 3 s, sem perda de registro', () => {
    const t0 = performance.now()
    for (let i = 0; i < 500; i++) {
      const aptId = APTOS[i % APTOS.length]
      const r = S().registerPackage({ code: `STRESS${i}`, carrier: 'Shopee', aptId, slotId: null, photoIn: FOTO })
      if (!r.ok) throw new Error(r.error)
    }
    const ms = performance.now() - t0
    console.log(`CT-P-04: 500 cadastros em ${ms.toFixed(0)} ms (${(ms / 500).toFixed(2)} ms cada)`)
    expect(S().packages.filter((p) => p.code.startsWith('STRESS'))).toHaveLength(500)
    expect(ms).toBeLessThan(3000)
  })

  it('CT-P-05 carga: 2.000 validações de QR/token em menos de 1 s', () => {
    const codigos = ['VS302-LUC1', 'TK-7QH4MZ', 'VS104-MAR1', 'CODIGO-INVALIDO']
    const t0 = performance.now()
    for (let i = 0; i < 2000; i++) S().validateCredential(codigos[i % codigos.length])
    const ms = performance.now() - t0
    console.log(`CT-P-05: 2000 validações em ${ms.toFixed(0)} ms`)
    expect(ms).toBeLessThan(1000)
  })
})
