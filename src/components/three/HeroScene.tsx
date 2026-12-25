import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

const BLUE = "#2a56d6";
const TEAL = "#17a3a3";
const CYAN = "#6fdcf2";

function MedicalCross() {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.getElapsedTime();
    g.rotation.y = t * 0.45;
    g.rotation.x = Math.sin(t * 0.5) * 0.18;
    g.position.y = Math.sin(t * 0.9) * 0.12;
  });
  return (
    <group ref={ref}>
      {[
        [0.62, 1.9, 0.62],
        [1.9, 0.62, 0.62],
      ].map((size, i) => (
        <mesh key={i}>
          <boxGeometry args={size as [number, number, number]} />
          <meshPhysicalMaterial
            color="#ffffff"
            roughness={0.18}
            metalness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.1}
            emissive="#ffffff"
            emissiveIntensity={0.45}
          />
        </mesh>
      ))}
    </group>
  );
}

function HoloRings() {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    g.children.forEach((c, i) => {
      c.rotation.z += dt * (0.25 + i * 0.12) * (i % 2 ? -1 : 1);
    });
    g.rotation.y += dt * 0.08;
  });
  const rings: Array<{ r: number; tilt: [number, number, number]; color: string; tube: number }> = [
    { r: 1.75, tilt: [Math.PI / 2.2, 0, 0], color: CYAN, tube: 0.014 },
    { r: 2.05, tilt: [Math.PI / 3, 0.5, 0], color: TEAL, tube: 0.01 },
    { r: 2.4, tilt: [Math.PI / 1.7, -0.4, 0], color: BLUE, tube: 0.008 },
  ];
  return (
    <group ref={ref}>
      {rings.map((r) => (
        <mesh key={r.r} rotation={r.tilt}>
          <torusGeometry args={[r.r, r.tube, 12, 120]} />
          <meshBasicMaterial color={r.color} transparent opacity={0.75} />
        </mesh>
      ))}
    </group>
  );
}

function Helix({ position }: { position: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  const beads = useMemo(() => {
    const out: Array<{ p: [number, number, number]; c: string }> = [];
    const n = 22;
    for (let i = 0; i < n; i++) {
      const a = i * 0.55;
      const y = (i / (n - 1) - 0.5) * 3.4;
      out.push({ p: [Math.cos(a) * 0.36, y, Math.sin(a) * 0.36], c: BLUE });
      out.push({ p: [Math.cos(a + Math.PI) * 0.36, y, Math.sin(a + Math.PI) * 0.36], c: TEAL });
    }
    return out;
  }, []);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.6;
  });
  return (
    <group ref={ref} position={position} rotation={[0, 0, 0.25]}>
      {beads.map((b, i) => (
        <mesh key={i} position={b.p}>
          <sphereGeometry args={[0.065, 12, 12]} />
          <meshStandardMaterial color={b.c} roughness={0.3} emissive={b.c} emissiveIntensity={0.25} />
        </mesh>
      ))}
    </group>
  );
}

function Particles({ count }: { count: number }) {
  const ref = useRef<THREE.Points>(null);
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 2.4 + Math.random() * 2.6;
      const th = Math.random() * Math.PI * 2;
      const ph = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(ph) * Math.cos(th);
      arr[i * 3 + 1] = r * Math.cos(ph) * 0.8;
      arr[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) - 1;
    }
    return arr;
  }, [count]);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.03;
  });
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color={CYAN} size={0.05} transparent opacity={0.8} sizeAttenuation />
    </points>
  );
}

export default function HeroScene({ compact, active }: { compact: boolean; active: boolean }) {
  return (
    <Canvas
      dpr={compact ? 1 : [1, 1.6]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 0, compact ? 8.2 : 7], fov: 40 }}
      gl={{ antialias: !compact, alpha: true, powerPreference: "low-power" }}
      aria-hidden="true"
    >
      <ambientLight intensity={1.6} />
      <hemisphereLight args={["#ffffff", "#bfe9f5", 1.2]} />
      <directionalLight position={[4, 5, 6]} intensity={2.2} color="#dbeaff" />
      <pointLight position={[-4, -2, 3]} intensity={30} color={TEAL} />
      <pointLight position={[3, -3, 2]} intensity={20} color={BLUE} />
      <MedicalCross />
      <HoloRings />
      {!compact && <Helix position={[2.9, 0.2, -0.6]} />}
      <Helix position={compact ? [-2.2, 0, -1.4] : [-3, -0.3, -1.2]} />
      <Particles count={compact ? 90 : 220} />
    </Canvas>
  );
}
