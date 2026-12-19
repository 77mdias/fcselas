// Português é o texto do HTML; o inglês fica em data-en (conteúdo) e data-en-<atributo>.
// Trocar de idioma recarrega a página: os textos mudam de tamanho e as seções presas
// precisam ser medidas de novo.
const saved = (() => {
  try {
    return localStorage.getItem('lang')
  } catch {
    return null
  }
})()
export const lang = saved === 'pt' || saved === 'en' ? saved : navigator.language?.toLowerCase().startsWith('pt') ? 'pt' : 'en'

export function applyLang() {
  document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en'
  for (const b of document.querySelectorAll('.lang button')) {
    b.setAttribute('aria-pressed', b.dataset.lang === lang)
    b.addEventListener('click', () => {
      if (b.dataset.lang === lang) return
      try {
        localStorage.setItem('lang', b.dataset.lang)
      } catch {
        return // sem armazenamento não há como lembrar a escolha depois de recarregar
      }
      location.reload()
    })
  }
  if (lang === 'pt') return
  for (const el of document.querySelectorAll('[data-en]')) el.innerHTML = el.dataset.en
  for (const attr of ['alt', 'aria-label', 'placeholder', 'content'])
    for (const el of document.querySelectorAll(`[data-en-${attr}]`)) el.setAttribute(attr, el.getAttribute(`data-en-${attr}`))
}
