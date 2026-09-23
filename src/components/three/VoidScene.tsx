import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Float } from "@react-three/drei";
import { useMemo, useRef } from "react";
import * as THREE from "three";

/**
 * Monochrome brutalist scene: museum-white forms suspended in a black void,
 * one blood-red accent light, slow orbiting camera.
 */

function useIsCoarse() {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

function Monolith({
  position,
  rotation,
  args,
}: {
  position: [number, number, number];
  rotation: [number, number, number];
  args: [number, number, number];
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = rotation[1] + t * 0.08;
    ref.current.position.y = position[1] + Math.sin(t * 0.5 + position[0]) * 0.12;
  });
  return (
    <mesh ref={ref} position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color="#e7e5e4" roughness={0.55} metalness={0.05} />
    </mesh>
  );
}

function Knot() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (!ref.current) return;
    ref.current.rotation.x += delta * 0.14;
    ref.current.rotation.y += delta * 0.2;
  });
  return (
    <Float speed={1.1} rotationIntensity={0.25} floatIntensity={0.6}>
      <mesh ref={ref} castShadow position={[0, 0.9, 0]} scale={0.82}>
        <torusKnotGeometry args={[1.05, 0.3, 180, 24]} />
        <meshStandardMaterial color="#f5f5f4" roughness={0.35} metalness={0.15} />
      </mesh>
    </Float>
  );
}

function RedShard() {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.z = t * 0.3;
    ref.current.rotation.x = t * 0.15;
  });
  return (
    <mesh ref={ref} position={[2.6, 1.15, -1.2]}>
      <octahedronGeometry args={[0.42, 0]} />
      <meshStandardMaterial
        color="#dc2626"
        emissive="#dc2626"
        emissiveIntensity={1.6}
        roughness={0.25}
      />
    </mesh>
  );
}

function WireGrid() {
  const grid = useMemo(() => {
    const g = new THREE.GridHelper(60, 60, "#dc2626", "#3f3f46");
    const mat = g.material as THREE.Material | THREE.Material[];
    const apply = (m: THREE.Material) => {
      m.transparent = true;
      m.opacity = 0.22;
    };
    if (Array.isArray(mat)) {
      mat.forEach(apply);
    } else {
      apply(mat);
    }
    return g;
  }, []);
  return <primitive object={grid} position={[0, -2.6, 0]} />;
}

function Dust({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 22;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 12;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }
    return arr;
  }, [count]);

  useFrame((state) => {
    if (ref.current) ref.current.rotation.y = state.clock.elapsedTime * 0.02;
  });

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} color="#e7e5e4" transparent opacity={0.5} sizeAttenuation />
    </points>
  );
}

function Rig({ interactive }: { interactive: boolean }) {
  const { camera, pointer } = useThree();
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const orbitX = Math.sin(t * 0.12) * 1.6;
    const orbitZ = 9.5 + Math.cos(t * 0.12) * 1.1;
    const px = interactive ? pointer.x * 1.1 : 0;
    const py = interactive ? pointer.y * 0.7 : 0;
    target.set(orbitX + px, 0.6 + py, orbitZ);
    camera.position.lerp(target, Math.min(1, delta * 1.4));
    camera.lookAt(0, 0, 0);
  });
  return null;
}

export default function VoidScene({ compact = false }: { compact?: boolean }) {
  const coarse = useIsCoarse();
  return (
    <Canvas
      dpr={[1, coarse ? 1.4 : 1.9]}
      camera={{ position: [0, 0.4, 9.5], fov: 42 }}
      gl={{ antialias: !coarse, powerPreference: "high-performance" }}
      style={{ touchAction: "pan-y" }}
    >
      <color attach="background" args={["#050505"]} />
      <fog attach="fog" args={["#050505", 8, 24]} />

      <ambientLight intensity={0.35} />
      <directionalLight position={[4, 6, 4]} intensity={2.1} color="#ffffff" />
      <pointLight position={[-5, -1, 2]} intensity={26} color="#dc2626" distance={16} />
      <spotLight position={[0, 8, 2]} angle={0.5} penumbra={1} intensity={40} color="#e7e5e4" />

      <Knot />
      <RedShard />
      <Monolith position={[-3.1, -0.6, -1.4]} rotation={[0, 0.4, 0]} args={[0.6, 2.6, 0.6]} />
      <Monolith position={[3.2, -1.1, -2.6]} rotation={[0, -0.7, 0]} args={[0.5, 1.6, 0.5]} />
      <Monolith position={[-1.4, 1.9, -3.4]} rotation={[0.3, 0.2, 0.5]} args={[1.4, 0.18, 1.4]} />
      <WireGrid />
      <Dust count={coarse ? 180 : 420} />

      <Rig interactive={!compact && !coarse} />
    </Canvas>
  );
}
