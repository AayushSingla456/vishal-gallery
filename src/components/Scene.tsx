"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  Center,
  ContactShadows,
  Html,
  OrbitControls,
  useGLTF,
} from "@react-three/drei";
import { Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { Mode } from "./Viewer";
function Model({ src, mode }: { src: string; mode: Mode }) {
  const gltf = useGLTF(src, "/draco/");
  const root = useRef<THREE.Group>(null!);
  const progress = useRef({ t: 0 });
  const { scale, parts } = useMemo(() => {
    const scene = gltf.scene.clone(true);
    const size = new THREE.Box3()
      .setFromObject(scene)
      .getSize(new THREE.Vector3());
    const scale = 2.45 / Math.max(size.x, size.y, size.z, 0.01);
    const parts = scene.children.map((obj, i) => {
      const direction: Record<string, number[]> = {
        Seat: [0, 0.45, 0],
        Backrest: [0, 0.7, -0.45],
        Frame: [0, -0.35, 0],
        LeftArm: [-0.65, 0, 0],
        RightArm: [0.65, 0, 0],
      };
      const delta = new THREE.Vector3(
        ...(direction[obj.name] || [i % 2 ? 0.55 : -0.55, 0.2, 0]),
      ).divideScalar(scale);
      return { obj, start: obj.position.clone(), delta };
    });
    return { scale, parts };
  }, [gltf]);
  useEffect(() => {
    if (mode === "product") return;
    let cancel = false,
      dispose = () => {};
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancel) return;
        gsap.registerPlugin(ScrollTrigger);
        const tween = gsap.to(progress.current, {
          t: 1,
          ease: "none",
          scrollTrigger: {
            trigger: mode === "chair" ? ".chair-story" : ".room",
            start: mode === "chair" ? "top top" : "top bottom",
            end: mode === "chair" ? "bottom bottom" : "center center",
            scrub: 0.65,
          },
        });
        dispose = () => {
          tween.scrollTrigger?.kill();
          tween.kill();
        };
      },
    );
    return () => {
      cancel = true;
      dispose();
    };
  }, [mode]);
  useFrame(({ pointer, clock, camera }, dt) => {
    if (mode === "product" || !root.current) return;
    const t = progress.current.t;
    const spread =
      THREE.MathUtils.smoothstep(t, 0.15, 0.42) *
      (1 - THREE.MathUtils.smoothstep(t, 0.48, 0.68));
    if (mode === "chair") {
      root.current.rotation.y = THREE.MathUtils.damp(
        root.current.rotation.y,
        0.27 +
          pointer.x * 0.26 +
          Math.sin(clock.elapsedTime * 0.5) * 0.12 +
          t * 0.55,
        4,
        dt,
      );
      const zoom = THREE.MathUtils.smoothstep(t, 0.69, 1);
      camera.position.z = 5.8 - zoom * 3.5;
      camera.lookAt(0, zoom * 0.18, 0);
    }
    parts.forEach(({ obj, start, delta }, i) => {
      obj.position.copy(start);
      if (mode === "chair") obj.position.addScaledVector(delta, spread);
      else
        obj.position.y +=
          ((1 -
            THREE.MathUtils.smootherstep(
              t,
              (i / parts.length) * 0.55,
              (i / parts.length) * 0.55 + 0.45,
            )) *
            2) /
          scale;
    });
  });
  return (
    <group ref={root}>
      <Center>
        <group scale={scale}>
          {parts.map(({ obj }) => (
            <primitive key={obj.uuid} object={obj}>
              {mode === "chair" && (
                <Label name={obj.name} progress={progress} />
              )}
            </primitive>
          ))}
        </group>
      </Center>
    </group>
  );
}
function Label({
  name,
  progress,
}: {
  name: string;
  progress: { current: { t: number } };
}) {
  const label = useRef<HTMLSpanElement>(null);
  useFrame(() => {
    if (label.current)
      label.current.hidden =
        progress.current.t < 0.31 || progress.current.t > 0.56;
  });
  return (
    <Html center>
      <span
        hidden
        ref={label}
        className="bg-ivory p-1 text-xs whitespace-nowrap"
      >
        {name}
      </span>
    </Html>
  );
}
export default function Scene({ src, mode }: { src: string; mode: Mode }) {
  return (
    <div className="canvas">
      <Canvas
        dpr={[1, 1.35]}
        camera={{ position: [0, 0.28, 5.8], fov: 36 }}
        frameloop={mode === "product" ? "demand" : "always"}
        gl={{ antialias: true }}
      >
        <hemisphereLight
          intensity={1.7}
          color="#fff5e5"
          groundColor="#c1a68b"
        />
        <directionalLight position={[3, 5, 4]} intensity={2.2} />
        <Suspense fallback={<Html center>Loading…</Html>}>
          <Model src={src} mode={mode} />
          <ContactShadows
            frames={1}
            position={[0, -1.24, 0]}
            opacity={0.32}
            scale={6}
            blur={2.5}
            resolution={256}
          />
        </Suspense>
        {mode === "product" && (
          <OrbitControls
            makeDefault
            enablePan={false}
            minDistance={2}
            maxDistance={9}
          />
        )}
      </Canvas>
    </div>
  );
}
