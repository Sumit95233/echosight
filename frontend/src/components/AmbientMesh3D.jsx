import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import WebGLErrorBoundary, { useWebGLSupport } from './WebGLErrorBoundary';

const AMB_VERT = /* glsl */ `
  uniform float uTime;
  varying float vElev;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 p = position;
    float w = sin(p.x * 0.24 + uTime * 0.35) * cos(p.y * 0.22 - uTime * 0.24) * 1.15;
    w += sin(p.x * 0.55 - p.y * 0.38 + uTime * 0.45) * 0.35;
    p.z += w;
    vElev = w;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const AMB_FRAG = /* glsl */ `
  uniform vec3 uColor;
  varying float vElev;
  varying vec2 vUv;

  void main() {
    float h = clamp((vElev + 1.4) / 2.8, 0.0, 1.0);
    vec2 edge = abs(vUv - 0.5) * 2.0;
    float fade = (1.0 - smoothstep(0.3, 1.0, edge.x)) * (1.0 - smoothstep(0.25, 1.0, edge.y));
    gl_FragColor = vec4(uColor, fade * (0.04 + h * 0.13));
  }
`;

const TINTS = {
  positive: '#2DD4A0',
  negative: '#F43F5E',
  neutral: '#E8B86D',
};

function SilkHorizon({ sentiment = 'neutral', reducedMotion = false }) {
  const matRef = useRef(null);
  const target = useMemo(() => new THREE.Color(TINTS.neutral), []);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(TINTS.neutral) },
    }),
    []
  );

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: AMB_VERT,
        fragmentShader: AMB_FRAG,
        uniforms,
        transparent: true,
        wireframe: true,
        depthWrite: false,
      }),
    [uniforms]
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!reducedMotion) uniforms.uTime.value += dt * 0.85;
    target.set(TINTS[sentiment] || TINTS.neutral);
    uniforms.uColor.value.lerp(target, dt * 1.6);
  });

  return (
    <mesh position={[0, -3.6, -6]} rotation={[-1.18, 0, -0.06]} material={material} ref={matRef}>
      <planeGeometry args={[42, 22, 48, 22]} />
    </mesh>
  );
}

export default function AmbientMesh3D({ dominantSentiment = 'neutral' }) {
  const supported = useWebGLSupport();
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const tintGlow =
    dominantSentiment === 'positive'
      ? 'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(45,212,160,0.08), transparent 60%)'
      : dominantSentiment === 'negative'
        ? 'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(244,63,94,0.08), transparent 60%)'
        : 'radial-gradient(ellipse 65% 40% at 50% 0%, rgba(232,184,109,0.10), transparent 60%)';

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
          camera={{ position: [0, 2.0, 9.5], fov: 44 }}
          gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
            });
          }}
        >
          <SilkHorizon sentiment={dominantSentiment} reducedMotion={prefersReduced} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
