import React, { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useReducedMotionPref } from '../lib/utils'

/* -------------------------------------------------------------------------- */
/*  Object catalogue (28 real-life products)                                  */
/* -------------------------------------------------------------------------- */

const ALL_KINDS = [
  // original 8
  'headphones',
  'parcel',
  'smartphone',
  'tumbler',
  'smartwatch',
  'camera',
  'speaker',
  'laptop',
  // new 20
  'book',
  'mug',
  'backpack',
  'lamp',
  'chair',
  'keyboard',
  'mouse',
  'bottle',
  'sunglasses',
  'football',
  'guitar',
  'television',
  'clock',
  'umbrella',
  'lightbulb',
  'skateboard',
  'pencil',
  'gamepad',
  'plant',
  'sneaker',
] as const

type ProductKind = (typeof ALL_KINDS)[number]

/** Fisher-Yates shuffle (returns a new array). */
function shuffle<T>(input: readonly T[]): T[] {
  const arr = [...input]
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

/**
 * "Shuffle bag": every object appears once before any repeats,
 * so with 28 kinds the scene feels varied instead of random-repeating.
 */
let bag: ProductKind[] = []
function randomOtherKind(exclude?: ProductKind): ProductKind {
  if (bag.length === 0) bag = shuffle(ALL_KINDS)
  let next = bag.pop() as ProductKind
  if (next === exclude) {
    if (bag.length === 0) bag = shuffle(ALL_KINDS)
    const swap = bag.pop() as ProductKind
    bag.unshift(next)
    next = swap
  }
  return next
}

/* -------------------------------------------------------------------------- */
/*  Background dust                                                           */
/* -------------------------------------------------------------------------- */

function StudioDust({ count }: { count: number }) {
  const pointsRef = useRef<THREE.Points>(null)

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 18
      arr[i * 3 + 1] = (Math.random() - 0.5) * 10
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6
    }
    return arr
  }, [count])

  useFrame((state) => {
    if (!pointsRef.current) return
    pointsRef.current.rotation.y = state.clock.elapsedTime * 0.015
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#a1a1aa" transparent opacity={0.35} sizeAttenuation />
    </points>
  )
}

/* -------------------------------------------------------------------------- */
/*  ORIGINAL MODELS (unchanged)                                               */
/* -------------------------------------------------------------------------- */

function HeadphonesModel() {
  return (
    <group>
      <mesh position={[0, 0.15, 0]}>
        <torusGeometry args={[0.52, 0.065, 16, 40, Math.PI]} />
        <meshStandardMaterial color="#1f2937" roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[0, 0.14, 0]}>
        <torusGeometry args={[0.47, 0.04, 12, 32, Math.PI]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.55} />
      </mesh>
      {[-0.52, 0.52].map((x, idx) => (
        <group key={x} position={[x, -0.02, 0]} rotation={[0, 0, idx === 0 ? Math.PI / 2 : -Math.PI / 2]}>
          <mesh>
            <cylinderGeometry args={[0.25, 0.25, 0.14, 24]} />
            <meshStandardMaterial color="#27272a" roughness={0.25} metalness={0.7} />
          </mesh>
          <mesh position={[0, -0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.19, 0.06, 14, 28]} />
            <meshStandardMaterial color="#111113" roughness={0.85} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

function ParcelBoxModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[1.0, 0.78, 0.82]} />
        <meshStandardMaterial color="#c68b45" roughness={0.85} metalness={0.05} />
      </mesh>
      <mesh position={[0, 0.395, 0]}>
        <boxGeometry args={[1.01, 0.02, 0.18]} />
        <meshStandardMaterial color="#f5e6c8" roughness={0.4} transparent opacity={0.9} />
      </mesh>
      <mesh position={[0, 0.36, 0.415]}>
        <boxGeometry args={[0.22, 0.08, 0.01]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.35} />
      </mesh>
      <mesh position={[-0.2, 0.06, 0.416]}>
        <boxGeometry args={[0.38, 0.28, 0.01]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.7} />
      </mesh>
      <mesh position={[-0.2, 0.02, 0.424]}>
        <boxGeometry args={[0.28, 0.06, 0.005]} />
        <meshStandardMaterial color="#18181b" roughness={0.8} />
      </mesh>
    </group>
  )
}

function SmartphoneModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.56, 1.08, 0.07]} />
        <meshStandardMaterial color="#a1a1aa" roughness={0.2} metalness={0.88} />
      </mesh>
      <mesh position={[0, 0, 0.038]}>
        <boxGeometry args={[0.51, 1.02, 0.01]} />
        <meshPhysicalMaterial color="#0f172a" emissive="#1e3a8a" emissiveIntensity={0.45} roughness={0.08} clearcoat={1} />
      </mesh>
      <mesh position={[0.14, 0.36, -0.045]}>
        <boxGeometry args={[0.2, 0.22, 0.025]} />
        <meshStandardMaterial color="#27272a" roughness={0.3} metalness={0.7} />
      </mesh>
    </group>
  )
}

function TumblerModel() {
  return (
    <group>
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.3, 0.23, 0.92, 28]} />
        <meshStandardMaterial color="#0ea5e9" roughness={0.28} metalness={0.65} />
      </mesh>
      <mesh position={[0, 0.42, 0]}>
        <cylinderGeometry args={[0.305, 0.305, 0.06, 28]} />
        <meshStandardMaterial color="#e4e4e7" roughness={0.15} metalness={0.92} />
      </mesh>
      <mesh position={[0, 0.48, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.08, 28]} />
        <meshStandardMaterial color="#18181b" roughness={0.55} />
      </mesh>
    </group>
  )
}

function SmartwatchModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.34, 1.28, 0.08]} />
        <meshStandardMaterial color="#27272a" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[0.48, 0.56, 0.14]} />
        <meshStandardMaterial color="#d4d4d8" roughness={0.2} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0, 0.105]}>
        <boxGeometry args={[0.41, 0.49, 0.01]} />
        <meshPhysicalMaterial color="#09090b" emissive="#059669" emissiveIntensity={0.45} roughness={0.05} clearcoat={1} />
      </mesh>
      <mesh position={[0.26, 0.08, 0.03]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.045, 0.045, 0.05, 16]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.3} metalness={0.6} />
      </mesh>
    </group>
  )
}

function CameraModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.92, 0.58, 0.34]} />
        <meshStandardMaterial color="#18181b" roughness={0.45} metalness={0.4} />
      </mesh>
      <mesh position={[0, 0.32, 0]}>
        <boxGeometry args={[0.45, 0.12, 0.26]} />
        <meshStandardMaterial color="#d4d4d8" roughness={0.25} metalness={0.8} />
      </mesh>
      <mesh position={[0.06, -0.02, 0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.24, 0.26, 0.36, 28]} />
        <meshStandardMaterial color="#27272a" roughness={0.25} metalness={0.75} />
      </mesh>
      <mesh position={[0.06, -0.02, 0.51]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.19, 0.19, 0.02, 24]} />
        <meshPhysicalMaterial color="#1d4ed8" roughness={0.05} metalness={0.2} clearcoat={1} />
      </mesh>
      <mesh position={[-0.3, 0.32, 0.06]}>
        <cylinderGeometry args={[0.055, 0.055, 0.05, 16]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.3} />
      </mesh>
    </group>
  )
}

function SpeakerModel() {
  return (
    <group rotation={[0, 0, Math.PI / 3]}>
      <mesh>
        <cylinderGeometry args={[0.3, 0.3, 1.05, 28]} />
        <meshStandardMaterial color="#27272a" roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.54, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.04, 24]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.3} metalness={0.6} />
      </mesh>
      <mesh position={[0, -0.54, 0]}>
        <cylinderGeometry args={[0.28, 0.28, 0.04, 24]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.3} metalness={0.6} />
      </mesh>
    </group>
  )
}

function LaptopModel() {
  return (
    <group>
      <mesh position={[0, -0.22, 0.2]} rotation={[0.12, 0, 0]}>
        <boxGeometry args={[1.15, 0.05, 0.78]} />
        <meshStandardMaterial color="#d4d4d8" roughness={0.2} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.16, -0.18]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[1.15, 0.74, 0.04]} />
        <meshStandardMaterial color="#a1a1aa" roughness={0.2} metalness={0.85} />
      </mesh>
      <mesh position={[0, 0.16, -0.155]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[1.06, 0.65, 0.01]} />
        <meshPhysicalMaterial color="#09090b" emissive="#ff4d00" emissiveIntensity={0.22} roughness={0.08} clearcoat={1} />
      </mesh>
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/*  NEW MODELS (20)                                                           */
/* -------------------------------------------------------------------------- */

function BookModel() {
  return (
    <group rotation={[0.2, 0, 0.12]}>
      {/* cover */}
      <mesh>
        <boxGeometry args={[0.72, 0.98, 0.18]} />
        <meshStandardMaterial color="#1e3a8a" roughness={0.6} />
      </mesh>
      {/* pages (visible on the right edge) */}
      <mesh position={[0.02, 0, 0.0]}>
        <boxGeometry args={[0.7, 0.94, 0.15]} />
        <meshStandardMaterial color="#f5f5f4" roughness={0.9} />
      </mesh>
      {/* front cover plate */}
      <mesh position={[-0.01, 0, 0.095]}>
        <boxGeometry args={[0.72, 0.98, 0.02]} />
        <meshStandardMaterial color="#1e40af" roughness={0.5} />
      </mesh>
      {/* title block */}
      <mesh position={[0, 0.22, 0.108]}>
        <boxGeometry args={[0.46, 0.1, 0.005]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.02, 0.108]}>
        <boxGeometry args={[0.36, 0.04, 0.005]} />
        <meshStandardMaterial color="#e4e4e7" roughness={0.5} />
      </mesh>
      {/* ribbon bookmark */}
      <mesh position={[0.2, -0.54, 0]}>
        <boxGeometry args={[0.05, 0.18, 0.02]} />
        <meshStandardMaterial color="#ef4444" roughness={0.6} />
      </mesh>
    </group>
  )
}

function MugModel() {
  return (
    <group rotation={[0.35, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.36, 0.32, 0.7, 32]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.25} metalness={0.05} />
      </mesh>
      {/* coffee surface */}
      <mesh position={[0, 0.33, 0]}>
        <cylinderGeometry args={[0.31, 0.31, 0.03, 32]} />
        <meshStandardMaterial color="#451a03" roughness={0.3} />
      </mesh>
      {/* handle */}
      <mesh position={[0.4, 0, 0]}>
        <torusGeometry args={[0.2, 0.05, 12, 24]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.25} />
      </mesh>
      {/* brand stripe */}
      <mesh position={[0, -0.05, 0]}>
        <cylinderGeometry args={[0.352, 0.338, 0.1, 32]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.4} />
      </mesh>
    </group>
  )
}

function BackpackModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[0.78, 1.0, 0.38]} />
        <meshStandardMaterial color="#166534" roughness={0.85} />
      </mesh>
      {/* top flap */}
      <mesh position={[0, 0.46, 0.02]}>
        <boxGeometry args={[0.8, 0.14, 0.4]} />
        <meshStandardMaterial color="#14532d" roughness={0.85} />
      </mesh>
      {/* front pocket */}
      <mesh position={[0, -0.2, 0.22]}>
        <boxGeometry args={[0.58, 0.4, 0.12]} />
        <meshStandardMaterial color="#15803d" roughness={0.85} />
      </mesh>
      {/* zip */}
      <mesh position={[0, -0.02, 0.285]}>
        <boxGeometry args={[0.5, 0.02, 0.01]} />
        <meshStandardMaterial color="#e4e4e7" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* side straps */}
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, 0, -0.22]}>
          <boxGeometry args={[0.1, 0.85, 0.06]} />
          <meshStandardMaterial color="#0f172a" roughness={0.9} />
        </mesh>
      ))}
      {/* top handle */}
      <mesh position={[0, 0.62, 0]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.1, 0.025, 10, 20, Math.PI]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>
    </group>
  )
}

function LampModel() {
  return (
    <group rotation={[0, 0, -0.1]}>
      {/* base */}
      <mesh position={[0, -0.5, 0]}>
        <cylinderGeometry args={[0.28, 0.32, 0.06, 28]} />
        <meshStandardMaterial color="#27272a" roughness={0.4} metalness={0.6} />
      </mesh>
      {/* lower arm */}
      <mesh position={[0.08, -0.12, 0]} rotation={[0, 0, -0.2]}>
        <cylinderGeometry args={[0.025, 0.025, 0.8, 12]} />
        <meshStandardMaterial color="#d4d4d8" roughness={0.25} metalness={0.85} />
      </mesh>
      {/* upper arm */}
      <mesh position={[0.22, 0.38, 0]} rotation={[0, 0, 1.15]}>
        <cylinderGeometry args={[0.025, 0.025, 0.55, 12]} />
        <meshStandardMaterial color="#d4d4d8" roughness={0.25} metalness={0.85} />
      </mesh>
      {/* shade */}
      <mesh position={[0.5, 0.42, 0]} rotation={[0, 0, Math.PI]}>
        <cylinderGeometry args={[0.1, 0.3, 0.32, 28, 1, true]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.35} metalness={0.4} side={THREE.DoubleSide} />
      </mesh>
      {/* bulb */}
      <mesh position={[0.5, 0.3, 0]}>
        <sphereGeometry args={[0.1, 16, 16]} />
        <meshStandardMaterial color="#fef3c7" emissive="#fde68a" emissiveIntensity={1.2} />
      </mesh>
    </group>
  )
}

function ChairModel() {
  return (
    <group rotation={[0.1, 0, 0]}>
      {/* seat */}
      <mesh position={[0, -0.05, 0]}>
        <boxGeometry args={[0.72, 0.08, 0.72]} />
        <meshStandardMaterial color="#b45309" roughness={0.7} />
      </mesh>
      {/* backrest */}
      <mesh position={[0, 0.38, -0.32]}>
        <boxGeometry args={[0.72, 0.8, 0.07]} />
        <meshStandardMaterial color="#d97706" roughness={0.7} />
      </mesh>
      {/* legs */}
      {[
        [-0.31, -0.4, 0.31],
        [0.31, -0.4, 0.31],
        [-0.31, -0.4, -0.31],
        [0.31, -0.4, -0.31],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <boxGeometry args={[0.07, 0.72, 0.07]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
      ))}
    </group>
  )
}

function KeyboardModel() {
  const rows = 4
  const cols = 10
  return (
    <group rotation={[0.55, 0, 0]}>
      <mesh>
        <boxGeometry args={[1.35, 0.07, 0.5]} />
        <meshStandardMaterial color="#27272a" roughness={0.45} metalness={0.4} />
      </mesh>
      {Array.from({ length: rows }).map((_, r) =>
        Array.from({ length: cols }).map((__, c) => (
          <mesh key={`${r}-${c}`} position={[-0.58 + c * 0.129, 0.055, -0.17 + r * 0.115]}>
            <boxGeometry args={[0.1, 0.04, 0.09]} />
            <meshStandardMaterial color={r === 0 && c === 0 ? '#ff4d00' : '#e4e4e7'} roughness={0.5} />
          </mesh>
        ))
      )}
    </group>
  )
}

function MouseModel() {
  return (
    <group rotation={[0.5, 0.3, 0]}>
      <mesh scale={[0.6, 0.34, 0.95]}>
        <sphereGeometry args={[0.5, 28, 20]} />
        <meshStandardMaterial color="#e4e4e7" roughness={0.25} metalness={0.3} />
      </mesh>
      {/* button split */}
      <mesh position={[0, 0.16, -0.16]}>
        <boxGeometry args={[0.012, 0.01, 0.5]} />
        <meshStandardMaterial color="#27272a" />
      </mesh>
      {/* scroll wheel */}
      <mesh position={[0, 0.17, -0.16]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.04, 0.04, 0.05, 16]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.4} />
      </mesh>
    </group>
  )
}

function BottleModel() {
  return (
    <group rotation={[0, 0, -0.3]}>
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.24, 0.24, 0.8, 28]} />
        <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.55} roughness={0.05} transmission={0.2} />
      </mesh>
      {/* water level */}
      <mesh position={[0, -0.2, 0]}>
        <cylinderGeometry args={[0.225, 0.225, 0.56, 28]} />
        <meshStandardMaterial color="#0ea5e9" transparent opacity={0.6} roughness={0.15} />
      </mesh>
      {/* shoulder */}
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.1, 0.24, 0.2, 28]} />
        <meshPhysicalMaterial color="#38bdf8" transparent opacity={0.55} roughness={0.05} />
      </mesh>
      {/* neck + cap */}
      <mesh position={[0, 0.58, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.14, 20]} />
        <meshStandardMaterial color="#e4e4e7" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.69, 0]}>
        <cylinderGeometry args={[0.115, 0.115, 0.1, 20]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.4} />
      </mesh>
    </group>
  )
}

function SunglassesModel() {
  return (
    <group rotation={[0.2, 0, 0]}>
      {[-0.3, 0.3].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh>
            <boxGeometry args={[0.5, 0.36, 0.04]} />
            <meshStandardMaterial color="#111113" roughness={0.3} metalness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.025]}>
            <boxGeometry args={[0.42, 0.28, 0.01]} />
            <meshPhysicalMaterial color="#1e1b4b" roughness={0.03} metalness={0.5} clearcoat={1} emissive="#4c1d95" emissiveIntensity={0.25} />
          </mesh>
        </group>
      ))}
      {/* bridge */}
      <mesh position={[0, 0.07, 0]}>
        <boxGeometry args={[0.16, 0.05, 0.04]} />
        <meshStandardMaterial color="#111113" roughness={0.3} />
      </mesh>
      {/* arms */}
      {[-0.56, 0.56].map((x) => (
        <mesh key={x} position={[x, 0.06, -0.26]}>
          <boxGeometry args={[0.04, 0.05, 0.54]} />
          <meshStandardMaterial color="#111113" roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

function FootballModel() {
  return (
    <group>
      <mesh>
        <icosahedronGeometry args={[0.5, 2]} />
        <meshStandardMaterial color="#fafafa" roughness={0.45} />
      </mesh>
      <mesh>
        <icosahedronGeometry args={[0.505, 1]} />
        <meshStandardMaterial color="#18181b" roughness={0.6} wireframe />
      </mesh>
      {/* dark pentagon patches */}
      {[
        [0, 0.5, 0],
        [0, -0.5, 0],
        [0.5, 0.1, 0.1],
        [-0.5, 0.1, -0.1],
        [0.1, 0.05, 0.5],
        [-0.1, -0.05, -0.5],
      ].map((p, i) => (
        <mesh key={i} position={p as [number, number, number]}>
          <dodecahedronGeometry args={[0.13, 0]} />
          <meshStandardMaterial color="#18181b" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

function GuitarModel() {
  return (
    <group rotation={[0, 0, Math.PI / 5]}>
      {/* lower bout */}
      <mesh position={[0, -0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.14, 32]} />
        <meshStandardMaterial color="#b45309" roughness={0.35} />
      </mesh>
      {/* upper bout */}
      <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.26, 0.26, 0.14, 32]} />
        <meshStandardMaterial color="#b45309" roughness={0.35} />
      </mesh>
      {/* sound hole */}
      <mesh position={[0, -0.12, 0.075]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.09, 0.09, 0.01, 24]} />
        <meshStandardMaterial color="#09090b" />
      </mesh>
      {/* bridge */}
      <mesh position={[0, -0.4, 0.08]}>
        <boxGeometry args={[0.2, 0.04, 0.02]} />
        <meshStandardMaterial color="#27272a" />
      </mesh>
      {/* neck */}
      <mesh position={[0, 0.62, 0.0]}>
        <boxGeometry args={[0.1, 0.9, 0.05]} />
        <meshStandardMaterial color="#451a03" roughness={0.6} />
      </mesh>
      {/* headstock */}
      <mesh position={[0, 1.15, 0]}>
        <boxGeometry args={[0.16, 0.2, 0.05]} />
        <meshStandardMaterial color="#27272a" roughness={0.5} />
      </mesh>
      {/* strings */}
      {[-0.03, -0.01, 0.01, 0.03].map((x) => (
        <mesh key={x} position={[x, 0.3, 0.04]}>
          <boxGeometry args={[0.004, 1.5, 0.004]} />
          <meshStandardMaterial color="#e4e4e7" metalness={0.9} roughness={0.3} />
        </mesh>
      ))}
    </group>
  )
}

function TelevisionModel() {
  return (
    <group>
      <mesh>
        <boxGeometry args={[1.3, 0.78, 0.06]} />
        <meshStandardMaterial color="#18181b" roughness={0.4} metalness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <boxGeometry args={[1.22, 0.7, 0.01]} />
        <meshPhysicalMaterial color="#020617" emissive="#2563eb" emissiveIntensity={0.55} roughness={0.05} clearcoat={1} />
      </mesh>
      {/* accent bar on screen */}
      <mesh position={[-0.25, 0.1, 0.045]}>
        <boxGeometry args={[0.5, 0.06, 0.004]} />
        <meshStandardMaterial color="#ff4d00" emissive="#ff4d00" emissiveIntensity={0.6} />
      </mesh>
      {/* stand */}
      <mesh position={[0, -0.46, 0]}>
        <boxGeometry args={[0.06, 0.16, 0.06]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, -0.55, 0]}>
        <boxGeometry args={[0.5, 0.03, 0.22]} />
        <meshStandardMaterial color="#27272a" metalness={0.6} roughness={0.4} />
      </mesh>
    </group>
  )
}

function ClockModel() {
  return (
    <group rotation={[Math.PI / 2 - 0.35, 0, 0]}>
      <mesh>
        <cylinderGeometry args={[0.5, 0.5, 0.1, 40]} />
        <meshStandardMaterial color="#fafafa" roughness={0.4} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.5, 0.045, 14, 40]} />
        <meshStandardMaterial color="#18181b" roughness={0.35} metalness={0.5} />
      </mesh>
      {/* 12 hour ticks (lie on the face, which points along +Y here) */}
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i / 12) * Math.PI * 2
        return (
          <mesh key={i} position={[Math.sin(a) * 0.4, 0.056, Math.cos(a) * 0.4]} rotation={[0, a, 0]}>
            <boxGeometry args={[0.02, 0.01, i % 3 === 0 ? 0.1 : 0.05]} />
            <meshStandardMaterial color="#18181b" />
          </mesh>
        )
      })}
      {/* hands */}
      <mesh position={[0.08, 0.065, -0.06]} rotation={[0, -0.5, 0]}>
        <boxGeometry args={[0.03, 0.012, 0.3]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      <mesh position={[-0.02, 0.07, -0.16]} rotation={[0, 0.1, 0]}>
        <boxGeometry args={[0.018, 0.012, 0.4]} />
        <meshStandardMaterial color="#ff4d00" />
      </mesh>
      <mesh position={[0, 0.075, 0]}>
        <cylinderGeometry args={[0.035, 0.035, 0.02, 16]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
    </group>
  )
}

function UmbrellaModel() {
  return (
    <group rotation={[0, 0, 0.35]}>
      {/* canopy (half sphere) */}
      <mesh position={[0, 0.2, 0]}>
        <sphereGeometry args={[0.65, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#dc2626" roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {/* shaft */}
      <mesh position={[0, -0.18, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.95, 12]} />
        <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* tip */}
      <mesh position={[0, 0.88, 0]}>
        <coneGeometry args={[0.025, 0.1, 10]} />
        <meshStandardMaterial color="#27272a" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* hook handle */}
      <mesh position={[0.08, -0.65, 0]} rotation={[0, 0, Math.PI]}>
        <torusGeometry args={[0.08, 0.025, 10, 20, Math.PI]} />
        <meshStandardMaterial color="#27272a" roughness={0.5} />
      </mesh>
    </group>
  )
}

function LightbulbModel() {
  return (
    <group>
      <mesh position={[0, 0.15, 0]}>
        <sphereGeometry args={[0.35, 28, 28]} />
        <meshPhysicalMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={0.9} transparent opacity={0.9} roughness={0.05} />
      </mesh>
      <mesh position={[0, -0.22, 0]}>
        <cylinderGeometry args={[0.16, 0.12, 0.2, 20]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.3} />
      </mesh>
      {[-0.28, -0.34].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <torusGeometry args={[0.13, 0.018, 8, 20]} />
          <meshStandardMaterial color="#a1a1aa" metalness={0.85} roughness={0.35} />
        </mesh>
      ))}
      {/* filament */}
      <mesh position={[0, 0.12, 0]}>
        <torusGeometry args={[0.08, 0.008, 8, 20]} />
        <meshStandardMaterial color="#ff4d00" emissive="#ff4d00" emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0, -0.42, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 0.06, 12]} />
        <meshStandardMaterial color="#27272a" />
      </mesh>
    </group>
  )
}

function SkateboardModel() {
  return (
    <group rotation={[0.9, 0, 0.5]}>
      <mesh>
        <boxGeometry args={[1.3, 0.05, 0.34]} />
        <meshStandardMaterial color="#7c3aed" roughness={0.55} />
      </mesh>
      {/* kicktails */}
      {[-0.68, 0.68].map((x, i) => (
        <mesh key={x} position={[x, 0.035, 0]} rotation={[0, 0, i === 0 ? 0.35 : -0.35]}>
          <boxGeometry args={[0.2, 0.05, 0.34]} />
          <meshStandardMaterial color="#7c3aed" roughness={0.55} />
        </mesh>
      ))}
      {/* trucks + wheels */}
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, -0.07, 0]}>
          <mesh>
            <boxGeometry args={[0.06, 0.04, 0.26]} />
            <meshStandardMaterial color="#d4d4d8" metalness={0.8} roughness={0.3} />
          </mesh>
          {[-0.16, 0.16].map((z) => (
            <mesh key={z} position={[0, -0.02, z]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.07, 20]} />
              <meshStandardMaterial color="#ff4d00" roughness={0.5} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  )
}

function PencilModel() {
  return (
    <group rotation={[0, 0, Math.PI / 4]}>
      {/* body (hexagonal) */}
      <mesh>
        <cylinderGeometry args={[0.09, 0.09, 1.1, 6]} />
        <meshStandardMaterial color="#facc15" roughness={0.5} />
      </mesh>
      {/* wood tip */}
      <mesh position={[0, -0.64, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.09, 0.18, 6]} />
        <meshStandardMaterial color="#fcd9a8" roughness={0.8} />
      </mesh>
      {/* graphite */}
      <mesh position={[0, -0.74, 0]} rotation={[Math.PI, 0, 0]}>
        <coneGeometry args={[0.03, 0.06, 10]} />
        <meshStandardMaterial color="#27272a" roughness={0.4} />
      </mesh>
      {/* ferrule + eraser */}
      <mesh position={[0, 0.6, 0]}>
        <cylinderGeometry args={[0.095, 0.095, 0.1, 16]} />
        <meshStandardMaterial color="#d4d4d8" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.7, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.12, 16]} />
        <meshStandardMaterial color="#f472b6" roughness={0.8} />
      </mesh>
    </group>
  )
}

function GamepadModel() {
  return (
    <group rotation={[0.6, 0, 0]}>
      <mesh scale={[1, 0.3, 0.55]}>
        <sphereGeometry args={[0.5, 28, 20]} />
        <meshStandardMaterial color="#27272a" roughness={0.45} />
      </mesh>
      {/* grips */}
      {[-0.38, 0.38].map((x) => (
        <mesh key={x} position={[x, -0.05, -0.12]} scale={[0.5, 0.4, 1]}>
          <sphereGeometry args={[0.3, 20, 16]} />
          <meshStandardMaterial color="#27272a" roughness={0.45} />
        </mesh>
      ))}
      {/* d-pad */}
      <mesh position={[-0.25, 0.16, 0.0]}>
        <boxGeometry args={[0.16, 0.03, 0.05]} />
        <meshStandardMaterial color="#e4e4e7" />
      </mesh>
      <mesh position={[-0.25, 0.16, 0.0]}>
        <boxGeometry args={[0.05, 0.03, 0.16]} />
        <meshStandardMaterial color="#e4e4e7" />
      </mesh>
      {/* face buttons */}
      {[
        [0.25, 0.16, 0.08, '#ef4444'],
        [0.33, 0.16, 0.0, '#22c55e'],
        [0.17, 0.16, 0.0, '#3b82f6'],
        [0.25, 0.16, -0.08, '#facc15'],
      ].map((b, i) => (
        <mesh key={i} position={[b[0] as number, b[1] as number, b[2] as number]}>
          <cylinderGeometry args={[0.035, 0.035, 0.03, 14]} />
          <meshStandardMaterial color={b[3] as string} roughness={0.4} />
        </mesh>
      ))}
      {/* thumbsticks */}
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 0.15, -0.17]}>
          <cylinderGeometry args={[0.05, 0.05, 0.04, 16]} />
          <meshStandardMaterial color="#09090b" roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

function PlantModel() {
  return (
    <group>
      {/* pot */}
      <mesh position={[0, -0.35, 0]}>
        <cylinderGeometry args={[0.32, 0.24, 0.42, 24]} />
        <meshStandardMaterial color="#c2410c" roughness={0.85} />
      </mesh>
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.35, 0.35, 0.06, 24]} />
        <meshStandardMaterial color="#9a3412" roughness={0.85} />
      </mesh>
      {/* soil */}
      <mesh position={[0, -0.085, 0]}>
        <cylinderGeometry args={[0.29, 0.29, 0.02, 24]} />
        <meshStandardMaterial color="#292524" roughness={1} />
      </mesh>
      {/* leaves */}
      {[
        [0, 0.28, 0, 0, 0.0, 1],
        [0.18, 0.12, 0.05, 0, 0.0, -0.9],
        [-0.18, 0.14, 0.0, 0, 0.0, 0.9],
        [0.04, 0.12, 0.18, 0.9, 0.0, 0],
        [-0.04, 0.1, -0.18, -0.9, 0.0, 0],
      ].map((l, i) => (
        <mesh
          key={i}
          position={[l[0], l[1], l[2]]}
          rotation={[l[3], l[4], l[5]]}
          scale={[0.18, 0.5, 0.06]}
        >
          <sphereGeometry args={[0.5, 14, 12]} />
          <meshStandardMaterial color={i % 2 ? '#16a34a' : '#22c55e'} roughness={0.6} />
        </mesh>
      ))}
    </group>
  )
}

function SneakerModel() {
  return (
    <group rotation={[0, 0.3, 0]}>
      {/* sole */}
      <mesh position={[0, -0.22, 0]}>
        <boxGeometry args={[1.15, 0.12, 0.42]} />
        <meshStandardMaterial color="#fafafa" roughness={0.7} />
      </mesh>
      {/* heel / quarter */}
      <mesh position={[-0.3, 0.02, 0]}>
        <boxGeometry args={[0.5, 0.4, 0.38]} />
        <meshStandardMaterial color="#ef4444" roughness={0.6} />
      </mesh>
      {/* toe box */}
      <mesh position={[0.3, -0.07, 0]} scale={[1, 0.6, 0.8]}>
        <sphereGeometry args={[0.3, 20, 16]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      {/* vamp */}
      <mesh position={[0.05, -0.03, 0]}>
        <boxGeometry args={[0.45, 0.28, 0.36]} />
        <meshStandardMaterial color="#f8fafc" roughness={0.6} />
      </mesh>
      {/* swoosh-like stripe */}
      <mesh position={[0, 0.02, 0.19]} rotation={[0, 0, 0.35]}>
        <boxGeometry args={[0.5, 0.05, 0.01]} />
        <meshStandardMaterial color="#ff4d00" roughness={0.4} />
      </mesh>
      {/* laces */}
      {[-0.05, 0.08, 0.21].map((x) => (
        <mesh key={x} position={[x, 0.13, 0]}>
          <boxGeometry args={[0.03, 0.02, 0.26]} />
          <meshStandardMaterial color="#e4e4e7" />
        </mesh>
      ))}
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/*  Model registry                                                            */
/* -------------------------------------------------------------------------- */

const MODEL_MAP: Record<ProductKind, React.ComponentType> = {
  headphones: HeadphonesModel,
  parcel: ParcelBoxModel,
  smartphone: SmartphoneModel,
  tumbler: TumblerModel,
  smartwatch: SmartwatchModel,
  camera: CameraModel,
  speaker: SpeakerModel,
  laptop: LaptopModel,
  book: BookModel,
  mug: MugModel,
  backpack: BackpackModel,
  lamp: LampModel,
  chair: ChairModel,
  keyboard: KeyboardModel,
  mouse: MouseModel,
  bottle: BottleModel,
  sunglasses: SunglassesModel,
  football: FootballModel,
  guitar: GuitarModel,
  television: TelevisionModel,
  clock: ClockModel,
  umbrella: UmbrellaModel,
  lightbulb: LightbulbModel,
  skateboard: SkateboardModel,
  pencil: PencilModel,
  gamepad: GamepadModel,
  plant: PlantModel,
  sneaker: SneakerModel,
}

function ProductMesh({ kind }: { kind: ProductKind }) {
  const Model = MODEL_MAP[kind]
  return <Model />
}

/* -------------------------------------------------------------------------- */
/*  Roaming agent                                                             */
/* -------------------------------------------------------------------------- */

interface RoamingAgentProps {
  initialKind: ProductKind
  slotIndex: number
  onRequestNewKind: (slotIndex: number, prevKind: ProductKind) => ProductKind
}

function RoamingProductAgent({ initialKind, slotIndex, onRequestNewKind }: RoamingAgentProps) {
  const { viewport } = useThree()
  const groupRef = useRef<THREE.Group>(null)
  const [kind, setKind] = useState<ProductKind>(initialKind)

  const stateRef = useRef({
    initialized: false,
    phase: 'entering' as 'entering' | 'roaming' | 'vanishing',
    scale: 0.01,
    targetScale: 0.85 + (slotIndex % 3) * 0.1,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0.25 + (slotIndex % 3) * 0.12,
    ry: 0.4 + (slotIndex % 2) * 0.18,
    rz: 0.15,
  })

  const spawnAtEdge = (grp: THREE.Group, halfW: number, halfH: number, fromRandomInside = false) => {
    const s = stateRef.current
    const edge = Math.floor(Math.random() * 4) // 0=left, 1=right, 2=top, 3=bottom
    const speed = 0.75 + Math.random() * 0.65

    if (fromRandomInside) {
      grp.position.set(
        (Math.random() - 0.5) * halfW * 1.4,
        (Math.random() - 0.5) * halfH * 1.4,
        (Math.random() - 0.5) * 1.5
      )
      const angle = Math.random() * Math.PI * 2
      s.vx = Math.cos(angle) * speed
      s.vy = Math.sin(angle) * speed
    } else if (edge === 0) {
      grp.position.set(-halfW + 0.3, (Math.random() - 0.5) * halfH * 1.5, (Math.random() - 0.5) * 1.4)
      s.vx = speed
      s.vy = (Math.random() - 0.5) * speed * 0.9
    } else if (edge === 1) {
      grp.position.set(halfW - 0.3, (Math.random() - 0.5) * halfH * 1.5, (Math.random() - 0.5) * 1.4)
      s.vx = -speed
      s.vy = (Math.random() - 0.5) * speed * 0.9
    } else if (edge === 2) {
      grp.position.set((Math.random() - 0.5) * halfW * 1.5, halfH - 0.3, (Math.random() - 0.5) * 1.4)
      s.vx = (Math.random() - 0.5) * speed * 0.9
      s.vy = -speed
    } else {
      grp.position.set((Math.random() - 0.5) * halfW * 1.5, -halfH + 0.3, (Math.random() - 0.5) * 1.4)
      s.vx = (Math.random() - 0.5) * speed * 0.9
      s.vy = speed
    }

    s.vz = (Math.random() - 0.5) * 0.3
    s.scale = 0.02
    s.phase = 'entering'
  }

  useFrame((_, delta) => {
    const grp = groupRef.current
    if (!grp) return
    const dt = Math.min(delta, 0.05)
    const halfW = viewport.width / 2
    const halfH = viewport.height / 2
    const s = stateRef.current

    if (!s.initialized) {
      s.initialized = true
      spawnAtEdge(grp, halfW, halfH, true)
    }

    grp.position.x += s.vx * dt
    grp.position.y += s.vy * dt
    grp.position.z = THREE.MathUtils.clamp(grp.position.z + s.vz * dt, -1.6, 1.2)

    grp.rotation.x += s.rx * dt
    grp.rotation.y += s.ry * dt
    grp.rotation.z += s.rz * dt

    if (s.phase === 'entering') {
      s.scale = THREE.MathUtils.lerp(s.scale, s.targetScale, 0.08)
      if (Math.abs(s.scale - s.targetScale) < 0.03) {
        s.scale = s.targetScale
        s.phase = 'roaming'
      }
    } else if (s.phase === 'roaming') {
      const hitBorder = Math.abs(grp.position.x) >= halfW - 0.15 || Math.abs(grp.position.y) >= halfH - 0.15
      if (hitBorder) {
        s.phase = 'vanishing'
      }
    } else if (s.phase === 'vanishing') {
      s.scale = THREE.MathUtils.lerp(s.scale, 0, 0.14)
      if (s.scale < 0.04) {
        // Vanished: spawn a different real-life object from a screen border (never repeating on screen)
        setKind((prev) => onRequestNewKind(slotIndex, prev))
        spawnAtEdge(grp, halfW, halfH, false)
      }
    }

    grp.scale.setScalar(s.scale)
  })

  return (
    <group ref={groupRef}>
      <ProductMesh kind={kind} />
    </group>
  )
}

/* -------------------------------------------------------------------------- */
/*  Scene + export                                                            */
/* -------------------------------------------------------------------------- */

function FullScreenScene({ isMobile }: { isMobile: boolean }) {
  const slotCount = isMobile ? 4 : 6

  // Pick distinct starting objects so the first screen is already varied
  const startKinds = useMemo(() => shuffle(ALL_KINDS).slice(0, slotCount), [slotCount])
  const activeKindsRef = useRef<ProductKind[]>(startKinds)

  const handleRequestNewKind = (slotIndex: number, prevKind: ProductKind): ProductKind => {
    const inUse = new Set(activeKindsRef.current.filter((_, i) => i !== slotIndex))
    const available = ALL_KINDS.filter((k) => k !== prevKind && !inUse.has(k))
    const pool = available.length > 0 ? available : ALL_KINDS.filter((k) => !inUse.has(k))
    const next = pool[Math.floor(Math.random() * pool.length)] || randomOtherKind(prevKind)
    activeKindsRef.current[slotIndex] = next
    return next
  }

  return (
    <>
      <ambientLight intensity={0.95} />
      <directionalLight position={[6, 8, 6]} intensity={1.85} color="#fff7ed" />
      <directionalLight position={[-6, -4, 4]} intensity={0.95} color="#dbeafe" />
      <pointLight position={[0, 3, 4]} intensity={1.2} color="#ffffff" />

      <StudioDust count={isMobile ? 55 : 140} />
      {startKinds.map((kind, idx) => (
        <RoamingProductAgent
          key={idx}
          slotIndex={idx}
          initialKind={kind}
          onRequestNewKind={handleRequestNewKind}
        />
      ))}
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
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas camera={{ position: [0, 0, 6.2], fov: 50 }} dpr={[1, 1.5]} gl={{ antialias: true, alpha: true }}>
        <FullScreenScene isMobile={isMobile} />
      </Canvas>
    </div>
  )
}
