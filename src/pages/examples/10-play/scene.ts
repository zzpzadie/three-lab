import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { createZadieModel } from './createZadieModel'

/** Scene host for 10-play / Zadie blockout (img2threejs) — force rebuild. */
export function createBrizerPlayScene(host: HTMLElement) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x000000)

  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100)
  // Bias camera slightly toward waving arm (viewer's left)
  camera.position.set(1.6, 1.85, 3.5)

  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  host.appendChild(renderer.domElement)

  const controls = new OrbitControls(camera, renderer.domElement)
  controls.target.set(0, 1.15, 0)
  controls.enableDamping = true

  const hemi = new THREE.HemisphereLight(0xffffff, 0x1a1a22, 0.55)
  scene.add(hemi)

  const key = new THREE.DirectionalLight(0xffffff, 1.35)
  key.position.set(-2.8, 4.2, 2.4)
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 12
  key.shadow.camera.left = -3
  key.shadow.camera.right = 3
  key.shadow.camera.top = 3
  key.shadow.camera.bottom = -3
  scene.add(key)

  const fill = new THREE.DirectionalLight(0xa8c4ff, 0.35)
  fill.position.set(2.5, 1.5, 1.5)
  scene.add(fill)

  const rim = new THREE.DirectionalLight(0xffffff, 0.45)
  rim.position.set(1.5, 2.5, -3)
  scene.add(rim)

  const model = createZadieModel()
  scene.add(model)
  ;(window as unknown as { __zadieReview?: Record<string, unknown> }).__zadieReview = {
    scene,
    camera,
    controls,
    renderer,
    model,
    setView(yawDeg: number, pitchDeg = 12, dist = 3.6) {
      const yaw = (yawDeg * Math.PI) / 180
      const pitch = (pitchDeg * Math.PI) / 180
      const target = controls.target
      camera.position.set(
        target.x + Math.sin(yaw) * Math.cos(pitch) * dist,
        target.y + Math.sin(pitch) * dist,
        target.z + Math.cos(yaw) * Math.cos(pitch) * dist,
      )
      controls.update()
      renderer.render(scene, camera)
    },
  }

  const label = document.createElement('div')
  label.textContent = 'Zadie · blockout · chest mark: zadie'
  Object.assign(label.style, {
    position: 'absolute',
    left: '16px',
    bottom: '16px',
    zIndex: '10',
    padding: '8px 12px',
    borderRadius: '8px',
    background: 'rgba(0,0,0,0.55)',
    color: '#9ecbff',
    font: '12px/1.4 ui-sans-serif, system-ui, sans-serif',
    pointerEvents: 'none',
  } as CSSStyleDeclaration)
  host.style.position = host.style.position || 'relative'
  host.appendChild(label)

  const resize = () => {
    const w = host.clientWidth || 1
    const h = host.clientHeight || 1
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
  }
  resize()
  const ro = new ResizeObserver(resize)
  ro.observe(host)

  let raf = 0
  const tick = () => {
    raf = requestAnimationFrame(tick)
    controls.update()
    renderer.render(scene, camera)
  }
  tick()

  return {
    renderer,
    dispose() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      controls.dispose()
      label.remove()
      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.isMesh) {
          mesh.geometry?.dispose()
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
          for (const m of materials) {
            const std = m as THREE.MeshStandardMaterial
            std.map?.dispose()
            m.dispose()
          }
        }
      })
    },
  }
}
