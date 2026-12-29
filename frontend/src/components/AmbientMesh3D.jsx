import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import WebGLErrorBoundary, { useWebGLSupport } from './WebGLErrorBoundary';

const SENTIMENT_TINT = {
  positive: '#10B981',
  negative: '#F43F5E',
  neutral: '#06B6D4',
};

function FloatingWaveGrid({ sentiment = 'neutral', reducedMotion = false }) {
  const pointsRef = useRef(null);
  const matRef = useRef(null);
  const targetColor = useMemo(() => new THREE.Color(SENTIMENT_TINT.neutral), []);

  const { geometry, basePositions } = useMemo(() => {
    const cols = 42;
    const rows = 24;
    const count = cols * rows;
    const positions = new Float32Array(count * 3);
    const base = new Float32Array(count * 2);
    let ptr = 0;
    let bPtr = 0;
    for (let x = 0; x < cols; x += 1) {
      for (let z = 0; z < rows; z += 1) {
        const px = (x - cols / 2) * 0.78;
        const pz = (z - rows / 2) * 0.72;
        positions[ptr] = px;
        positions[ptr + 1] = -2.8;
        positions[ptr + 2] = pz;
        base[bPtr] = px;
        base[bPtr + 1] = pz;
        ptr += 3;
        bPtr += 2;
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return { geometry: geo, basePositions: base };
  }, []);

  useEffect(() => () => geometry.dispose(), [geometry]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();

    targetColor.set(SENTIMENT_TINT[sentiment] || SENTIMENT_TINT.neutral);
    if (matRef.current) {
      matRef.current.color.lerp(targetColor, dt * 1.8);
    }

    if (reducedMotion || !pointsRef.current) return;
    const attr = pointsRef.current.geometry.attributes.position;
    const arr = attr.array;
    const count = basePositions.length / 2;
    for (let i = 0; i < count; i += 1) {
      const px = basePositions[i * 2];
      const pz = basePositions[i * 2 + 1];
      arr[i * 3 + 1] =
        -2.6 + Math.sin(px * 0.28 + t * 0.55) * 0.36 + Math.cos(pz * 0.32 + t * 0.42) * 0.28;
    }
    attr.needsUpdate = true;
    pointsRef.current.rotation.y = Math.sin(t * 0.06) * 0.05;
  });

  return (
    <group>
      <points ref={pointsRef} geometry={geometry}>
        <pointsMaterial
          ref={matRef}
          size={0.07}
          color={SENTIMENT_TINT[sentiment] || SENTIMENT_TINT.neutral}
          transparent
          opacity={0.45}
          depthWrite={false}
        />
      </points>
      <gridHelper
        args={[38, 36, '#06B6D4', '#1E293B']}
        position={[0, -4.4, -2]}
        material-transparent
        material-opacity={0.14}
      />
    </group>
  );
}

export default function AmbientMesh3D({ dominantSentiment = 'neutral' }) {
  const supported = useWebGLSupport();
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const tintGlow =
    dominantSentiment === 'positive'
      ? 'radial-gradient(circle at 50% 10%, rgba(16,185,129,0.12), transparent 55%)'
      : dominantSentiment === 'negative'
        ? 'radial-gradient(circle at 50% 10%, rgba(244,63,94,0.12), transparent 55%)'
        : 'radial-gradient(circle at 50% 10%, rgba(6,182,212,0.12), transparent 55%)';

  if (!supported) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
        style={{ backgroundImage: tintGlow }}
      />
    );
  }

  return (
    <WebGLErrorBoundary
      fallback={
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
          style={{ backgroundImage: tintGlow }}
        />
      }
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-all duration-700"
        style={{ backgroundImage: tintGlow }}
      >
        <Canvas
          dpr={[1, 1.25]}
          camera={{ position: [0, 2.2, 10], fov: 46 }}
          gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
            });
          }}
        >
          <FloatingWaveGrid sentiment={dominantSentiment} reducedMotion={prefersReduced} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
