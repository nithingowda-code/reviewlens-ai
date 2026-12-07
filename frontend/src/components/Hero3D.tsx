import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { Float, Sparkles } from '@react-three/drei'
import * as THREE from 'three'
import { useReducedMotionPref } from '../lib/utils'

function NeuralCloud({ count }: { count: number }) {
  const pointsRef = useRef<THREE.Points>(null)

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 12
      arr[i * 3 + 1] = (Math.random() - 0.5) * 7
      arr[i * 3 + 2] = (Math.random() - 0.5) * 6
    }
    return arr
  }, [count])

  useFrame((state) => {
    if (!pointsRef.current) return
    const { x, y } = state.pointer
    pointsRef.current.rotation.y = THREE.MathUtils.lerp(
      pointsRef.current.rotation.y,
      x * 0.25 + state.clock.elapsedTime * 0.04,
      0.05
    )
    pointsRef.current.rotation.x = THREE.MathUtils.lerp(
      pointsRef.current.rotation.x,
      -y * 0.18,
      0.05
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
        opacity={0.75}
        sizeAttenuation
      />
    </points>
  )
}

function FloatingShapes() {
  const groupRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!groupRef.current) return
    const { x, y } = state.pointer
    groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, x * 0.4, 0.05)
    groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, y * 0.3, 0.05)
  })

  return (
    <group ref={groupRef}>
      {/* Floating Product Box 1 */}
      <Float speed={1.8} rotationIntensity={0.8} floatIntensity={1.2} position={[-2.7, 0.9, -0.5]}>
        <mesh>
          <boxGeometry args={[0.95, 0.95, 0.95]} />
          <meshStandardMaterial
            color="#8b5cf6"
            emissive="#4c1d95"
            emissiveIntensity={0.6}
            metalness={0.5}
            roughness={0.25}
            wireframe={false}
          />
        </mesh>
      </Float>

      {/* Floating Review Star / Octahedron */}
      <Float speed={2.2} rotationIntensity={1.1} floatIntensity={1.4} position={[2.8, 0.7, -0.3]}>
        <mesh>
          <octahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial
            color="#22d3ee"
            emissive="#0891b2"
            emissiveIntensity={0.7}
            metalness={0.6}
            roughness={0.2}
          />
        </mesh>
      </Float>

      {/* Floating Sentiment Torus */}
      <Float speed={1.5} rotationIntensity={0.9} floatIntensity={1.0} position={[2.1, -1.3, -1.0]}>
        <mesh>
          <torusGeometry args={[0.55, 0.16, 16, 48]} />
          <meshStandardMaterial
            color="#ec4899"
            emissive="#9d174d"
            emissiveIntensity={0.6}
            metalness={0.5}
            roughness={0.25}
          />
        </mesh>
      </Float>

      {/* Floating Wireframe Cube */}
      <Float speed={1.4} rotationIntensity={0.7} floatIntensity={0.9} position={[-2.2, -1.2, -1.2]}>
        <mesh>
          <icosahedronGeometry args={[0.62, 0]} />
          <meshStandardMaterial
            color="#38bdf8"
            wireframe
            emissive="#0284c7"
            emissiveIntensity={0.5}
          />
        </mesh>
      </Float>
    </group>
  )
}

export default function Hero3D() {
  const reduced = useReducedMotionPref()
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768
  const particleCount = isMobile ? 70 : 180

  if (reduced) {
    return null
  }

  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
      <Canvas
        camera={{ position: [0, 0, 5.5], fov: 55 }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true }}
      >
        <ambientLight intensity={0.65} />
        <pointLight position={[5, 5, 5]} intensity={1.8} color="#22d3ee" />
        <pointLight position={[-5, -4, 3]} intensity={1.4} color="#ec4899" />
        <NeuralCloud count={particleCount} />
        <FloatingShapes />
        <Sparkles count={isMobile ? 25 : 60} scale={9} size={1.8} speed={0.4} color="#a78bfa" />
      </Canvas>
    </div>
  )
}
