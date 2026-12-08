"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

interface VaultLoginSceneProps {
  unlocking?: boolean;
}

export function VaultLoginScene({ unlocking = false }: VaultLoginSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const unlockingRef = useRef(unlocking);

  useEffect(() => {
    unlockingRef.current = unlocking;
  }, [unlocking]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 768;
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05020c, 0.045);

    const getSize = () => ({
      w: container.clientWidth || window.innerWidth,
      h: container.clientHeight || window.innerHeight,
    });
    const { w: initW, h: initH } = getSize();

    const camera = new THREE.PerspectiveCamera(
      52,
      initW / Math.max(initH, 1),
      0.1,
      100
    );
    camera.position.set(0, 0, 12.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.setSize(initW, initH);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // Cinematic lighting
    const ambient = new THREE.AmbientLight(0x4c1d95, 1.3);
    scene.add(ambient);

    const keyLight = new THREE.PointLight(0xc084fc, 55, 45);
    keyLight.position.set(6, 5, 8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight(0x7c3aed, 60, 45);
    rimLight.position.set(-7, -4, 6);
    scene.add(rimLight);

    const backGlow = new THREE.PointLight(0xe879f9, 40, 35);
    backGlow.position.set(0, 2, -6);
    scene.add(backGlow);

    // Central Glass Vault Structure
    const vaultGroup = new THREE.Group();
    scene.add(vaultGroup);

    const glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xb794f4,
      metalness: 0.12,
      roughness: 0.14,
      transmission: 0.72,
      thickness: 1.4,
      ior: 1.5,
      transparent: true,
      opacity: 0.82,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });

    const wireMaterial = new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      wireframe: true,
      transparent: true,
      opacity: 0.16,
    });

    const coreKnot = new THREE.Mesh(
      new THREE.TorusKnotGeometry(2.35, 0.52, isMobile ? 96 : 160, 24),
      glassMaterial
    );
    vaultGroup.add(coreKnot);

    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(4.2, 0.06, 16, 100),
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0x9333ea,
        emissiveIntensity: 1.4,
        metalness: 0.8,
        roughness: 0.2,
      })
    );
    outerRing.rotation.x = Math.PI * 0.35;
    vaultGroup.add(outerRing);

    const wireShell = new THREE.Mesh(
      new THREE.IcosahedronGeometry(5.1, 1),
      wireMaterial
    );
    vaultGroup.add(wireShell);

    // Floating 3D Glass Shards
    const shardGeometries = [
      new THREE.OctahedronGeometry(0.55, 0),
      new THREE.TetrahedronGeometry(0.6, 0),
      new THREE.BoxGeometry(0.65, 0.95, 0.14),
    ];

    const shards: Array<{
      mesh: THREE.Mesh;
      basePos: THREE.Vector3;
      speed: number;
      phase: number;
      rotSpeed: THREE.Vector3;
    }> = [];

    const shardCount = isMobile ? 12 : 22;
    for (let i = 0; i < shardCount; i++) {
      const geo = shardGeometries[i % shardGeometries.length];
      const mesh = new THREE.Mesh(geo, glassMaterial);
      const angle = (i / shardCount) * Math.PI * 2;
      const radius = 5.4 + (i % 4) * 1.45;
      const y = ((i % 5) - 2) * 1.85;
      const z = -2.5 + ((i * 7) % 5) * 1.1;
      mesh.position.set(Math.cos(angle) * radius, y, z);
      mesh.scale.setScalar(0.65 + (i % 3) * 0.28);
      scene.add(mesh);
      shards.push({
        mesh,
        basePos: mesh.position.clone(),
        speed: 0.4 + (i % 5) * 0.12,
        phase: i * 0.7,
        rotSpeed: new THREE.Vector3(
          0.004 + (i % 3) * 0.002,
          0.005 + (i % 4) * 0.002,
          0.003
        ),
      });
    }

    // Animated Particles
    const particleCount = isMobile ? 480 : 950;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const cPurple = new THREE.Color(0xa855f7);
    const cOrchid = new THREE.Color(0xe879f9);
    const cWhite = new THREE.Color(0xf5f3ff);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 34;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 24;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28 - 2;

      const palette = i % 5 === 0 ? cWhite : i % 2 === 0 ? cPurple : cOrchid;
      colors[i * 3] = palette.r;
      colors[i * 3 + 1] = palette.g;
      colors[i * 3 + 2] = palette.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: isMobile ? 0.09 : 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Subtle pointer parallax
    const targetPointer = { x: 0, y: 0 };
    const currentPointer = { x: 0, y: 0 };

    const handlePointerMove = (e: PointerEvent) => {
      targetPointer.x = (e.clientX / window.innerWidth - 0.5) * 2;
      targetPointer.y = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const { w, h } = getSize();
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    const clock = new THREE.Clock();
    let animId = 0;
    let unlockProgress = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      currentPointer.x += (targetPointer.x - currentPointer.x) * 0.04;
      currentPointer.y += (targetPointer.y - currentPointer.y) * 0.04;

      if (unlockingRef.current) {
        unlockProgress = Math.min(1, unlockProgress + 0.025);
      }

      const speedBoost = 1 + unlockProgress * 4.5;
      coreKnot.rotation.x = elapsed * 0.22 * speedBoost;
      coreKnot.rotation.y = elapsed * 0.34 * speedBoost;
      outerRing.rotation.z = elapsed * 0.45 * speedBoost;
      outerRing.rotation.y = Math.sin(elapsed * 0.4) * 0.35;
      wireShell.rotation.y = -elapsed * 0.14 * speedBoost;
      wireShell.rotation.z = elapsed * 0.09;

      const vaultScale = 1 + unlockProgress * 1.85;
      vaultGroup.scale.setScalar(vaultScale);
      vaultGroup.position.x = currentPointer.x * 0.55;
      vaultGroup.position.y = currentPointer.y * 0.4;

      camera.position.z = 12.5 - unlockProgress * 5.2;
      camera.position.x = currentPointer.x * 0.8;
      camera.position.y = currentPointer.y * 0.5;
      camera.lookAt(0, 0, 0);

      for (const s of shards) {
        s.mesh.position.y =
          s.basePos.y + Math.sin(elapsed * s.speed + s.phase) * 0.55;
        s.mesh.rotation.x += s.rotSpeed.x * speedBoost;
        s.mesh.rotation.y += s.rotSpeed.y * speedBoost;
        s.mesh.rotation.z += s.rotSpeed.z;
      }

      particles.rotation.y = elapsed * 0.03 + currentPointer.x * 0.08;
      particles.rotation.x = currentPointer.y * 0.06;

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("resize", handleResize);
      particleGeo.dispose();
      particleMat.dispose();
      glassMaterial.dispose();
      wireMaterial.dispose();
      coreKnot.geometry.dispose();
      outerRing.geometry.dispose();
      wireShell.geometry.dispose();
      shardGeometries.forEach((g) => g.dispose());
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
