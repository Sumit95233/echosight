import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function getAccentHex(score) {
  if (score == null) return 0xc6ff00; // Signal Volt
  if (score >= 15) return 0x22f295; // Bioluminescent Mint
  if (score <= -15) return 0xff3b6b; // Signal Crimson
  return 0xfbbf24; // Solar Amber
}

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
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.z = variant === 'backdrop' ? 8.1 : 6.9;

    const ambient = new THREE.AmbientLight(0xfafaf9, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0xc6ff00, 22, 26);
    keyLight.position.set(4.5, 3.2, 5.5);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0xff5722, 16, 22);
    rimLight.position.set(-4.5, -2.5, 3.5);
    scene.add(rimLight);

    const fillLight = new THREE.PointLight(accentRef.current, 18, 22);
    fillLight.position.set(0, -3.2, 4.5);
    scene.add(fillLight);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Machined dark carbon-chrome faceted core
    const coreGeo = new THREE.IcosahedronGeometry(variant === 'backdrop' ? 1.48 : 1.08, 1);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x16161d,
      emissive: accentRef.current,
      emissiveIntensity: 0.48,
      metalness: 0.85,
      roughness: 0.22,
      flatShading: true,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    root.add(coreMesh);

    // 2. Electric Volt outer geodesic cage
    const wireGeo = new THREE.IcosahedronGeometry(variant === 'backdrop' ? 1.98 : 1.44, 1);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0xc6ff00,
      wireframe: true,
      transparent: true,
      opacity: variant === 'backdrop' ? 0.18 : 0.34,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    root.add(wireMesh);

    // 3. Precision gyroscope polarity rings (Mint, Volt, Coral/Crimson)
    const ringConfigs = [
      { radius: variant === 'backdrop' ? 2.5 : 1.82, tube: 0.017, color: 0x22f295, rx: 1.18, ry: 0.36, speed: 0.5 },
      { radius: variant === 'backdrop' ? 2.82 : 2.04, tube: 0.014, color: 0xc6ff00, rx: 0.52, ry: -0.78, speed: -0.36 },
      { radius: variant === 'backdrop' ? 3.12 : 2.26, tube: 0.012, color: 0xff5722, rx: 1.52, ry: 1.08, speed: 0.28 },
    ];
    const rings = ringConfigs.map((cfg) => {
      const rGeo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 12, 112);
      const rMat = new THREE.MeshBasicMaterial({
        color: cfg.color,
        transparent: true,
        opacity: variant === 'backdrop' ? 0.42 : 0.72,
      });
      const mesh = new THREE.Mesh(rGeo, rMat);
      mesh.rotation.x = cfg.rx;
      mesh.rotation.y = cfg.ry;
      root.add(mesh);
      return { mesh, speed: cfg.speed, geo: rGeo, mat: rMat };
    });

    // 4. Orbiting telemetry satellite nodes
    const nodeGeo = new THREE.OctahedronGeometry(0.068, 0);
    const nodeMats = [
      new THREE.MeshBasicMaterial({ color: 0x22f295 }),
      new THREE.MeshBasicMaterial({ color: 0xc6ff00 }),
      new THREE.MeshBasicMaterial({ color: 0xff3b6b }),
    ];
    rings.forEach((ring, i) => {
      const node = new THREE.Mesh(nodeGeo, nodeMats[i]);
      node.position.x = ringConfigs[i].radius;
      ring.mesh.add(node);
    });

    // 5. Signal constellation particles
    const particleCount = variant === 'backdrop' ? 260 : 150;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0xc6ff00),
      new THREE.Color(0x22f295),
      new THREE.Color(0xff5722),
      new THREE.Color(0xfafaf9),
    ];
    for (let i = 0; i < particleCount; i += 1) {
      const r = (variant === 'backdrop' ? 3.2 : 2.35) + Math.random() * 2.8;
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
      size: variant === 'backdrop' ? 0.044 : 0.038,
      vertexColors: true,
      transparent: true,
      opacity: 0.78,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    const pointer = { x: 0, y: 0 };
    const handlePointerMove = (e) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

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
      coreMat.emissive.lerp(targetColor, 0.045);
      fillLight.color.lerp(targetColor, 0.045);

      if (!prefersReduced) {
        coreMesh.rotation.y = elapsed * 0.34;
        coreMesh.rotation.x = Math.sin(elapsed * 0.24) * 0.22;
        coreMesh.scale.setScalar(1 + Math.sin(elapsed * 1.6) * 0.04);

        wireMesh.rotation.y = -elapsed * 0.19;
        wireMesh.rotation.z = elapsed * 0.11;

        rings.forEach((ring) => {
          ring.mesh.rotation.z += ring.speed * 0.013;
        });

        particles.rotation.y = elapsed * 0.045;
        particles.rotation.x = Math.sin(elapsed * 0.12) * 0.05;

        root.rotation.y += (pointer.x * 0.38 - root.rotation.y) * 0.055;
        root.rotation.x += (-pointer.y * 0.26 - root.rotation.x) * 0.055;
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
      <div aria-hidden="true" className={`relative overflow-hidden ${className}`}>
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-44 w-44 rounded-full bg-gradient-to-tr from-[#c6ff00]/30 via-[#22f295]/25 to-[#ff5722]/25 blur-2xl" />
          <div className="absolute h-36 w-36 rounded-full border border-[#c6ff00]/45" />
          <div className="absolute h-48 w-48 rounded-full border border-dashed border-white/20" />
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`} aria-hidden="true" />
  );
}
