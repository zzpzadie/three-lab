import * as THREE from 'three'

/** Blockout factory for Zadie (img2threejs character / quality-contract confirmed). */
export function createZadieModel(): THREE.Group {
  const root = new THREE.Group()
  root.name = 'zadie'
  root.userData.sculptRuntime = {
    targetId: 'zadie',
    pass: 'blockout',
    profile: 'character',
    wordmark: 'zadie',
  }

  const white = mat(0xf4f7fb, 0.22)
  const blue = mat(0x2f6bff, 0.28)
  const charcoal = mat(0x2a2d33, 0.55)
  const visor = mat(0x0b0f14, 0.12, 0.15)
  const neon = emissiveMat(0x3aa7ff, 0x5ec8ff, 2.2)

  // Total height ~1.7; head ~0.7 → ~2.4 HU chibi
  const torso = new THREE.Group()
  torso.name = 'torso'
  torso.position.set(0, 0.78, 0)
  const torsoShell = mesh(new THREE.SphereGeometry(1, 32, 24), white, 'torsoShell')
  torsoShell.scale.set(0.34, 0.4, 0.3)
  torso.add(torsoShell)

  const wordmark = makeWordmark('zadie')
  wordmark.position.set(0, 0.1, 0.31)
  torso.add(wordmark)

  const chestLight = mesh(new THREE.CapsuleGeometry(0.03, 0.07, 4, 8), neon, 'chestLight')
  chestLight.rotation.z = Math.PI / 2
  chestLight.position.set(0, -0.01, 0.305)
  torso.add(chestLight)
  root.add(torso)

  const head = new THREE.Group()
  head.name = 'head'
  head.position.set(0, 1.42, 0.02)
  head.rotation.set(0.04, -0.15, 0.06)

  const headShell = mesh(new THREE.SphereGeometry(1, 36, 28), white, 'headShell')
  headShell.scale.set(0.55, 0.42, 0.48)
  head.add(headShell)

  const crest = mesh(new THREE.ConeGeometry(0.07, 0.24, 5), blue, 'crestFin')
  crest.position.set(0, 0.44, -0.08)
  crest.rotation.set(-0.95, 0, 0)
  crest.scale.set(0.5, 1, 1.6)
  head.add(crest)

  const visorMesh = mesh(
    new THREE.SphereGeometry(1, 28, 20, 0, Math.PI * 2, 0, Math.PI * 0.58),
    visor,
    'visor',
  )
  visorMesh.scale.set(0.46, 0.34, 0.18)
  visorMesh.position.set(0, -0.02, 0.32)
  head.add(visorMesh)

  const face = makeFaceGlyphs()
  face.position.set(0, 0.0, 0.5)
  head.add(face)

  head.add(makeEarCup(-1, white, blue, charcoal, false))
  head.add(makeEarCup(1, white, blue, charcoal, true))

  const seam = mesh(new THREE.TorusGeometry(0.45, 0.008, 8, 48, Math.PI), charcoal, 'headSeam')
  seam.rotation.x = Math.PI / 2
  seam.position.y = 0.08
  head.add(seam)
  root.add(head)

  // Character faces +Z: character right = -X (viewer's left) waves.
  root.add(makeWavingArm('armR', -1, white, blue, charcoal, neon))
  root.add(makeArm('armL', 1, white, blue, charcoal, neon))
  root.add(makeLeg('legR', -1, white, blue, charcoal, neon))
  root.add(makeLeg('legL', 1, white, blue, charcoal, neon))

  const ground = mesh(new THREE.CircleGeometry(0.9, 48), mat(0xf2f4f7, 0.9), 'groundDisc')
  ground.rotation.x = -Math.PI / 2
  ground.position.y = 0.001
  root.add(ground)

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true
      obj.receiveShadow = true
    }
  })

  return root
}

function mat(color: number, roughness: number, metalness = 0) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness })
}

function emissiveMat(color: number, emissive: number, intensity: number) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive,
    emissiveIntensity: intensity,
    roughness: 0.35,
    metalness: 0.05,
  })
}

function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, name: string) {
  const m = new THREE.Mesh(geometry, material)
  m.name = name
  return m
}

function makeWordmark(text: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 160
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#1E5EFF'
  ctx.font = '900 110px Arial Black, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 4)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(0.5, 0.155),
    new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -8,
      polygonOffsetUnits: -8,
    }),
  )
  board.name = 'chestWordmark'
  board.renderOrder = 2
  return board
}

function makeFaceGlyphs() {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.clearRect(0, 0, 256, 256)
  ctx.strokeStyle = '#5EC8FF'
  ctx.lineWidth = 16
  ctx.lineCap = 'round'
  // smile eyes ◠ (CCW through canvas top)
  ctx.beginPath()
  ctx.arc(88, 118, 30, Math.PI, 0, true)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(168, 118, 30, Math.PI, 0, true)
  ctx.stroke()
  // U mouth
  ctx.beginPath()
  ctx.arc(128, 160, 22, 0.12 * Math.PI, 0.88 * Math.PI, false)
  ctx.stroke()
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const board = new THREE.Mesh(
    new THREE.PlaneGeometry(0.52, 0.52),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  )
  board.name = 'neonFace'
  board.renderOrder = 2
  return board
}

function makeEarCup(
  side: number,
  white: THREE.Material,
  blue: THREE.Material,
  charcoal: THREE.Material,
  withLogo: boolean,
) {
  const g = new THREE.Group()
  g.name = side < 0 ? 'earCupL' : 'earCupR'
  g.position.set(side * 0.52, 0.02, 0.02)

  const cup = mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 28), white, 'cup')
  cup.rotation.z = Math.PI / 2
  g.add(cup)

  const ring = mesh(new THREE.TorusGeometry(0.14, 0.02, 10, 28), blue, 'ring')
  ring.rotation.y = Math.PI / 2
  g.add(ring)

  if (withLogo) {
    const canvas = document.createElement('canvas')
    canvas.width = 128
    canvas.height = 128
    const ctx = canvas.getContext('2d')!
    ctx.clearRect(0, 0, 128, 128)
    ctx.fillStyle = '#2F6BFF'
    ctx.font = 'bold 92px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('b', 64, 70)
    const tex = new THREE.CanvasTexture(canvas)
    tex.colorSpace = THREE.SRGBColorSpace
    const logo = new THREE.Mesh(
      new THREE.PlaneGeometry(0.12, 0.12),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true }),
    )
    logo.name = 'logoB'
    logo.position.set(side * 0.05, 0, 0)
    logo.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2
    g.add(logo)
  }

  const pad = mesh(new THREE.SphereGeometry(0.05, 12, 10), charcoal, 'pad')
  pad.position.set(-side * 0.06, 0, 0)
  g.add(pad)
  return g
}

/** Raised wave: place segments in world-ish offsets so the hand sits above the head. */
function makeWavingArm(
  name: string,
  side: number,
  white: THREE.Material,
  blue: THREE.Material,
  charcoal: THREE.Material,
  neon: THREE.Material,
) {
  const arm = new THREE.Group()
  arm.name = name
  // Shoulder socket on character-right (-X = viewer's left)
  arm.position.set(side * 0.38, 1.08, 0.04)

  arm.add(mesh(new THREE.SphereGeometry(0.1, 18, 14), charcoal, 'shoulderJoint'))

  // Hard offsets (no ambiguous Euler): upper → elbow → forearm → hand climbing up/out.
  const upper = mesh(new THREE.CapsuleGeometry(0.085, 0.12, 6, 12), white, 'upperArmMesh')
  upper.name = 'upperArm'
  upper.position.set(side * 0.08, 0.22, 0.06)
  upper.rotation.z = side * 0.4
  arm.add(upper)

  const elbow = mesh(new THREE.SphereGeometry(0.085, 16, 12), charcoal, 'elbowJoint')
  elbow.position.set(side * 0.16, 0.42, 0.1)
  arm.add(elbow)

  const forearm = mesh(new THREE.CapsuleGeometry(0.09, 0.14, 6, 12), white, 'forearmMesh')
  forearm.name = 'forearm'
  forearm.position.set(side * 0.22, 0.62, 0.12)
  forearm.rotation.z = side * 0.55
  arm.add(forearm)

  const panel = mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), blue, 'forearmPanel')
  panel.position.set(side * 0.3, 0.62, 0.12)
  arm.add(panel)

  const hand = makeHand(true, charcoal, neon)
  hand.position.set(side * 0.28, 0.82, 0.14)
  hand.rotation.set(0.3, -side * 0.5, side * 0.35)
  arm.add(hand)

  return arm
}

function makeArm(
  name: string,
  side: number,
  white: THREE.Material,
  blue: THREE.Material,
  charcoal: THREE.Material,
  neon: THREE.Material,
) {
  const arm = new THREE.Group()
  arm.name = name
  arm.position.set(side * 0.34, 1.02, 0)

  arm.add(mesh(new THREE.SphereGeometry(0.1, 18, 14), charcoal, 'shoulderJoint'))

  const upper = new THREE.Group()
  upper.name = 'upperArm'
  upper.rotation.set(0.2, 0, side * 0.5)

  const upperMesh = mesh(new THREE.CapsuleGeometry(0.085, 0.16, 6, 12), white, 'upperArmMesh')
  upperMesh.position.y = -0.15
  upper.add(upperMesh)

  const elbow = mesh(new THREE.SphereGeometry(0.085, 16, 12), charcoal, 'elbowJoint')
  elbow.position.y = -0.3
  upper.add(elbow)

  const forearm = new THREE.Group()
  forearm.name = 'forearm'
  forearm.position.y = -0.3
  forearm.rotation.set(0.25, 0, side * 0.15)

  const forearmMesh = mesh(new THREE.CapsuleGeometry(0.09, 0.18, 6, 12), white, 'forearmMesh')
  forearmMesh.position.y = -0.16
  forearm.add(forearmMesh)

  const panel = mesh(new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), blue, 'forearmPanel')
  panel.position.set(side * 0.085, -0.16, 0)
  forearm.add(panel)

  const hand = makeHand(false, charcoal, neon)
  hand.position.y = -0.34
  forearm.add(hand)

  upper.add(forearm)
  arm.add(upper)
  return arm
}

function makeHand(waving: boolean, charcoal: THREE.Material, neon: THREE.Material) {
  const hand = new THREE.Group()
  hand.name = waving ? 'handR' : 'handL'
  const palm = mesh(new THREE.SphereGeometry(0.075, 14, 12), charcoal, 'palm')
  palm.scale.set(1, 0.75, 0.85)
  hand.add(palm)

  if (waving) {
    const disc = mesh(new THREE.CircleGeometry(0.032, 20), neon, 'palmDisc')
    disc.position.set(0, 0, 0.065)
    hand.add(disc)
  }

  for (let i = 0; i < 4; i++) {
    const finger = mesh(new THREE.CapsuleGeometry(0.016, 0.045, 4, 8), charcoal, `finger${i}`)
    finger.position.set((i - 1.5) * 0.032, waving ? 0.08 : -0.085, 0.02)
    finger.rotation.x = waving ? -0.3 : 0.35
    hand.add(finger)
  }
  return hand
}

function makeLeg(
  name: string,
  side: number,
  white: THREE.Material,
  blue: THREE.Material,
  charcoal: THREE.Material,
  neon: THREE.Material,
) {
  const leg = new THREE.Group()
  leg.name = name
  leg.position.set(side * 0.16, 0.48, 0)

  leg.add(mesh(new THREE.SphereGeometry(0.09, 16, 12), charcoal, 'hipJoint'))

  const thigh = mesh(new THREE.CapsuleGeometry(0.09, 0.12, 6, 12), white, 'thigh')
  thigh.position.y = -0.14
  leg.add(thigh)

  const knee = mesh(new THREE.SphereGeometry(0.08, 16, 12), charcoal, 'kneeJoint')
  knee.position.y = -0.28
  leg.add(knee)

  const shin = mesh(new THREE.CapsuleGeometry(0.09, 0.1, 6, 12), white, 'shin')
  shin.position.y = -0.4
  leg.add(shin)

  const boot = new THREE.Group()
  boot.name = 'boot'
  boot.position.set(0, -0.54, 0.04)
  const bootShell = mesh(new THREE.SphereGeometry(1, 20, 16), white, 'bootShell')
  bootShell.scale.set(0.15, 0.11, 0.2)
  boot.add(bootShell)
  const sole = mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.04, 24), blue, 'sole')
  sole.position.set(0, -0.09, 0.02)
  boot.add(sole)
  const ankleLight = mesh(new THREE.CircleGeometry(0.032, 20), neon, 'ankleLight')
  ankleLight.position.set(side * 0.14, -0.01, 0.04)
  ankleLight.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2
  boot.add(ankleLight)
  leg.add(boot)

  leg.rotation.z = side * 0.14
  return leg
}
