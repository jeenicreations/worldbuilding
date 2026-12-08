"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

export function PrivateWorldScene() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05020b, 0.038);

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth,
      h: container.clientHeight || window.innerHeight,
    });
    const { w: initW, h: initH } = getSize();

    const camera = new THREE.PerspectiveCamera(
      55,
      initW / Math.max(initH, 1),
      0.1,
      100
    );
    camera.position.set(0, 0.5, 14);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.4 : 1.8));
    renderer.setSize(initW, initH);
    container.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0x5b21b6, 1.1);
    scene.add(ambient);

    const purpleSpot = new THREE.PointLight(0xa855f7, 45, 50);
    purpleSpot.position.set(8, 6, 8);
    scene.add(purpleSpot);

    const orchidSpot = new THREE.PointLight(0xe879f9, 35, 45);
    orchidSpot.position.set(-8, -5, 6);
    scene.add(orchidSpot);

    // Floating holographic rings
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xc084fc,
      emissive: 0x7c3aed,
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.85,
      transparent: true,
      opacity: 0.45,
    });

    const ring1 = new THREE.Mesh(
      new THREE.TorusGeometry(6.5, 0.035, 12, 120),
      ringMat
    );
    ring1.rotation.x = Math.PI * 0.42;
    ring1.position.set(0, 0, -4);
    scene.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(8.8, 0.025, 12, 120),
      ringMat
    );
    ring2.rotation.y = Math.PI * 0.28;
    ring2.rotation.x = Math.PI * 0.25;
    ring2.position.set(0, 0, -6);
    scene.add(ring2);

    // Soft glass prisms
    const prismMat = new THREE.MeshPhysicalMaterial({
      color: 0x9333ea,
      roughness: 0.2,
      metalness: 0.1,
      transmission: 0.65,
      transparent: true,
      opacity: 0.55,
    });
    const prismGeo = new THREE.OctahedronGeometry(0.48, 0);
    const prisms: Array<{ mesh: THREE.Mesh; y0: number; phase: number }> = [];
    const count = isMobile ? 10 : 18;
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(prismGeo, prismMat);
      const angle = (i / count) * Math.PI * 2;
      const dist = 6 + (i % 3) * 2.5;
      const y0 = ((i % 5) - 2) * 2.2;
      m.position.set(Math.cos(angle) * dist, y0, -4 - (i % 4) * 1.8);
      scene.add(m);
      prisms.push({ mesh: m, y0, phase: i * 0.6 });
    }

    // Starlight cosmos particles
    const starCount = isMobile ? 380 : 750;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 42;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xd8b4fe,
      size: 0.075,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stars = new THREE.Points(starGeo, starMat);
    scene.add(stars);

    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 1.5;
      pointer.ty = -(e.clientY / window.innerHeight - 0.5) * 1.0;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    const onResize = () => {
      if (!container) return;
      const { w, h } = getSize();
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    let raf = 0;

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      pointer.x += (pointer.tx - pointer.x) * 0.03;
      pointer.y += (pointer.ty - pointer.y) * 0.03;

      ring1.rotation.z = t * 0.08;
      ring2.rotation.z = -t * 0.05;
      stars.rotation.y = t * 0.015 + pointer.x * 0.05;
      stars.rotation.x = pointer.y * 0.04;

      for (const p of prisms) {
        p.mesh.position.y = p.y0 + Math.sin(t * 0.6 + p.phase) * 0.5;
        p.mesh.rotation.x += 0.004;
        p.mesh.rotation.y += 0.006;
      }

      camera.position.x = pointer.x * 0.9;
      camera.position.y = 0.5 + pointer.y * 0.6;
      camera.lookAt(0, 0, -2);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", onResize);
      ring1.geometry.dispose();
      ring2.geometry.dispose();
      ringMat.dispose();
      prismGeo.dispose();
      prismMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
