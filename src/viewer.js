import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import gsap from 'gsap'
import { lang } from './i18n.js'

const MSG = {
  pt: { nogl: 'Seu navegador não abriu o 3D. As fotos acima mostram a sela real.', fail: 'Não foi possível carregar o modelo 3D.' },
  en: { nogl: 'Your browser could not open the 3D view. The photos above show the real saddle.', fail: 'The 3D model could not be loaded.' },
}[lang]

// Sela normalizada em 2 de altura, centro na origem, frente para +Z
// (mesmas estações de blender/film.py, convertidas de Z-up para Y-up).
const VIEWS = {
  all: { pos: [2.64, 0.45, 3.77], look: [0, 0, 0], sway: 0.55 },
  horn: { pos: [0.75, 1.25, 2.07], look: [0, 0.85, 0.25], sway: 0.16 },
  skirt: { pos: [-2.16, 0.45, -0.79], look: [-0.45, 0.2, -0.1], sway: 0.12 },
  stirrup: { pos: [-2.08, -0.55, 1.2], look: [-0.5, -0.75, 0], sway: 0.12 },
}
// shortcut: a cor multiplica o material inteiro (ferragens e forro escurecem junto);
// trocar por máscara de couro quando o modelo vier com materiais separados.
const LEATHER = { Natural: '#ffffff', Café: '#6b4a3a', Preto: '#2b2a2c' }

export function mount(section) {
  const stage = section.querySelector('.viewer__stage')
  const canvas = stage.querySelector('canvas')
  const status = section.querySelector('.viewer__status')

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  } catch {
    status.textContent = MSG.nogl
    return
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
  renderer.toneMapping = THREE.ACESFilmicToneMapping

  const scene = new THREE.Scene()
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
  scene.environmentIntensity = 0.55
  const key = new THREE.DirectionalLight('#fff1dd', 2.2)
  key.position.set(-3, 3, 3)
  const rim = new THREE.DirectionalLight('#ff9a4d', 4)
  rim.position.set(2, 2.5, -4)
  scene.add(key, rim)

  const camera = new THREE.PerspectiveCamera(28.8, 1, 0.1, 50)
  const look = new THREE.Vector3()
  const rig = new THREE.Group()
  scene.add(rig)
  const materials = new Set()
  let sway = VIEWS.all.sway

  const far = () => (camera.aspect < 1 ? 1.6 : 1) // tela em pé: afasta para caber
  const go = (name, duration = 1.2) => {
    const v = VIEWS[name]
    const [x, y, z] = v.pos.map((n, i) => v.look[i] + (n - v.look[i]) * far())
    sway = v.sway
    gsap.to(camera.position, { x, y, z, duration, ease: 'power3.inOut' })
    gsap.to(look, { x: v.look[0], y: v.look[1], z: v.look[2], duration, ease: 'power3.inOut' })
  }

  const resize = () => {
    const { width, height } = stage.getBoundingClientRect()
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }
  new ResizeObserver(resize).observe(stage)
  resize()
  go('all', 0)

  const loader = new GLTFLoader()
  loader.setMeshoptDecoder(MeshoptDecoder)
  loader.load(
    '/3d/sela.glb',
    ({ scene: model }) => {
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const s = 2 / size.y
      model.scale.setScalar(s)
      model.position.copy(box.getCenter(new THREE.Vector3())).multiplyScalar(-s)
      model.traverse((o) => o.isMesh && materials.add(o.material))
      rig.add(model)
      status.textContent = ''
      gsap.from(rig.rotation, { y: -1.2, duration: 1.6, ease: 'power3.out' })
    },
    undefined,
    () => (status.textContent = MSG.fail),
  )

  // rotação e parallax que seguem o mouse, com lerp
  const mouse = { x: 0, y: 0 }
  section.addEventListener('pointermove', (e) => {
    const r = stage.getBoundingClientRect()
    mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1
    mouse.y = ((e.clientY - r.top) / r.height) * 2 - 1
  })
  const tick = () => {
    rig.rotation.y += (mouse.x * sway - rig.rotation.y) * 0.06
    rig.rotation.x += (mouse.y * sway * 0.35 - rig.rotation.x) * 0.06
    rig.position.x += (mouse.x * 0.08 - rig.position.x) * 0.06
    camera.lookAt(look)
    renderer.render(scene, camera)
  }
  new IntersectionObserver(([e]) => renderer.setAnimationLoop(e.isIntersecting ? tick : null)).observe(stage)

  const buttons = [...section.querySelectorAll('.zooms button')]
  buttons.forEach((b) =>
    b.addEventListener('click', () => {
      buttons.forEach((o) => o.setAttribute('aria-pressed', o === b))
      go(b.dataset.view)
    }),
  )
  section.addEventListener('change', (e) => {
    if (e.target.name !== 'couro3d') return
    const c = new THREE.Color(LEATHER[e.target.value])
    materials.forEach((m) => gsap.to(m.color, { r: c.r, g: c.g, b: c.b, duration: 0.8 }))
  })
}
