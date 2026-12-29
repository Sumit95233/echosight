import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

function getMoodPalette(score) {
  if (score == null) {
    return {
      emissive: 0x7c3aed, // Iris Violet
      accentA: 0xa78bfa,
      accentB: 0xf472b6,
      accentC: 0x5eead4,
    };
  }
  if (score >= 15) {
    return {
      emissive: 0x10b981, // Refined Jade
      accentA: 0x34d399,
      accentB: 0x5eead4,
      accentC: 0xa78bfa,
    };
  }
  if (score <= -15) {
    return {
      emissive: 0xe11d48, // Coral Rose
      accentA: 0xfb7185,
      accentB: 0xfdba74,
      accentC: 0xa78bfa,
    };
  }
  return {
    emissive: 0xd97706, // Soft Champagne
    accentA: 0xfbbf24,
    accentB: 0xf9a8d4,
    accentC: 0x99f6e4,
  };
}

function createBokehTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.28, 'rgba(233, 213, 255, 0.85)');
  grad.addColorStop(0.65, 'rgba(167, 139, 250, 0.18)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function Scene3D({
  sentimentScore = null,
  variant = 'orb',
  className = '',
}) {
  const containerRef = useRef(null);
  const paletteRef = useRef(getMoodPalette(sentimentScore));
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    paletteRef.current = getMoodPalette(sentimentScore);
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

    const isBackdrop = variant === 'backdrop';
    const isAuth = variant === 'auth';

    const width = Math.max(container.clientWidth || 320, 1);
    const height = Math.max(container.clientHeight || 260, 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.z = isBackdrop ? 7.6 : isAuth ? 6.0 : 5.8;

    const ambient = new THREE.AmbientLight(0xf1f5f9, 0.52);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xe9d5ff, 0x0f172a, 0.75);
    scene.add(hemi);

    const lightA = new THREE.PointLight(paletteRef.current.accentA, 32, 24);
    lightA.position.set(3.8, 2.8, 4.4);
    scene.add(lightA);

    const lightB = new THREE.PointLight(paletteRef.current.accentB, 28, 24);
    lightB.position.set(-4.0, -2.0, 3.6);
    scene.add(lightB);

    const lightC = new THREE.PointLight(paletteRef.current.accentC, 24, 24);
    lightC.position.set(0.4, -3.2, 4.2);
    scene.add(lightC);

    const rimTop = new THREE.DirectionalLight(0xffffff, 1.1);
    rimTop.position.set(-1.5, 4.2, 2.4);
    scene.add(rimTop);

    const root = new THREE.Group();
    scene.add(root);

    // 1. Organic morphing liquid-iridescent glass sculpture
    const baseRadius = isBackdrop ? 1.56 : isAuth ? 1.38 : 1.24;
    const sphereGeo = new THREE.SphereGeometry(baseRadius, 56, 42);
    const posAttr = sphereGeo.attributes.position;
    const basePositions = new Float32Array(posAttr.array.length);
    basePositions.set(posAttr.array);

    const sphereMat = new THREE.MeshPhysicalMaterial({
      color: 0x16192c,
      emissive: paletteRef.current.emissive,
      emissiveIntensity: isBackdrop ? 0.34 : 0.42,
      metalness: 0.38,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      iridescence: 1.0,
      iridescenceIOR: 1.34,
      iridescenceThicknessRange: [140, 520],
      sheen: 0.65,
      sheenRoughness: 0.35,
      sheenColor: new THREE.Color(0xf9a8d4),
      transparent: true,
      opacity: isBackdrop ? 0.72 : 0.94,
    });
    const liquidOrb = new THREE.Mesh(sphereGeo, sphereMat);
    root.add(liquidOrb);

    // 2. Flowing delicate translucent silk ribbon arcs (never harsh wireframes)
    const ribbonConfigs = [
      {
        radius: baseRadius * 1.34,
        tube: 0.016,
        color: 0xe9d5ff,
        rx: 1.18,
        ry: 0.38,
        opacity: isBackdrop ? 0.18 : 0.32,
        speed: 0.16,
      },
      {
        radius: baseRadius * 1.52,
        tube: 0.011,
        color: 0x99f6e4,
        rx: 0.46,
        ry: -0.92,
        opacity: isBackdrop ? 0.14 : 0.24,
        speed: -0.11,
      },
    ];
    const ribbons = ribbonConfigs.map((cfg) => {
      const geo = new THREE.TorusGeometry(cfg.radius, cfg.tube, 18, 140);
      const mat = new THREE.MeshPhysicalMaterial({
        color: cfg.color,
        emissive: cfg.color,
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.2,
        transparent: true,
        opacity: cfg.opacity,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = cfg.rx;
      mesh.rotation.y = cfg.ry;
      root.add(mesh);
      return { mesh, geo, mat, speed: cfg.speed };
    });

    // 3. Soft glowing luminous bokeh pearl dust
    const bokehTexture = createBokehTexture();
    const particleCount = isBackdrop ? 110 : isAuth ? 90 : 65;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const dustPalette = [
      new THREE.Color(0xe9d5ff),
      new THREE.Color(0xf9a8d4),
      new THREE.Color(0x99f6e4),
      new THREE.Color(0xfed7aa),
    ];
    for (let i = 0; i < particleCount; i += 1) {
      const r = baseRadius * 1.48 + Math.random() * 2.15;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      pPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      pPositions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      pPositions[i * 3 + 2] = r * Math.cos(phi);
      const col = dustPalette[i % dustPalette.length];
      pColors[i * 3] = col.r;
      pColors[i * 3 + 1] = col.g;
      pColors[i * 3 + 2] = col.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
    const pMat = new THREE.PointsMaterial({
      size: isBackdrop ? 0.16 : 0.12,
      map: bokehTexture || undefined,
      vertexColors: true,
      transparent: true,
      opacity: isBackdrop ? 0.55 : 0.72,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(pGeo, pMat);
    scene.add(dust);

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

    const targetEmissive = new THREE.Color(paletteRef.current.emissive);
    const targetA = new THREE.Color(paletteRef.current.accentA);
    const targetB = new THREE.Color(paletteRef.current.accentB);
    const targetC = new THREE.Color(paletteRef.current.accentC);
    const clock = new THREE.Clock();
    let frameId = 0;

    const morphVertices = (t) => {
      const arr = posAttr.array;
      const len = arr.length;
      for (let i = 0; i < len; i += 3) {
        const bx = basePositions[i];
        const by = basePositions[i + 1];
        const bz = basePositions[i + 2];
        const wave =
          Math.sin(bx * 1.9 + t * 0.92) * 0.085 +
          Math.cos(by * 2.15 - t * 0.78) * 0.075 +
          Math.sin(bz * 1.7 + t * 0.65) * 0.068;
        const scale = 1 + wave;
        arr[i] = bx * scale;
        arr[i + 1] = by * scale;
        arr[i + 2] = bz * scale;
      }
      posAttr.needsUpdate = true;
      sphereGeo.computeVertexNormals();
    };

    const renderFrame = () => {
      const t = clock.getElapsedTime();
      const p = paletteRef.current;

      targetEmissive.setHex(p.emissive);
      targetA.setHex(p.accentA);
      targetB.setHex(p.accentB);
      targetC.setHex(p.accentC);

      sphereMat.emissive.lerp(targetEmissive, 0.04);
      lightA.color.lerp(targetA, 0.04);
      lightB.color.lerp(targetB, 0.04);
      lightC.color.lerp(targetC, 0.04);

      if (!prefersReduced) {
        morphVertices(t);

        lightA.position.set(Math.cos(t * 0.42) * 4.2, Math.sin(t * 0.34) * 2.8, 4.1);
        lightB.position.set(Math.cos(t * 0.31 + 2.2) * 4.0, Math.sin(t * 0.46 + 1.1) * 2.9, 3.6);
        lightC.position.set(Math.sin(t * 0.27) * 3.2, -Math.cos(t * 0.38) * 3.2, 4.4);

        liquidOrb.rotation.y = t * 0.14;
        liquidOrb.rotation.x = Math.sin(t * 0.22) * 0.18;

        ribbons.forEach((ribbon) => {
          ribbon.mesh.rotation.z += ribbon.speed * 0.012;
          ribbon.mesh.rotation.y += ribbon.speed * 0.004;
        });

        dust.rotation.y = t * 0.032;
        dust.rotation.x = Math.sin(t * 0.08) * 0.05;

        root.rotation.y += (pointer.x * 0.34 - root.rotation.y) * 0.045;
        root.rotation.x += (-pointer.y * 0.24 - root.rotation.x) * 0.045;
        root.position.y = Math.sin(t * 0.72) * 0.08;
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
      morphVertices(0.6);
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

      sphereGeo.dispose();
      sphereMat.dispose();
      ribbons.forEach((r) => {
        r.geo.dispose();
        r.mat.dispose();
      });
      pGeo.dispose();
      pMat.dispose();
      bokehTexture?.dispose();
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
          <div className="h-44 w-44 rounded-full bg-gradient-to-tr from-[#a78bfa]/40 via-[#f9a8d4]/30 to-[#5eead4]/30 blur-2xl" />
          <div className="absolute h-32 w-32 rounded-full bg-gradient-to-br from-white/25 via-[#c4b5fd]/20 to-transparent backdrop-blur-md" />
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className={`relative overflow-hidden ${className}`} aria-hidden="true" />
  );
}
