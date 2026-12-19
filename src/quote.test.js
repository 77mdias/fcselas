import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMessage, waUrl } from './quote.js'

const base = { modalidade: 'Team Roping (Laço em dupla)', entalhe: '7/8', assento: 'Hard seat', tamanho: '15,5', couro: 'Café' }

test('monta o pedido e omite campos vazios', () => {
  assert.equal(
    buildMessage({ ...base, nome: '  ', obs: '' }),
    'Pedido de orçamento FC Selas\nModalidade: Team Roping (Laço em dupla)\nEntalhe: 7/8\nAssento: Hard seat, 15,5"\nCouro: Café',
  )
  assert.match(buildMessage({ ...base, nome: ' Ana ', obs: 'iniciais AP' }), /Nome: Ana\nObservações: iniciais AP$/)
})

test('em inglês traduz rótulos, valores e o separador decimal', () => {
  assert.equal(
    buildMessage({ modalidade: 'Três Tambores', entalhe: 'Roughout (sem entalhe)', assento: 'Acolchoado', tamanho: '14,5', couro: 'Preto' }, 'en'),
    'FC Saddles quote request\nEvent: Barrel Racing\nTooling: Roughout (no tooling)\nSeat: Padded, 14.5"\nLeather: Black',
  )
})

test('o link do WhatsApp codifica o texto inteiro', () => {
  const url = waUrl(buildMessage({ ...base, obs: 'a&b=c #1' }))
  assert.ok(url.startsWith('https://wa.me/5512991390858?text='))
  assert.equal(new URL(url).searchParams.get('text'), buildMessage({ ...base, obs: 'a&b=c #1' }))
})
