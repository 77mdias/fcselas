# FC Selas — landing

Landing de conversão da selaria FC Selas (`@fcselas`): filme por rolagem renderizado no Blender, modalidades, níveis de entalhe, visualizador 3D e simulador de orçamento que abre o WhatsApp com o pedido pronto. Português e inglês.

Vite + JavaScript puro, GSAP ScrollTrigger, Lenis e Three.js.

## Rodar

```bash
docker compose up
```

Abre em http://localhost:5183.

```bash
docker compose run --rm web corepack pnpm build
```

```bash
node --test
```

## Publicar na Cloudflare

Site estático, sem variáveis nem segredos.

- **Workers:** build `pnpm build`, deploy `npx wrangler deploy` (lê o `wrangler.jsonc`).
- **Pages:** build `pnpm build`, diretório de saída `dist`.

`public/_headers` define o cache (quadros do filme e arquivos com hash ficam em cache longo) e `public/404.html` é a página de rota inexistente. O Node do build vem do `.nvmrc`.

## Onde fica cada coisa

| Caminho | O quê |
|---|---|
| `index.html` | Todo o conteúdo. O inglês fica nos atributos `data-en` |
| `src/main.js` | Lenis, ScrollTrigger e as seções presas |
| `src/film.js` | Filme do hero: quadros WebP num canvas |
| `src/viewer.js` | Visualizador 3D (carregado sob demanda) |
| `src/quote.js` | Texto do pedido e link do WhatsApp (com teste) |
| `src/i18n.js` | Troca de idioma |
| `blender/film.py` | Cena, luz e câmera do filme |
| `public/film/` | Quadros do filme (180 desktop, 120 celular) |
| `public/video/` | O mesmo filme em MP4 com todos os quadros-chave |
| `public/favicon.*`, `public/icon-*`, `public/apple-touch-icon.png`, `public/site.webmanifest` | Favicon e ícones de app, feitos do monograma vetorizado (`public/favicon.svg`) |
| `public/og-image.jpg` | Prévia de link (1200×630). As metatags apontam para `https://fcselas.com`: mudou o domínio, trocar no `<head>` do `index.html` |

## Refazer o filme

O modelo original (`assets/3d/sela.glb`, 135 MB) não está no repositório. Com ele no lugar:

```bash
blender -b --python blender/film.py -- desktop
```

```bash
blender -b --python blender/film.py -- mobile
```

Depois converta `render/<formato>/` para WebP em `public/film/<formato>/` e suba `FILM_VERSION` em `src/main.js`. As estações da câmera em `blender/film.py` (`STATIONS`) têm que bater com os quadros em `src/main.js`.

## Antes de publicar

- A sela 3D é ilustrativa (gerada), não é um produto da selaria.
- A logo foi recortada de uma foto; trocar pelo arquivo original.
- Opções do simulador (1/4, assento acolchoado, medidas, cores) aguardam confirmação da selaria.
