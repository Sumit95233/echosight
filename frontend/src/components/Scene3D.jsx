import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function getAccentHex(score) {
  if (score == null) return 0x06b6d4; // Brand cyan
  if (score >= 15) return 0x10b981; // Emerald positive
  if (score <= -15) return 0xf43f5e; // Rose negative
  return 0xf59e0b; // Amber neutral
}

/**
 * Interactive, GPU-efficient Three.js 3D sentiment orb & orbital telemetry rings.
 * Automatically pauses when offscreen/hidden, disposes all WebGL resources on
 * unmount, respects prefers-reduced-motion, and degrades gracefully if WebGL is
 * unavailable (zero console errors).
 */
export default function Scene3D({
  sentimentScore = null,
  variant = 'orb',
  className = '',
}) {
  const containerRef = useRef(null);
  const accentRef = useRef(getAccentHex(sentimentScore));
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    accentRef.current = getAccentHex(sentimentScore);
  }, [sentimentScore]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;

    // Quick capability check before instantiating WebGLRenderer
    try {
      const probe = document.createElement('canvas');
      const ctx = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!ctx) {
        setWebglFailed(true);
        return undefined;
      }
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'low-power',
      });
    } catch {
      setWebglFailed(true);
      return undefined;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const width = Math.max(container.clientWidth || 320, 1);
    const height = Math.max(container.clientHeight || 260, 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.z = variant === 'backdrop' ? 7.9 : 6.75;

    // Lighting
    const ambient = new THREE.AmbientLight(0xcbd5e1, 0.55);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0x6366f1, 22, 24);
    keyLight.position.set(4, 3, 5);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(accentRef.current, 18, 22);
    fillLight.position.set(-4, -2.5, 4);
    scene.add(fillLight);

    // Master rotating group for parallax
    const root = new THREE.Group();
    scene.add(root);

    // 1. Inner pulsing solid icosahedron core
    const coreGeo = new THREE.IcosahedronGeometry(variant === 'backdrop' ? 1.55 : 1.15, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: accentRef.current,
      emissiveIntensity: 0.42,
      metalness: 0.65,
      roughness: 0.25,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);

    // 2. Outer translucent geodesic wireframe lattice
    const wireGeo = new THREE.IcosahedronGeometry(variant === 'backdrop' ? 2.05 : 1.52, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x818cf8,
      wireframe: true,
      transparent: true,
      opacity: variant === 'backdrop' ? 0.22 : 0.34,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    root.add(wireMesh);

    // 3. Three tilted polarity orbital rings (Positive Emerald, Neutral Amber, Accent Cyan)
    const ringConfigs = [
      { radius: variant === 'backdrop' ? 2.65 : 1.92, tube: 0.018, color: 0x10b981, rx: 1.15, ry: 0.35, speed: 0.45 },
      { radius: variant === 'backdrop' ? 2.95 : 2.12, tube: 0.014, color: 0x06b6d4, rx: 0.55, ry: -0.75, speed: -0.32 },
      { radius: variant === 'backdrop' ? 3.25 : 2.34, tube: 0.012, color: 0xf43f5e, rx: 1.48, ry: 1.05, speed: 0.25 },
    ];
    const rings = ringConfigs.map((cfg) => {
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 96);
      const rMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: variant === 'backdrop' ? 0.45 : 0.62,
      });
      const mesh = new THREE.Mesh(rGeo, rMat);
      mesh.rotation.x = cfg.rx;
      mesh.rotation.y = cfg.ry;
      root.add(mesh);
      return { mesh, speed: cfg.speed, geo: rGeo, mat: rMat };
    });

    // 4. Orbital sentiment nodes
    const nodeGeo = new THREE.SphereGeometry(0.055, 12, 12);
    const nodeMats = [
      new THREE.MeshBasicMaterial({ color: 0x10b981 }),
      new THREE.MeshBasicMaterial({ color: 0x06b6d4 }),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    ];
    rings.forEach((ring, i) => {
      const node = new THREE.Mesh(nodeGeo, nodeMats[i]);
      node.position.x = ringConfigs[i].radius;
      ring.mesh.add(node);
    });

    // 5. Floating particle field
    const particleCount = variant === 'backdrop' ? 260 : 140;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0x6366f1),
      new THREE.Color(0x06b6d4),
      new THREE.Color(0x10b981),
      new THREE.Color(0xe2e8f0),
    ];
    for (let i = 0; i < particleCount; i += 1) {
      const r = (variant === 'backdrop' ? 3.2 : 2.3) + Math.random() * 2.8;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      const col = palette[i % palette.length];
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const pMat = new THREE.PointsMaterial({
      size: variant === 'backdrop' ? 0.045 : 0.04,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // Mouse parallax
    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth || 320, 1);
      const h = Math.max(container.clientHeight || 260, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    resizeObserver?.observe(container);
    window.addEventListener('resize', handleResize);

    // Pause animation when tab hidden or offscreen
    let isVisible = true;
    const handleVisibility = () => {
      isVisible = !document.hidden;
    };
    document.addEventListener('visibilitychange', handleVisibility);

    let inViewport = true;
    const io =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            inViewport = entry ? entry.isIntersecting : true;
          })
        : null;
    io?.observe(container);

    const targetColor = new THREE.Color(accentRef.current);
    const clock = new THREE.Clock();
    let frameId = 0;

    const renderFrame = () => {
      const elapsed = clock.getElapsedTime();
      targetColor.setHex(accentRef.current);
      coreMat.emissive.lerp(targetColor, 0.04);
      fillLight.color.lerp(targetColor, 0.04);

      if (!prefersReduced) {
        coreMesh.rotation.y = elapsed * 0.28;
        coreMesh.rotation.x = Math.sin(elapsed * 0.22) * 0.2;
        const pulse = 1 + Math.sin(elapsed * 1.4) * 0.035;
        coreMesh.scale.setScalar(pulse);

        wireMesh.rotation.y = -elapsed * 0.16;
        wireMesh.rotation.z = elapsed * 0.09;

        rings.forEach((ring) => {
          ring.mesh.rotation.z += ring.speed * 0.012;
        });

        particles.rotation.y = elapsed * 0.04;
        particles.rotation.x = Math.sin(elapsed * 0.1) * 0.06;

        // Smooth pointer parallax easing
        root.rotation.y += (pointer.x * 0.35 - root.rotation.y) * 0.05;
        root.rotation.x += (-pointer.y * 0.25 - root.rotation.x) * 0.05;
      }

      renderer.render(scene, camera);
    };

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      if (isVisible && inViewport) {
        renderFrame();
      }
    };

    if (prefersReduced) {
      renderFrame();
    } else {
      animate();
    }

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObserver?.disconnect();
      io?.disconnect();

      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      nodeGeo.dispose();
      nodeMats.forEach((m) => m.dispose());
      rings.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [variant]);

  if (webglFailed) {
    return (
      <div
        aria-hidden="true"
        className={`relative overflow-hidden ${className}`}
      >
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-44 w-44 rounded-full bg-gradient-to-tr from-indigo-500/40 via-cyan-400/35 to-emerald-400/35 blur-2xl" />
          <div className="absolute h-36 w-36 rounded-full border border-cyan-400/40" />
          <div className="absolute h-48 w-48 rounded-full border border-indigo-400/25" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      aria-hidden="true"
    />
  );
}
