// Filme por rolagem: sequência de quadros WebP com alfa desenhada num canvas.
// Baixa em passadas (pontas, depois de 32 em 32, 16 em 16...) e, enquanto falta
// um quadro, desenha o vizinho mais próximo já baixado.
export function createFilm(canvas, { dir, count, w, h, version = 1 }) {
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  const imgs = new Array(count)
  let want = 0
  let shown = -1

  const order = [0, count - 1]
  for (let s = 32; s >= 1; s >>= 1) for (let i = 0; i < count; i += s) if (!order.includes(i)) order.push(i)

  const nearest = (i) => {
    for (let d = 0; d < count; d++) {
      if (imgs[i - d]) return i - d
      if (imgs[i + d]) return i + d
    }
    return -1
  }

  const paint = () => {
    const i = nearest(want)
    if (i < 0 || i === shown) return
    shown = i
    ctx.clearRect(0, 0, w, h)
    ctx.drawImage(imgs[i], 0, 0, w, h)
  }

  let next = 0
  const pump = () => {
    if (next >= order.length) return
    const i = order[next++]
    const img = new Image()
    img.src = `${dir}/${String(i + 1).padStart(3, '0')}.webp?v=${version}`
    img
      .decode()
      .then(() => {
        imgs[i] = img
        paint()
      })
      .catch(() => {}) // quadro que falhou: o vizinho cobre
      .finally(pump)
  }
  for (let k = 0; k < 6; k++) pump()

  return {
    draw(p) {
      want = Math.round(Math.min(1, Math.max(0, p)) * (count - 1))
      paint()
    },
  }
}
