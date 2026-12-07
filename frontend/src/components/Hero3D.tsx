import React, { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { useReducedMotionPref } from '../lib/utils'

interface ProductSpec {
  id: number
  kind: 'headphones' | 'parcel' | 'smartphone' | 'tumbler' | 'smartwatch'
  position: [number, number, number]
  velocity: [number, number, number]
  rotSpeed: [number, number, number]
  scale: number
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
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.02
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
        size={0.035}
        color="#a1a1aa"
        transparent
        opacity={0.4}
        sizeAttenuation
      />
    </points>
  )
}

/** Procedural 3D Over-Ear Wireless Headphones */
function HeadphonesModel({ hovered }: { hovered: boolean }) {
  return (
    <group>
      {/* Headband arch */}
      <mesh position={[0, 0.15, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.52, 0.065, 16, 40, Math.PI]} />
        <meshStandardMaterial color="#1f2937" roughness={0.35} metalness={0.4} />
      </mesh>
      {/* Inner headband cushion */}
      <mesh position={[0, 0.14, 0]}>
        <torusGeometry args={[0.47, 0.04, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.6} />
      </mesh>
      {/* Left Earcup */}
      <group position={[-0.52, -0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.25, 0.25, 0.14, 24]} />
          <meshStandardMaterial
            color={hovered ? '#ff5c1a' : '#27272a'}
            roughness={0.25}
            metalness={0.7}
          />
        </mesh>
        <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.19, 0.06, 14, 28]} />
          <meshStandardMaterial color="#111113" roughness={0.85} />
        </mesh>
      </group>
      {/* Right Earcup */}
      <group position={[0.52, -0.02, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh>
          <cylinderGeometry args={[0.25, 0.25, 0.14, 24]} />
          <meshStandardMaterial
            color={hovered ? '#ff5c1a' : '#27272a'}
            roughness={0.25}
            metalness={0.7}
          />
        </mesh>
        <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.19, 0.06, 14, 28]} />
          <meshStandardMaterial color="#111113" roughness={0.85} />
        </mesh>
      </group>
    </group>
  )
}

/** Procedural 3D Delivery Parcel Box with Tape & Shipping Label */
function ParcelBoxModel({ hovered }: { hovered: boolean }) {
  return (
    <group>
      {/* Kraft cardboard body */}
      <mesh>
        <boxGeometry args={[1.0, 0.78, 0.82]} />
        <meshStandardMaterial
          color={hovered ? '#d99b52' : '#c68b45'}
          roughness={0.85}
          metalness={0.05}
        />
      </mesh>
      {/* Top packing tape */}
      <mesh position={[0, 0.395, 0]}>
        <boxGeometry args={[1.01, 0.02, 0.18]} />
        <meshStandardMaterial color="#f5e6c8" roughness={0.4} transparent opacity={0.9} />
      </mesh>
      {/* Orange brand tape accent */}
      <mesh position={[0, 0.36, 0.415]}>
        <boxGeometry args={[0.22, 0.08, 0.01]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.35} />
      </mesh>
      {/* White shipping label */}
      <mesh position={[-0.2, 0.06, 0.416]}>
        <boxGeometry args={[0.38, 0.28, 0.01]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
      </mesh>
      {/* Label barcode lines */}
      <mesh position={[-0.2, 0.02, 0.424]}>
        <boxGeometry args={[0.28, 0.06, 0.005]} />
        <meshStandardMaterial color="#18181b" roughness={0.8} />
      </mesh>
    </group>
  )
}

/** Procedural 3D Smartphone with Screen & Camera Bump */
function SmartphoneModel({ hovered }: { hovered: boolean }) {
  return (
    <group>
      {/* Titanium frame */}
      <mesh>
        <boxGeometry args={[0.56, 1.08, 0.07]} />
        <meshStandardMaterial color="#a1a1aa" roughness={0.2} metalness={0.88} />
      </mesh>
      {/* OLED Screen */}
      <mesh position={[0, 0, 0.038]}>
        <boxGeometry args={[0.51, 1.02, 0.01]} />
        <meshPhysicalMaterial
          color={hovered ? '#1d4ed8' : '#0f172a'}
          emissive={hovered ? '#2563eb' : '#1e293b'}
          emissiveIntensity={hovered ? 0.8 : 0.35}
          roughness={0.08}
          clearcoat={1}
        />
      </mesh>
      {/* Camera module on back */}
      <mesh position={[0.14, 0.36, -0.045]}>
        <boxGeometry args={[0.2, 0.22, 0.025]} />
        <meshStandardMaterial color="#27272a" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh position={[0.1, 0.4, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.015, 16]} />
        <meshStandardMaterial color="#09090b" roughness={0.1} metalness={0.9} />
      </mesh>
      <mesh position={[0.18, 0.31, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.04, 0.04, 0.015, 16]} />
        <meshStandardMaterial color="#09090b" roughness={0.1} metalness={0.9} />
      </mesh>
    </group>
  )
}

/** Procedural 3D Insulated Coffee Tumbler */
function TumblerModel({ hovered }: { hovered: boolean }) {
  return (
    <group>
      {/* Tapered stainless steel body */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.3, 0.23, 0.92, 28]} />
        <meshStandardMaterial
          color={hovered ? '#ff4d00' : '#0ea5e9'}
          roughness={0.28}
          metalness={0.65}
        />
      </mesh>
      {/* Stainless rim */}
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.305, 0.305, 0.06, 28]} />
        <meshStandardMaterial color="#e4e4e7" roughness={0.15} metalness={0.92} />
      </mesh>
      {/* Matte black sip lid */}
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.08, 28]} />
        <meshStandardMaterial color="#18181b" roughness={0.55} />
      </mesh>
    </group>
  )
}

/** Procedural 3D Smartwatch */
function SmartwatchModel({ hovered }: { hovered: boolean }) {
  return (
    <group>
      {/* Silicone band */}
      <mesh>
        <boxGeometry args={[0.34, 1.28, 0.08]} />
        <meshStandardMaterial color="#27272a" roughness={0.75} />
      </mesh>
      {/* Watch aluminum case */}
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[0.48, 0.56, 0.14]} />
        <meshStandardMaterial color="#d4d4d8" roughness={0.2} metalness={0.85} />
      </mesh>
      {/* Watch face */}
      <mesh position={[0, 0, 0.105]}>
        <boxGeometry args={[0.41, 0.49, 0.01]} />
        <meshPhysicalMaterial
          color={hovered ? '#10b981' : '#09090b'}
          emissive={hovered ? '#059669' : '#18181b'}
          emissiveIntensity={0.6}
          roughness={0.05}
          clearcoat={1}
        />
      </mesh>
      {/* Digital crown */}
      <mesh position={[0.26, 0.08, 0.03]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.05, 16]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.3} metalness={0.6} />
      </mesh>
    </group>
  )
}

function FreeRoamingProduct({ spec }: { spec: ProductSpec }) {
  const groupRef = useRef<THREE.Group>(null)
  const velRef = useRef(new THREE.Vector3(...spec.velocity))
  const [hovered, setHovered] = useState(false)

  useFrame((state, delta) => {
    const grp = groupRef.current
    if (!grp) return
    const dt = Math.min(delta, 0.05)

    // Move freely across 3D volume
    grp.position.addScaledVector(velRef.current, dt)

    const bounds = { x: 2.75, y: 2.0, z: 1.7 }
    if (grp.position.x > bounds.x || grp.position.x < -bounds.x) {
      velRef.current.x *= -1
      grp.position.x = THREE.MathUtils.clamp(grp.position.x, -bounds.x, bounds.x)
    }
    if (grp.position.y > bounds.y || grp.position.y < -bounds.y) {
      velRef.current.y *= -1
      grp.position.y = THREE.MathUtils.clamp(grp.position.y, -bounds.y, bounds.y)
    }
    if (grp.position.z > bounds.z || grp.position.z < -bounds.z) {
      velRef.current.z *= -1
      grp.position.z = THREE.MathUtils.clamp(grp.position.z, -bounds.z, bounds.z)
    }

    // Cursor push interaction
    const cursorX = state.pointer.x * 3.0
    const cursorY = state.pointer.y * 2.2
    const dx = grp.position.x - cursorX
    const dy = grp.position.y - cursorY
    const distSq = dx * dx + dy * dy
    if (distSq < 1.9 && distSq > 0.01) {
      const push = (1.3 / distSq) * dt * 0.5
      velRef.current.x = THREE.MathUtils.clamp(velRef.current.x + dx * push, -1.2, 1.2)
      velRef.current.y = THREE.MathUtils.clamp(velRef.current.y + dy * push, -1.2, 1.2)
    }

    grp.rotation.x += spec.rotSpeed[0] * dt
    grp.rotation.y += spec.rotSpeed[1] * dt
    grp.rotation.z += spec.rotSpeed[2] * dt

    const targetScale = hovered ? spec.scale * 1.18 : spec.scale
    grp.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.12)
  })

  return (
    <group
      ref={groupRef}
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
      {spec.kind === 'headphones' && <HeadphonesModel hovered={hovered} />}
      {spec.kind === 'parcel' && <ParcelBoxModel hovered={hovered} />}
      {spec.kind === 'smartphone' && <SmartphoneModel hovered={hovered} />}
      {spec.kind === 'tumbler' && <TumblerModel hovered={hovered} />}
      {spec.kind === 'smartwatch' && <SmartwatchModel hovered={hovered} />}
    </group>
  )
}

function StudioProductsScene({ isMobile }: { isMobile: boolean }) {
  const products: ProductSpec[] = useMemo(
    () => [
      {
        id: 1,
        kind: 'headphones',
        position: [-1.3, 0.9, 0.3],
        velocity: [0.36, -0.24, 0.2],
        rotSpeed: [0.28, 0.52, 0.16],
        scale: 1.05,
      },
      {
        id: 2,
        kind: 'parcel',
        position: [1.3, 0.8, -0.2],
        velocity: [-0.32, 0.28, -0.22],
        rotSpeed: [0.22, 0.45, 0.18],
        scale: 0.9,
      },
      {
        id: 3,
        kind: 'smartphone',
        position: [1.0, -1.0, 0.4],
        velocity: [-0.3, 0.34, 0.26],
        rotSpeed: [0.35, 0.42, 0.24],
        scale: 0.98,
      },
      {
        id: 4,
        kind: 'tumbler',
        position: [-1.2, -0.95, -0.5],
        velocity: [0.34, 0.28, -0.24],
        rotSpeed: [0.26, 0.48, 0.22],
        scale: 0.95,
      },
      {
        id: 5,
        kind: 'smartwatch',
        position: [0.0, 0.05, -0.7],
        velocity: [-0.26, -0.32, 0.28],
        rotSpeed: [0.3, 0.5, 0.2],
        scale: 1.0,
      },
    ],
    []
  )

  return (
    <>
      <ambientLight intensity={0.95} />
      <directionalLight position={[5, 8, 6]} intensity={1.9} color="#fff7ed" />
      <directionalLight position={[-6, -4, 4]} intensity={1.0} color="#dbeafe" />
      <pointLight position={[0, 3, 4]} intensity={1.3} color="#ffffff" />

      <StudioDust count={isMobile ? 55 : 130} />
      {products.slice(0, isMobile ? 4 : 5).map((spec) => (
        <FreeRoamingProduct key={spec.id} spec={spec} />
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
        <StudioProductsScene isMobile={isMobile} />
      </Canvas>
    </div>
  )
}
