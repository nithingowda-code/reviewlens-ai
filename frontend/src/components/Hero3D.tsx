import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { useReducedMotionPref } from '../lib/utils'

interface RoamingShapeSpec {
  id: number
  kind: 'box' | 'star' | 'torus' | 'icosahedron' | 'dodecahedron'
  position: [number, number, number]
  velocity: [number, number, number]
  rotSpeed: [number, number, number]
  scale: number
  color: string
  emissive: string
  wireframe?: boolean
}

function createStarGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const outerRadius = 0.58
  const innerRadius = 0.26
  const points = 5
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerRadius : innerRadius
    const angle = (i * Math.PI) / points - Math.PI / 2
    const x = Math.cos(angle) * r
    const y = Math.sin(angle) * r
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.05,
    bevelSegments: 3,
  })
  geo.center()
  return geo
}

function NeuralCloud({ count }: { count: number }) {
  const pointsRef = useRef<THREE.Points>(null)

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 14
      arr[i * 3 + 1] = (Math.random() - 0.5) * 8
      arr[i * 3 + 2] = (Math.random() - 0.5) * 7
    }
    return arr
  }, [count])

  useFrame((state) => {
    if (!pointsRef.current) return
    const { x, y } = state.pointer
    pointsRef.current.rotation.y = THREE.MathUtils.lerp(
      pointsRef.current.rotation.y,
      x * 0.25 + state.clock.elapsedTime * 0.035,
      0.04
    )
    pointsRef.current.rotation.x = THREE.MathUtils.lerp(
      pointsRef.current.rotation.x,
      -y * 0.18,
      0.04
    )
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.055}
        color="#22d3ee"
        transparent
        opacity={0.7}
        sizeAttenuation
      />
    </points>
  )
}

function FreeRoamingObject({
  spec,
  starGeo,
}: {
  spec: RoamingShapeSpec
  starGeo: THREE.ExtrudeGeometry
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const velRef = useRef(new THREE.Vector3(...spec.velocity))
  const [hovered, setHovered] = useState(false)

  useFrame((state, delta) => {
    const mesh = meshRef.current
    if (!mesh) return
    const dt = Math.min(delta, 0.05)

    // Move freely in 3D space
    mesh.position.addScaledVector(velRef.current, dt)

    // Softly bounce off 3D bounding volume
    const bounds = { x: 4.4, y: 2.5, z: 2.2 }
    if (mesh.position.x > bounds.x || mesh.position.x < -bounds.x) {
      velRef.current.x *= -1
      mesh.position.x = THREE.MathUtils.clamp(mesh.position.x, -bounds.x, bounds.x)
    }
    if (mesh.position.y > bounds.y || mesh.position.y < -bounds.y) {
      velRef.current.y *= -1
      mesh.position.y = THREE.MathUtils.clamp(mesh.position.y, -bounds.y, bounds.y)
    }
    if (mesh.position.z > bounds.z || mesh.position.z < -bounds.z) {
      velRef.current.z *= -1
      mesh.position.z = THREE.MathUtils.clamp(mesh.position.z, -bounds.z, bounds.z)
    }

    // Gentle cursor repulsion so objects react when pointer sweeps near them
    const cursorX = state.pointer.x * 4.2
    const cursorY = state.pointer.y * 2.4
    const dx = mesh.position.x - cursorX
    const dy = mesh.position.y - cursorY
    const distSq = dx * dx + dy * dy
    if (distSq < 2.2 && distSq > 0.01) {
      const push = (1.5 / distSq) * dt * 0.45
      velRef.current.x = THREE.MathUtils.clamp(velRef.current.x + dx * push, -1.35, 1.35)
      velRef.current.y = THREE.MathUtils.clamp(velRef.current.y + dy * push, -1.35, 1.35)
    }

    // Continuous 3D tumble
    mesh.rotation.x += spec.rotSpeed[0] * dt
    mesh.rotation.y += spec.rotSpeed[1] * dt
    mesh.rotation.z += spec.rotSpeed[2] * dt

    // Smooth hover scale
    const targetScale = hovered ? spec.scale * 1.24 : spec.scale
    mesh.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12)
  })

  return (
    <mesh
      ref={meshRef}
      position={spec.position}
      scale={spec.scale}
      onPointerOver={(e) => {
        e.stopPropagation()
        setHovered(true)
        document.body.style.cursor = 'grab'
      }}
      onPointerOut={() => {
        setHovered(false)
        document.body.style.cursor = 'auto'
      }}
    >
      {spec.kind === 'box' && <boxGeometry args={[0.92, 0.92, 0.92]} />}
      {spec.kind === 'star' && <primitive object={starGeo} attach="geometry" />}
      {spec.kind === 'torus' && <torusGeometry args={[0.56, 0.17, 20, 48]} />}
      {spec.kind === 'icosahedron' && <icosahedronGeometry args={[0.62, 0]} />}
      {spec.kind === 'dodecahedron' && <dodecahedronGeometry args={[0.58, 0]} />}

      <meshPhysicalMaterial
        color={spec.color}
        emissive={spec.emissive}
        emissiveIntensity={hovered ? 1.15 : 0.65}
        metalness={0.55}
        roughness={0.18}
        clearcoat={0.8}
        clearcoatRoughness={0.15}
        wireframe={Boolean(spec.wireframe)}
      />
    </mesh>
  )
}

function RoamingScene({ isMobile }: { isMobile: boolean }) {
  const starGeo = useMemo(() => createStarGeometry(), [])

  const shapes: RoamingShapeSpec[] = useMemo(
    () => [
      {
        id: 1,
        kind: 'box',
        position: [-3.1, 1.1, -0.4],
        velocity: [0.38, -0.24, 0.18],
        rotSpeed: [0.42, 0.55, 0.2],
        scale: 0.95,
        color: '#8b5cf6',
        emissive: '#4c1d95',
      },
      {
        id: 2,
        kind: 'star',
        position: [3.0, 0.9, 0.2],
        velocity: [-0.34, 0.28, -0.22],
        rotSpeed: [0.28, 0.68, 0.35],
        scale: 1.05,
        color: '#22d3ee',
        emissive: '#0891b2',
      },
      {
        id: 3,
        kind: 'torus',
        position: [2.3, -1.4, -0.8],
        velocity: [-0.29, 0.36, 0.26],
        rotSpeed: [0.55, 0.32, 0.45],
        scale: 0.92,
        color: '#ec4899',
        emissive: '#9d174d',
      },
      {
        id: 4,
        kind: 'icosahedron',
        position: [-2.4, -1.3, -1.0],
        velocity: [0.35, 0.3, -0.24],
        rotSpeed: [0.3, 0.48, 0.38],
        scale: 0.9,
        color: '#38bdf8',
        emissive: '#0284c7',
        wireframe: true,
      },
      {
        id: 5,
        kind: 'dodecahedron',
        position: [0.4, 1.7, -1.3],
        velocity: [-0.26, -0.32, 0.29],
        rotSpeed: [0.45, 0.38, 0.25],
        scale: 0.8,
        color: '#a78bfa',
        emissive: '#5b21b6',
      },
      {
        id: 6,
        kind: 'star',
        position: [-0.8, -1.7, 0.4],
        velocity: [0.31, 0.25, -0.2],
        rotSpeed: [0.35, -0.55, 0.3],
        scale: 0.72,
        color: '#f472b6',
        emissive: '#be185d',
      },
    ],
    []
  )

  return (
    <>
      <ambientLight intensity={0.75} />
      <directionalLight position={[4, 6, 5]} intensity={1.3} color="#ffffff" />
      <pointLight position={[5, 4, 4]} intensity={2.0} color="#22d3ee" />
      <pointLight position={[-5, -4, 3]} intensity={1.6} color="#ec4899" />

      <NeuralCloud count={isMobile ? 75 : 200} />
      {shapes.slice(0, isMobile ? 4 : 6).map((spec) => (
        <FreeRoamingObject key={spec.id} spec={spec} starGeo={starGeo} />
      ))}
      <Sparkles count={isMobile ? 25 : 65} scale={10} size={2} speed={0.45} color="#a78bfa" />

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        rotateSpeed={0.6}
        enableDamping
        dampingFactor={0.07}
      />
    </>
  )
}

export default function Hero3D() {
  const reduced = useReducedMotionPref()
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768

  if (reduced) {
    return null
  }

  return (
    <div className="absolute inset-0 cursor-grab active:cursor-grabbing" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.8], fov: 55 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <RoamingScene isMobile={isMobile} />
      </Canvas>
    </div>
  )
}
