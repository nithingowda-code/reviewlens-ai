import { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useReducedMotionPref } from '../lib/utils'

interface RoamingShapeSpec {
  id: number
  kind: 'box' | 'star' | 'torus' | 'icosahedron' | 'capsule'
  position: [number, number, number]
  velocity: [number, number, number]
  rotSpeed: [number, number, number]
  scale: number
  color: string
  roughness: number
  metalness: number
  wireframe?: boolean
}

function createStarGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const outerRadius = 0.56
  const innerRadius = 0.25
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

function StudioDust({ count }: { count: number }) {
  const pointsRef = useRef<THREE.Points>(null)

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 10
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6
    }
    return arr
  }, [count])

  useFrame((state) => {
    if (!pointsRef.current) return
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.025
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
        size={0.04}
        color="#a1a1aa"
        transparent
        opacity={0.45}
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

    // Move freely across 3D volume
    mesh.position.addScaledVector(velRef.current, dt)

    const bounds = { x: 2.8, y: 2.1, z: 1.8 }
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

    // Cursor push interaction
    const cursorX = state.pointer.x * 3.0
    const cursorY = state.pointer.y * 2.2
    const dx = mesh.position.x - cursorX
    const dy = mesh.position.y - cursorY
    const distSq = dx * dx + dy * dy
    if (distSq < 1.8 && distSq > 0.01) {
      const push = (1.2 / distSq) * dt * 0.5
      velRef.current.x = THREE.MathUtils.clamp(velRef.current.x + dx * push, -1.25, 1.25)
      velRef.current.y = THREE.MathUtils.clamp(velRef.current.y + dy * push, -1.25, 1.25)
    }

    mesh.rotation.x += spec.rotSpeed[0] * dt
    mesh.rotation.y += spec.rotSpeed[1] * dt
    mesh.rotation.z += spec.rotSpeed[2] * dt

    const targetScale = hovered ? spec.scale * 1.2 : spec.scale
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
      {spec.kind === 'torus' && <torusGeometry args={[0.56, 0.18, 24, 56]} />}
      {spec.kind === 'icosahedron' && <icosahedronGeometry args={[0.62, 0]} />}
      {spec.kind === 'capsule' && <capsuleGeometry args={[0.32, 0.7, 12, 24]} />}

      <meshPhysicalMaterial
        color={spec.color}
        metalness={spec.metalness}
        roughness={spec.roughness}
        clearcoat={0.9}
        clearcoatRoughness={0.12}
        wireframe={Boolean(spec.wireframe)}
      />
    </mesh>
  )
}

function StudioScene({ isMobile }: { isMobile: boolean }) {
  const starGeo = useMemo(() => createStarGeometry(), [])

  const shapes: RoamingShapeSpec[] = useMemo(
    () => [
      {
        id: 1,
        kind: 'box',
        position: [-1.4, 0.9, 0.2],
        velocity: [0.42, -0.28, 0.22],
        rotSpeed: [0.4, 0.55, 0.2],
        scale: 1.0,
        color: '#ff4d00',
        roughness: 0.25,
        metalness: 0.15,
      },
      {
        id: 2,
        kind: 'star',
        position: [1.3, 1.0, -0.3],
        velocity: [-0.36, 0.31, -0.24],
        rotSpeed: [0.25, 0.65, 0.3],
        scale: 1.05,
        color: '#f59e0b',
        roughness: 0.18,
        metalness: 0.65,
      },
      {
        id: 3,
        kind: 'torus',
        position: [1.1, -1.1, 0.4],
        velocity: [-0.32, 0.38, 0.28],
        rotSpeed: [0.5, 0.35, 0.45],
        scale: 0.95,
        color: '#2563eb',
        roughness: 0.22,
        metalness: 0.45,
      },
      {
        id: 4,
        kind: 'capsule',
        position: [-1.3, -1.0, -0.6],
        velocity: [0.38, 0.32, -0.26],
        rotSpeed: [0.35, 0.45, 0.4],
        scale: 0.95,
        color: '#10b981',
        roughness: 0.2,
        metalness: 0.35,
      },
      {
        id: 5,
        kind: 'icosahedron',
        position: [0.0, 0.1, -0.8],
        velocity: [-0.28, -0.34, 0.32],
        rotSpeed: [0.3, 0.5, 0.25],
        scale: 1.05,
        color: '#d4d4d8',
        roughness: 0.15,
        metalness: 0.85,
      },
    ],
    []
  )

  return (
    <>
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 8, 6]} intensity={1.8} color="#fff7ed" />
      <directionalLight position={[-6, -4, 4]} intensity={0.9} color="#dbeafe" />
      <pointLight position={[0, 3, 4]} intensity={1.2} color="#ffffff" />

      <StudioDust count={isMobile ? 60 : 140} />
      {shapes.slice(0, isMobile ? 4 : 5).map((spec) => (
        <FreeRoamingObject key={spec.id} spec={spec} starGeo={starGeo} />
      ))}

      <OrbitControls
        enableZoom={false}
        enablePan={false}
        rotateSpeed={0.65}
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
    <div className="w-full h-full cursor-grab active:cursor-grabbing" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.2], fov: 50 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <StudioScene isMobile={isMobile} />
      </Canvas>
    </div>
  )
}
