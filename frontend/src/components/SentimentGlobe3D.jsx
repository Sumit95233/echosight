import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import WebGLErrorBoundary, { useWebGLSupport } from './WebGLErrorBoundary';

const PARTICLE_COUNT = 900;

function CyberGlobeContent({
  positiveRatio = 0.54,
  neutralRatio = 0.24,
  negativeRatio = 0.22,
  compact = false,
  reducedMotion = false,
}) {
  const rootRef = useRef(null);
  const coreWireRef = useRef(null);
  const instancedRef = useRef(null);
  const ringRefs = useRef([]);
  const pulseRefs = useRef([]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Precompute Fibonacci-sphere shell + jitter metadata for 900 glowing particles
  const particleMeta = useMemo(() => {
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const arr = new Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const y = 1 - (i / (PARTICLE_COUNT - 1)) * 2;
      const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      const shell = i % 3 === 0 ? 1.56 : i % 3 === 1 ? 1.88 : 2.18;
      const jitter = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
      const radius = shell + (jitter - 0.5) * 0.26;
      const size = 0.017 + jitter * 0.022;
      arr[i] = {
        bx: Math.cos(theta) * rAtY * radius,
        by: y * radius,
        bz: Math.sin(theta) * rAtY * radius,
        phase: jitter * Math.PI * 2,
        speed: 0.4 + jitter * 0.85,
        size,
        bucket: (i * 17) % 100, // deterministic shuffle for sentiment coloring
      };
    }
    return arr;
  }, []);

  // Apply live sentiment colors onto the 900 instanced particles
  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    const total = Math.max(0.001, positiveRatio + neutralRatio + negativeRatio);
    const posCut = (positiveRatio / total) * 100;
    const neuCut = posCut + (neutralRatio / total) * 100;

    const cPos = new THREE.Color('#10B981'); // Emerald
    const cNeu = new THREE.Color('#06B6D4'); // Cyan
    const cNeg = new THREE.Color('#F43F5E'); // Rose

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const b = particleMeta[i].bucket;
      if (b < posCut) mesh.setColorAt(i, cPos);
      else if (b < neuCut) mesh.setColorAt(i, cNeu);
      else mesh.setColorAt(i, cNeg);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particleMeta, positiveRatio, neutralRatio, negativeRatio]);

  // Initial matrix placement (also covers reduced motion static render)
  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const p = particleMeta[i];
      dummy.position.set(p.bx, p.by, p.bz);
      dummy.scale.setScalar(p.size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [dummy, particleMeta]);

  const rings = useMemo(
    () => [
      { radius: 2.02, tube: 0.015, color: '#10B981', rotX: 1.18, rotY: 0.34, speed: 0.38 },
      { radius: 2.28, tube: 0.013, color: '#06B6D4', rotX: 0.56, rotY: -0.82, speed: -0.29 },
      { radius: 2.54, tube: 0.011, color: '#F43F5E', rotX: 1.48, rotY: 1.05, speed: 0.22 },
    ],
    []
  );

  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);

    if (rootRef.current) {
      const targetY = reducedMotion ? 0 : state.pointer.x * 0.42;
      const targetX = reducedMotion ? 0 : -state.pointer.y * 0.28;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetY + (reducedMotion ? 0 : t * 0.14),
        dt * 3.5
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetX + (reducedMotion ? 0 : Math.sin(t * 0.28) * 0.08),
        dt * 3.5
      );
    }

    if (reducedMotion) return;

    if (coreWireRef.current) {
      coreWireRef.current.rotation.y = -t * 0.18;
      coreWireRef.current.rotation.x = Math.sin(t * 0.24) * 0.14;
    }

    // Orbit 3 tilted glowing data rings
    ringRefs.current.forEach((ring, i) => {
      if (ring) ring.rotation.z += rings[i].speed * dt;
    });

    // Subtle expanding pulse rings rippling outward on a staggered loop
    pulseRefs.current.forEach((pulse, i) => {
      if (!pulse) return;
      const cycle = ((t * 0.42 + i * 0.333) % 1 + 1) % 1;
      const scale = 1.15 + cycle * 1.65;
      pulse.scale.setScalar(scale);
      if (pulse.material) {
        pulse.material.opacity = (1 - cycle) * 0.42;
      }
    });

    // Subtle wave breathing on 900 instanced sentiment nodes
    const mesh = instancedRef.current;
    if (mesh) {
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const p = particleMeta[i];
        const wave = 1 + Math.sin(t * p.speed + p.phase) * 0.055;
        dummy.position.set(p.bx * wave, p.by * wave, p.bz * wave);
        const s = p.size * (0.85 + 0.25 * Math.sin(t * 1.6 + p.phase));
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  const groupScale = compact ? 0.96 : 1.02;

  return (
    <>
      <ambientLight intensity={0.45} />
      <pointLight position={[5, 3, 5]} intensity={26} color="#06B6D4" distance={18} />
      <pointLight position={[-5, -3, 4]} intensity={22} color="#10B981" distance={18} />
      <pointLight position={[0, -4, -3]} intensity={14} color="#F43F5E" distance={16} />

      <group ref={rootRef} scale={groupScale}>
        {/* Inner deep obsidian translucent core */}
        <mesh>
          <sphereGeometry args={[1.08, 32, 24]} />
          <meshStandardMaterial
            color="#050816"
            emissive="#06B6D4"
            emissiveIntensity={0.22}
            metalness={0.7}
            roughness={0.28}
            transparent
            opacity={0.78}
          />
        </mesh>

        {/* Sleek rotating wireframe geodesic globe */}
        <mesh ref={coreWireRef}>
          <icosahedronGeometry args={[1.28, 2]} />
          <meshBasicMaterial color="#06B6D4" wireframe transparent opacity={0.34} />
        </mesh>

        {/* Outer delicate Emerald geodesic cage */}
        <mesh rotation={[0.4, 0.7, 0]}>
          <icosahedronGeometry args={[1.44, 1]} />
          <meshBasicMaterial color="#10B981" wireframe transparent opacity={0.14} />
        </mesh>

        {/* 900 glowing instanced sentiment particles */}
        <instancedMesh ref={instancedRef} args={[null, null, PARTICLE_COUNT]}>
          <sphereGeometry args={[1, 6, 5]} />
          <meshBasicMaterial toneMapped={false} transparent opacity={0.92} />
        </instancedMesh>

        {/* 3 tilted glowing orbital data rings with traveling satellite beacons */}
        {rings.map((cfg, idx) => (
          <group key={cfg.color} rotation={[cfg.rotX, cfg.rotY, 0]}>
            <mesh
              ref={(el) => {
                ringRefs.current[idx] = el;
              }}
            >
              <torusGeometry args={[cfg.radius, cfg.tube, 12, 128]} />
              <meshBasicMaterial color={cfg.color} transparent opacity={0.62} toneMapped={false} />
              <mesh position={[cfg.radius, 0, 0]}>
                <sphereGeometry args={[0.055, 10, 10]} />
                <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
              </mesh>
            </mesh>
          </group>
        ))}

        {/* Expanding 3D data pulse rings */}
        {[0, 1, 2].map((idx) => (
          <mesh
            key={`pulse-${idx}`}
            rotation={[Math.PI / 2, 0, 0]}
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
          >
            <ringGeometry args={[0.96, 1.0, 64]} />
            <meshBasicMaterial
              color={idx === 1 ? '#10B981' : '#06B6D4'}
              side={THREE.DoubleSide}
              transparent
              opacity={0.28}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>
    </>
  );
}

function GlobeFallback({ className }) {
  return (
    <div aria-hidden="true" className={`relative flex items-center justify-center overflow-hidden ${className}`}>
      <div className="h-44 w-44 rounded-full bg-gradient-to-tr from-[#10B981]/25 via-[#06B6D4]/20 to-[#F43F5E]/20 blur-2xl" />
      <div className="absolute h-36 w-36 rounded-full border border-[#06B6D4]/45" />
      <div className="absolute h-48 w-48 rounded-full border border-dashed border-[#10B981]/35" />
      <div className="absolute h-56 w-56 rounded-full border border-[#F43F5E]/20" />
    </div>
  );
}

export default function SentimentGlobe3D({
  positiveRatio = 0.54,
  neutralRatio = 0.24,
  negativeRatio = 0.22,
  compact = false,
  className = '',
}) {
  const supported = useWebGLSupport();
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const fallback = <GlobeFallback className={className} />;
  if (!supported) return fallback;

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div className={`relative overflow-hidden ${className}`} aria-hidden="true">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, compact ? 7.0 : 7.4], fov: 38 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
            });
          }}
        >
          <CyberGlobeContent
            positiveRatio={positiveRatio}
            neutralRatio={neutralRatio}
            negativeRatio={negativeRatio}
            compact={compact}
            reducedMotion={prefersReduced}
          />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
