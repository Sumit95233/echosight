import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import WebGLErrorBoundary, { useWebGLSupport } from './WebGLErrorBoundary';

const PARTICLE_COUNT = 900;

function GoldenAstrolabe({
  positiveRatio = 0.56,
  neutralRatio = 0.24,
  negativeRatio = 0.2,
  compact = false,
  reducedMotion = false,
}) {
  const rootRef = useRef(null);
  const instancedRef = useRef(null);
  const ringRefs = useRef([]);
  const pulseRefs = useRef([]);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  // Sweeping Saturn-band galaxy disc + sparse outer celestial halo (900 instanced nodes)
  const particleMeta = useMemo(() => {
    const arr = new Array(PARTICLE_COUNT);
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const rand = ((Math.sin(i * 19.317 + 4.1) * 43758.5453) % 1 + 1) % 1;
      const rand2 = ((Math.sin(i * 73.13 + 1.7) * 29713.1234) % 1 + 1) % 1;
      const isBand = i < 620;

      if (isBand) {
        const theta = (i / 620) * Math.PI * 10 + rand * 0.6;
        const radius = 1.62 + rand * 1.48;
        const thickness = (rand2 - 0.5) * 0.34;
        // Tilt the galactic band slightly
        const tilt = 0.36;
        const x = Math.cos(theta) * radius;
        const z = Math.sin(theta) * radius;
        arr[i] = {
          bx: x,
          by: thickness * Math.cos(tilt) - z * Math.sin(tilt),
          bz: thickness * Math.sin(tilt) + z * Math.cos(tilt),
          phase: rand * Math.PI * 2,
          speed: 0.45 + rand2 * 0.75,
          size: 0.016 + rand2 * 0.024,
          bucket: (i * 23) % 100,
        };
      } else {
        const k = i - 620;
        const count = PARTICLE_COUNT - 620;
        const y = 1 - (k / Math.max(1, count - 1)) * 2;
        const rAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * k;
        const radius = 2.0 + rand * 0.8;
        arr[i] = {
          bx: Math.cos(theta) * rAtY * radius,
          by: y * radius,
          bz: Math.sin(theta) * rAtY * radius,
          phase: rand2 * Math.PI * 2,
          speed: 0.3 + rand * 0.5,
          size: 0.012 + rand * 0.018,
          bucket: (i * 31) % 100,
        };
      }
    }
    return arr;
  }, []);

  useEffect(() => {
    const mesh = instancedRef.current;
    if (!mesh) return;
    const total = Math.max(0.001, positiveRatio + neutralRatio + negativeRatio);
    const posCut = (positiveRatio / total) * 100;
    const neuCut = posCut + (neutralRatio / total) * 100;

    const cPos = new THREE.Color('#2DD4A0'); // Emerald-Sage
    const cNeu = new THREE.Color('#F5D799'); // Champagne Gold
    const cNeg = new THREE.Color('#F43F5E'); // Velvet Crimson

    for (let i = 0; i < PARTICLE_COUNT; i += 1) {
      const b = particleMeta[i].bucket;
      if (b < posCut) mesh.setColorAt(i, cPos);
      else if (b < neuCut) mesh.setColorAt(i, cNeu);
      else mesh.setColorAt(i, cNeg);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [particleMeta, positiveRatio, neutralRatio, negativeRatio]);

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

  // 4 brushed metallic astrolabe gyroscope rings (luxury watch tourbillon aesthetic)
  const rings = useMemo(
    () => [
      { radius: 1.48, tube: 0.024, color: '#F5D799', rx: 1.15, ry: 0.25, speed: 0.42 },
      { radius: 1.76, tube: 0.018, color: '#D9A05B', rx: 0.48, ry: -0.78, speed: -0.32 },
      { radius: 2.08, tube: 0.014, color: '#C87D32', rx: 1.52, ry: 0.92, speed: 0.24 },
      { radius: 2.4, tube: 0.01, color: '#2DD4A0', rx: 0.86, ry: -1.18, speed: -0.18 },
    ],
    []
  );

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    if (rootRef.current) {
      const targetY = reducedMotion ? 0 : state.pointer.x * 0.45;
      const targetX = reducedMotion ? 0 : -state.pointer.y * 0.28;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetY + (reducedMotion ? 0 : t * 0.12),
        dt * 3.4
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetX + (reducedMotion ? 0 : Math.sin(t * 0.26) * 0.08),
        dt * 3.4
      );
    }

    if (reducedMotion) return;

    ringRefs.current.forEach((ring, i) => {
      if (ring) {
        ring.rotation.z += rings[i].speed * dt;
        ring.rotation.x += rings[i].speed * 0.08 * dt;
      }
    });

    pulseRefs.current.forEach((pulse, i) => {
      if (!pulse) return;
      const cycle = ((t * 0.36 + i * 0.5) % 1 + 1) % 1;
      pulse.scale.setScalar(1.25 + cycle * 1.9);
      if (pulse.material) pulse.material.opacity = (1 - cycle) * 0.38;
    });

    const mesh = instancedRef.current;
    if (mesh) {
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const p = particleMeta[i];
        const wave = 1 + Math.sin(t * p.speed + p.phase) * 0.045;
        dummy.position.set(p.bx * wave, p.by * wave, p.bz * wave);
        const s = p.size * (0.85 + 0.28 * Math.sin(t * 1.4 + p.phase));
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });

  const scale = compact ? 0.96 : 1.05;

  return (
    <>
      <ambientLight intensity={0.4} color="#FFF7E4" />
      <hemisphereLight args={['#F5D799', '#1A130D', 0.8]} />
      <pointLight position={[5, 4, 5]} intensity={36} color="#F5D799" distance={20} />
      <pointLight position={[-5, -2, 4]} intensity={24} color="#C87D32" distance={18} />
      <pointLight position={[0, -4, 3]} intensity={18} color="#2DD4A0" distance={16} />

      <group ref={rootRef} scale={scale}>
        {/* Smoked-obsidian solid metallic core with warm gold rim */}
        <mesh>
          <sphereGeometry args={[0.92, 40, 32]} />
          <meshStandardMaterial
            color="#15110C"
            emissive="#854D0E"
            emissiveIntensity={0.34}
            metalness={0.92}
            roughness={0.22}
          />
        </mesh>

        {/* Precision equatorial meridian halo */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.06, 0.012, 16, 120]} />
          <meshBasicMaterial color="#F5D799" transparent opacity={0.75} toneMapped={false} />
        </mesh>

        {/* 4 interlocking brushed metallic gold astrolabe rings */}
        {rings.map((cfg, idx) => (
          <group key={cfg.radius} rotation={[cfg.rx, cfg.ry, 0]}>
            <mesh
              ref={(el) => {
                ringRefs.current[idx] = el;
              }}
            >
              <torusGeometry args={[cfg.radius, cfg.tube, 20, 140]} />
              <meshStandardMaterial
                color={cfg.color}
                emissive={cfg.color}
                emissiveIntensity={idx === 3 ? 0.5 : 0.28}
                metalness={0.92}
                roughness={0.18}
              />
              <mesh position={[cfg.radius, 0, 0]}>
                <sphereGeometry args={[0.056, 12, 12]} />
                <meshBasicMaterial color="#FFFBEB" toneMapped={false} />
              </mesh>
            </mesh>
          </group>
        ))}

        {/* 900 instanced sweeping galactic-band sentiment particles */}
        <instancedMesh ref={instancedRef} args={[null, null, PARTICLE_COUNT]}>
          <sphereGeometry args={[1, 6, 5]} />
          <meshBasicMaterial toneMapped={false} transparent opacity={0.9} />
        </instancedMesh>

        {/* Molten gold expanding pulse rings */}
        {[0, 1].map((idx) => (
          <mesh
            key={`pulse-${idx}`}
            rotation={[Math.PI / 2, 0, 0]}
            ref={(el) => {
              pulseRefs.current[idx] = el;
            }}
          >
            <ringGeometry args={[0.96, 1.0, 64]} />
            <meshBasicMaterial
              color="#E8B86D"
              side={THREE.DoubleSide}
              transparent
              opacity={0.3}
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
      <div className="h-44 w-44 rounded-full bg-gradient-to-tr from-[#E8B86D]/25 via-[#C87D32]/20 to-[#2DD4A0]/18 blur-2xl" />
      <div className="absolute h-36 w-36 rounded-full border border-[#E8B86D]/45" />
      <div className="absolute h-48 w-48 rounded-full border border-dashed border-[#F5D799]/30" />
    </div>
  );
}

export default function SentimentGlobe3D({
  positiveRatio = 0.56,
  neutralRatio = 0.24,
  negativeRatio = 0.2,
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
          <GoldenAstrolabe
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
