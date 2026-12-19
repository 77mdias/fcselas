import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { createFilm } from './film.js'
import { buildMessage, waUrl } from './quote.js'
import { lang, applyLang } from './i18n.js'

applyLang() // antes de tudo: os títulos são partidos em palavras e as seções medidas depois
gsap.registerPlugin(ScrollTrigger)
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
const mobile = matchMedia('(max-width: 860px)').matches

/* Filme do hero. Renderizou de novo? Suba FILM_VERSION (os quadros ficam em cache). */
const FILM_VERSION = 2
const film = createFilm(
  $('.film__canvas'),
  mobile
    ? { dir: '/film/mobile', count: 120, w: 720, h: 1280, version: FILM_VERSION }
    : { dir: '/film/desktop', count: 180, w: 1600, h: 900, version: FILM_VERSION },
)
film.draw(0)

/* Simulador de orçamento */
const form = $('.quote__form')
const sync = () => {
  const text = buildMessage(Object.fromEntries(new FormData(form)), lang)
  $('.ticket__text').textContent = text
  $('.btn--wa').href = waUrl(text)
}
form.addEventListener('input', sync)
form.addEventListener('submit', (e) => e.preventDefault())
sync()

/* Visualizador 3D: só baixa o Three.js quando a seção chega perto */
const viewer = $('.viewer')
new IntersectionObserver(
  ([e], io) => {
    if (!e.isIntersecting) return
    io.disconnect()
    import('./viewer.js').then((m) => m.mount(viewer))
  },
  { rootMargin: '100% 0px' },
).observe(viewer)
viewer.addEventListener('change', (e) => {
  if (e.target.name !== 'couro3d') return
  form.elements.couro.value = e.target.value // a cor escolhida no 3D já vai para a ficha
  sync()
})

if (!reduce) motion()

function motion() {
  document.documentElement.classList.add('motion')

  const lenis = new Lenis({ anchors: true })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)

  /* 1. Hero: a rolagem passa o filme e troca os textos nas estações da câmera.
     Quadros das estações em blender/film.py (STATIONS), de 270. */
  const at = [1, 55, 100, 145, 190, 235].map((f) => (f - 1) / 269)
  const steps = $$('.step')
  const rail = $$('.film__rail li')
  const state = { p: 0 }
  const D = 0.035
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: {
      trigger: '.film',
      start: 'top top',
      end: 'bottom bottom',
      scrub: true,
      onUpdate: ({ progress }) => {
        const i = at.reduce((best, a, j) => (Math.abs(a - progress) < Math.abs(at[best] - progress) ? j : best), 0)
        rail.forEach((li, j) => li.classList.toggle('on', j === i))
      },
    },
  })
  tl.to(state, { p: 1, duration: 1, onUpdate: () => film.draw(state.p) }, 0)
  steps.forEach((step, i) => {
    const title = $('.step__title', step)
    title.innerHTML = title.textContent.trim().split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(' ')
    const words = $$('.w', step)
    if (i) {
      const inAt = (at[i - 1] + at[i]) / 2
      tl.fromTo(step, { opacity: 0, pointerEvents: 'none' }, { opacity: 1, pointerEvents: 'auto', duration: D }, inAt)
      tl.fromTo(words, { yPercent: 115 }, { yPercent: 0, duration: D, stagger: D / words.length, ease: 'power2.out' }, inAt)
      tl.fromTo($$('.step__num, .step__text', step), { x: -40 }, { x: 0, duration: D * 1.5, ease: 'power2.out' }, inAt)
    }
    if (i < steps.length - 1) {
      const outAt = (at[i] + at[i + 1]) / 2 - D
      tl.to(step, { opacity: 0, y: -70, pointerEvents: 'none', duration: D, ease: 'power1.in' }, outAt)
    }
  })

  /* 3. Modalidades: trilho horizontal preso */
  const track = $('.mods__track')
  const slide = gsap.to(track, {
    x: () => -(track.offsetWidth - innerWidth),
    ease: 'none',
    scrollTrigger: { trigger: '.mods', start: 'top top', end: 'bottom bottom', scrub: true, invalidateOnRefresh: true },
  })
  $$('.mod').forEach((mod) => {
    const inner = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: mod, containerAnimation: slide, start: 'left right', end: 'right left', scrub: true },
    })
    inner
      .fromTo(mod, { opacity: 0.2, scale: 0.92, rotate: 1.5 }, { opacity: 1, scale: 1, rotate: 0, duration: 0.3 }, 0)
      .to(mod, { opacity: 0.2, scale: 0.92, rotate: -1.5, duration: 0.3 }, 0.7)
    const n = $('.mod__n', mod)
    if (n) inner.fromTo(n, { xPercent: 50 }, { xPercent: -50, duration: 1 }, 0)
    const img = $('img', mod)
    if (img) inner.fromTo(img, { objectPosition: '50% 20%' }, { objectPosition: '50% 80%', duration: 1 }, 0)
  })

  /* 4. Entalhes: a área entalhada cresce a cada nível */
  const levels = $$('.tool__levels li')
  const visual = $('.tool__visual')
  const frac = $('.tool__frac')
  const real = $('.tool__real')
  let current = -1
  const setLevel = (i) => {
    if (i === current) return
    current = i
    levels.forEach((li, j) => li.classList.toggle('on', j === i))
    const { cover, frac: label, img } = levels[i].dataset
    gsap.to(visual, { '--cover': +cover, duration: 0.8, ease: 'power3.out' })
    frac.textContent = label
    gsap.fromTo(frac, { yPercent: 35, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.5, ease: 'power3.out' })
    real.classList.toggle('off', !img)
    if (img) $('img', real).src = img
  }
  gsap.set(visual, { '--cover': 0 })
  setLevel(0)
  ScrollTrigger.create({
    trigger: '.tool',
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: ({ progress }) => setLevel(Math.min(levels.length - 1, Math.floor(progress * levels.length))),
  })

  /* Entrada e saída dos blocos soltos */
  $$('.reveal').forEach((el) => {
    gsap
      .timeline({ defaults: { ease: 'none' }, scrollTrigger: { trigger: el, start: 'top 95%', end: 'bottom 5%', scrub: true } })
      .fromTo(el, { y: 90, opacity: 0 }, { y: 0, opacity: 1, duration: 0.22 }, 0)
      .to(el, { y: -60, opacity: 0, duration: 0.18 }, 0.82)
  })

  addEventListener('load', () => ScrollTrigger.refresh())
}
