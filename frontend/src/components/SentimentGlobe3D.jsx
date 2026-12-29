import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import WebGLErrorBoundary, { useWebGLSupport } from './WebGLErrorBoundary';

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec2 uPointer;
  uniform float uAmp;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Multi-layered flowing acoustic silk ridges (EchoSight soundwave topography)
    float wave1 = sin(pos.x * 0.72 + uTime * 0.85) * cos(pos.y * 0.65 - uTime * 0.45);
    float wave2 = sin(pos.x * 1.48 - pos.y * 1.15 + uTime * 1.25) * 0.38;
    float wave3 = cos((pos.x * pos.x * 0.04 + pos.y * pos.y * 0.06) - uTime * 0.95) * 0.42;

    // Subtle pointer-reactive crest ripple
    vec2 ptrPos = uPointer * vec2(4.2, 2.2);
    float dist = length(pos.xy - ptrPos);
    float ripple = sin(dist * 2.6 - uTime * 2.8) * exp(-dist * 0.42) * 0.52;

    float elev = (wave1 * 0.65 + wave2 + wave3 + ripple) * uAmp;
    pos.z += elev;
    vElevation = elev;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPosRatio;
  uniform float uNegRatio;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    // Normalize height to 0..1
    float h = clamp((vElevation + 0.85) / 1.7, 0.0, 1.0);

    vec3 obsidian = vec3(0.035, 0.030, 0.026);
    vec3 bronze = vec3(0.42, 0.25, 0.11);
    vec3 gold = vec3(0.84, 0.66, 0.37);
    vec3 champagne = vec3(0.97, 0.86, 0.62);
    vec3 emerald = vec3(0.18, 0.83, 0.63);
    vec3 crimson = vec3(0.95, 0.25, 0.37);

    // Subtle horizontal sentiment glint driven by real dataset ratio
    float posBand = smoothstep(0.55, 0.92, vUv.x) * uPosRatio;
    float negBand = smoothstep(0.45, 0.08, vUv.x) * uNegRatio;

    vec3 base = mix(obsidian, bronze, smoothstep(0.18, 0.56, h));
    base = mix(base, gold, smoothstep(0.52, 0.82, h));
    base = mix(base, champagne, smoothstep(0.78, 0.98, h) * 0.72);

    // Crest tinting with emerald (positive) and crimson (negative)
    base = mix(base, emerald, posBand * smoothstep(0.52, 0.9, h) * 0.58);
    base = mix(base, crimson, negBand * smoothstep(0.52, 0.9, h) * 0.55);

    // Whisper-fine topographic contour hairlines
    float contour = abs(fract(h * 13.0 - uTime * 0.045) - 0.5);
    float line = 1.0 - smoothstep(0.012, 0.034, contour);
    vec3 lineColor = mix(gold, champagne, h);
    base += lineColor * line * (0.14 + h * 0.26);

    // Smooth radial edge fade so terrain melts seamlessly into #0B0A09
    vec2 edge = abs(vUv - 0.5) * 2.0;
    float fadeX = 1.0 - smoothstep(0.38, 0.98, edge.x);
    float fadeY = 1.0 - smoothstep(0.35, 0.96, edge.y);
    float alpha = fadeX * fadeY * (0.26 + h * 0.52);

    gl_FragColor = vec4(base, alpha);
  }
`;

const WIRE_FRAG = /* glsl */ `
  uniform float uPosRatio;
  uniform float uNegRatio;
  varying float vElevation;
  varying vec2 vUv;

  void main() {
    float h = clamp((vElevation + 0.85) / 1.7, 0.0, 1.0);
    vec3 gold = vec3(0.95, 0.84, 0.58);
    vec3 emerald = vec3(0.18, 0.83, 0.63);
    vec3 crimson = vec3(0.95, 0.25, 0.37);

    vec3 col = mix(gold, emerald, smoothstep(0.62, 0.95, vUv.x) * uPosRatio * 0.65);
    col = mix(col, crimson, smoothstep(0.38, 0.05, vUv.x) * uNegRatio * 0.65);

    vec2 edge = abs(vUv - 0.5) * 2.0;
    float fade = (1.0 - smoothstep(0.3, 0.95, edge.x)) * (1.0 - smoothstep(0.28, 0.94, edge.y));
    gl_FragColor = vec4(col, fade * (0.045 + h * 0.135));
  }
`;

function LiquidGoldRibbon({
  positiveRatio = 0.56,
  neutralRatio = 0.24,
  negativeRatio = 0.2,
  compact = false,
  reducedMotion = false,
}) {
  const groupRef = useRef(null);
  const total = Math.max(0.001, positiveRatio + neutralRatio + negativeRatio);
  const posR = positiveRatio / total;
  const negR = negativeRatio / total;

  const uniformsMain = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uAmp: { value: compact ? 0.48 : 0.56 },
      uPosRatio: { value: posR },
      uNegRatio: { value: negR },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compact]
  );

  const uniformsWire = useMemo(
    () => ({
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uAmp: { value: compact ? 0.50 : 0.58 },
      uPosRatio: { value: posR },
      uNegRatio: { value: negR },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [compact]
  );

  const matMain = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        uniforms: uniformsMain,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    [uniformsMain]
  );

  const matWire = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: WIRE_FRAG,
        uniforms: uniformsWire,
        transparent: true,
        wireframe: true,
        depthWrite: false,
      }),
    [uniformsWire]
  );

  useEffect(() => {
    return () => {
      matMain.dispose();
      matWire.dispose();
    };
  }, [matMain, matWire]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!reducedMotion) {
      uniformsMain.uTime.value += dt * 0.62;
      uniformsWire.uTime.value += dt * 0.62;
    }

    uniformsMain.uPointer.value.lerp(state.pointer, dt * 3.0);
    uniformsWire.uPointer.value.lerp(state.pointer, dt * 3.0);

    uniformsMain.uPosRatio.value = THREE.MathUtils.lerp(uniformsMain.uPosRatio.value, posR, dt * 2.2);
    uniformsMain.uNegRatio.value = THREE.MathUtils.lerp(uniformsMain.uNegRatio.value, negR, dt * 2.2);
    uniformsWire.uPosRatio.value = uniformsMain.uPosRatio.value;
    uniformsWire.uNegRatio.value = uniformsMain.uNegRatio.value;

    if (groupRef.current) {
      const targetRz = reducedMotion ? -0.14 : -0.14 + state.pointer.x * 0.08;
      const targetRx = reducedMotion ? -1.12 : -1.12 - state.pointer.y * 0.07;
      groupRef.current.rotation.z = THREE.MathUtils.lerp(groupRef.current.rotation.z, targetRz, dt * 2.5);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, targetRx, dt * 2.5);
    }
  });

  const planeW = compact ? 11.5 : 17.5;
  const planeH = compact ? 5.6 : 8.5;
  const segX = compact ? 84 : 112;
  const segY = compact ? 40 : 54;

  return (
    <group ref={groupRef} position={[compact ? 0 : 0.55, compact ? -0.15 : -1.05, -0.2]} rotation={[-1.12, 0, -0.12]}>
      <mesh material={matMain}>
        <planeGeometry args={[planeW, planeH, segX, segY]} />
      </mesh>
      <mesh position={[0, 0, 0.06]} material={matWire}>
        <planeGeometry args={[planeW, planeH, Math.floor(segX * 0.45), Math.floor(segY * 0.45)]} />
      </mesh>
    </group>
  );
}

function RibbonFallback({ className }) {
  return (
    <div aria-hidden="true" className={`relative overflow-hidden ${className}`}>
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_65%,rgba(232,184,109,0.22),transparent_70%)]" />
      <div className="absolute inset-x-0 bottom-1/3 h-px bg-gradient-to-r from-transparent via-[#E8B86D]/50 to-transparent" />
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

  const fallback = <RibbonFallback className={className} />;
  if (!supported) return fallback;

  return (
    <WebGLErrorBoundary fallback={fallback}>
      <div className={`relative overflow-hidden ${className}`} aria-hidden="true">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, compact ? 1.8 : 2.3, compact ? 5.6 : 7.8], fov: 40 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            gl.domElement.addEventListener('webglcontextlost', (e) => {
              e.preventDefault();
            });
          }}
        >
          <LiquidGoldRibbon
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
