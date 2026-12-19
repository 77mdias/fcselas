export const WHATSAPP = '5512991390858'

const LABELS = {
  pt: { title: 'Pedido de orçamento FC Selas', modalidade: 'Modalidade', entalhe: 'Entalhe', assento: 'Assento', couro: 'Couro', nome: 'Nome', obs: 'Observações' },
  en: { title: 'FC Saddles quote request', modalidade: 'Event', entalhe: 'Tooling', assento: 'Seat', couro: 'Leather', nome: 'Name', obs: 'Notes' },
}
// os valores do formulário são em português; em inglês a ficha troca os que mudam
const EN = {
  'Team Roping (Laço em dupla)': 'Team Roping',
  'Calf Roping (Laço individual)': 'Calf Roping',
  'Três Tambores': 'Barrel Racing',
  'Roughout (sem entalhe)': 'Roughout (no tooling)',
  Acolchoado: 'Padded',
  Café: 'Dark brown',
  Preto: 'Black',
}

export function buildMessage({ modalidade, entalhe, assento, tamanho, couro, nome = '', obs = '' }, lang = 'pt') {
  const en = lang === 'en'
  const t = LABELS[en ? 'en' : 'pt']
  const v = (x) => (en ? (EN[x] ?? x) : x)
  return [
    t.title,
    `${t.modalidade}: ${v(modalidade)}`,
    `${t.entalhe}: ${v(entalhe)}`,
    `${t.assento}: ${v(assento)}, ${en ? tamanho.replace(',', '.') : tamanho}"`,
    `${t.couro}: ${v(couro)}`,
    nome.trim() && `${t.nome}: ${nome.trim()}`,
    obs.trim() && `${t.obs}: ${obs.trim()}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export const waUrl = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`
