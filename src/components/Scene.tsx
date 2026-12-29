"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  Center,
  ContactShadows,
  OrbitControls,
  useGLTF,
  useProgress,
} from "@react-three/drei";
import { lazy, Suspense, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
const HeroSet = lazy(() => import("./HeroSet"));
import type { Mode } from "./Viewer";
type SceneProps = {
  src: string;
  mode: Mode;
  onReady?: (ready: boolean) => void;
};
function Model({ src, mode, onReady }: SceneProps) {
  const invalidate = useThree((state) => state.invalidate);
  const canvas = useThree((state) => state.gl.domElement);
  const started = useRef(false);
  useEffect(() => {
    if (mode !== "chair") return;
    const wake = () => invalidate();
    canvas.addEventListener("pointermove", wake);
    invalidate();
    return () => canvas.removeEventListener("pointermove", wake);
  }, [canvas, invalidate, mode]);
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
      if (src === "/sheen-chair-web.glb") {
        direction.SheenChair_fabric = [0, 0.63, 0];
        direction.SheenChair_label = direction.SheenChair_fabric;
        direction.SheenChair_metal = [0.55, -0.4, 0];
        direction.SheenChair_wood = [-0.45, -0.38, 0];
      }
      const delta = new THREE.Vector3(
        ...(direction[obj.name] || [i % 2 ? 0.55 : -0.55, 0.2, 0]),
      ).divideScalar(scale);
      const label =
        (
          {
            SheenChair_fabric: "Upholstery",
            SheenChair_metal: "Metal",
            SheenChair_wood: "Wood",
            SheenChair_label: "",
          } as Record<string, string>
        )[obj.name] ?? obj.name;
      const anchor = new THREE.Box3()
        .setFromObject(obj)
        .getCenter(new THREE.Vector3());
      obj.worldToLocal(anchor);
      return { obj, label, anchor, start: obj.position.clone(), delta };
    });
    return { scale, parts };
  }, [gltf, src]);
  useEffect(() => {
    if (mode === "product" || mode === "hero") return;
    let cancel = false,
      dispose = () => {};
    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ gsap }, { ScrollTrigger }]) => {
        if (cancel) return;
        gsap.registerPlugin(ScrollTrigger);
        const tween = gsap.to(progress.current, {
          t: 1,
          onUpdate: () => invalidate(),
          ease: "none",
          scrollTrigger: {
            trigger: mode === "chair" ? ".build" : ".room",
            start: "top bottom",
            end: mode === "chair" ? "bottom top" : "center center",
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
  }, [mode, invalidate]);
  useFrame(({ pointer, camera: baseCamera }, dt) => {
    const camera = baseCamera as THREE.PerspectiveCamera;
    if (mode === "product" || !root.current) return;
    const t = progress.current.t;
    const spread =
      THREE.MathUtils.smoothstep(t, 0.22, 0.47) *
      (1 - THREE.MathUtils.smoothstep(t, 0.55, 0.79));
    if (mode === "chair") {
      if (!started.current) {
        started.current = true;
        requestAnimationFrame(() => onReady?.(true));
      }
      const target = 0.27 + pointer.x * 0.26 + t * 0.55;
      root.current.rotation.y = THREE.MathUtils.damp(
        root.current.rotation.y,
        target,
        8,
        Math.min(dt, 0.05),
      );
      if (Math.abs(root.current.rotation.y - target) > 0.001) invalidate();
      const zoom = THREE.MathUtils.smoothstep(t, 0.69, 1);
      camera.position.z =
        (5.2 + spread * 1.15 - zoom * 2.4) / Math.min(1, camera.aspect);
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
    <>
      <group ref={root}>
        <Center>
          <group scale={scale}>
            {parts.map(({ obj, label, anchor }) => (
              <primitive key={obj.uuid} object={obj}>
                {mode === "chair" && label && (
                  <group position={anchor}>
                    <Label name={label} progress={progress} />
                  </group>
                )}
              </primitive>
            ))}
          </group>
        </Center>
      </group>
    </>
  );
}
function Label({
  name,
  progress,
}: {
  name: string;
  progress: { current: { t: number } };
}) {
  const marker = useRef<THREE.Group>(null!);
  const point = useMemo(() => new THREE.Vector3(), []);
  const canvas = useThree((state) => state.gl.domElement);
  const label = useRef<HTMLSpanElement | null>(null);
  useEffect(() => {
    const el = document.createElement("span");
    el.className =
      "absolute top-0 left-0 bg-ivory p-1 text-xs whitespace-nowrap pointer-events-none";
    el.hidden = true;
    el.textContent = name;
    canvas.closest(".canvas")?.append(el);
    label.current = el;
    return () => {
      el.remove();
      label.current = null;
    };
  }, [name, canvas]);
  useFrame(({ camera, size }) => {
    const el = label.current;
    if (!el) return;
    el.hidden = progress.current.t < 0.31 || progress.current.t > 0.61;
    if (el.hidden) return;
    marker.current.getWorldPosition(point).project(camera);
    el.style.transform =
      "translate(" +
      ((1 + point.x) * size.width) / 2 +
      "px," +
      ((1 - point.y) * size.height) / 2 +
      "px) translate(-50%,-50%)";
  });
  return <group ref={marker} />;
}
export default function Scene({ src, mode, onReady }: SceneProps) {
  // A download elsewhere on the page must not reconfigure the walkthrough canvas.
  const loading = useProgress(
    (state) => mode !== "hero" && mode !== "chair" && state.active,
  );
  const roomDpr = Math.max(
    0.58,
    Math.min(
      window.devicePixelRatio,
      1.3,
      Math.sqrt(900000 / (window.innerWidth * window.innerHeight)),
    ),
  );
  return (
    <div className="canvas" style={{ position: "relative" }}>
      {loading && (
        <span
          role="status"
          className="absolute inset-0 grid place-items-center pointer-events-none"
        >
          Loading 3D…
        </span>
      )}
      <Canvas
        shadows={mode === "hero" && matchMedia("(pointer:fine)").matches}
        resize={{ offsetSize: true }}
        dpr={
          mode === "hero"
            ? roomDpr
            : [1, matchMedia("(pointer:coarse)").matches ? 1 : 1.35]
        }
        camera={{ position: [0, 0.28, 5.8], fov: 36 }}
        frameloop={"demand"}
        gl={{ antialias: true }}
      >
        <hemisphereLight
          intensity={mode === "hero" ? 1.46 : 1.7}
          color="#fff5e5"
          groundColor="#c1a68b"
        />
        <directionalLight
          castShadow={mode === "hero"}
          shadow-mapSize={[1024, 1024]}
          shadow-normalBias={0.012}
          shadow-radius={4}
          shadow-camera-left={-3}
          shadow-camera-right={3}
          shadow-camera-bottom={-3}
          shadow-camera-top={3}
          position={[3, 5, 4]}
          intensity={mode === "hero" ? 2.05 : 2.2}
        />
        <directionalLight
          position={[-4, 3, -2]}
          intensity={mode === "hero" ? 1.36 : 2.4}
        />
        <Suspense fallback={null}>
          {mode === "hero" ? (
            <HeroSet src={src} />
          ) : (
            <>
              <Model src={src} mode={mode} onReady={onReady} />
              <ContactShadows
                frames={1}
                position={[
                  0,
                  src === "/sheen-chair-web.glb" ? -1.03 : -1.24,
                  0,
                ]}
                opacity={0.46}
                scale={6}
                blur={2.5}
                resolution={256}
              />
            </>
          )}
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
