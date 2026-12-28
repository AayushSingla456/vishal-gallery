"use client";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useTexture } from "@react-three/drei";
import { useEffect, useMemo, useRef } from "react";
import {
  Section,
  useUpholstery,
  sections,
  arcStep,
  radius as arcRadius,
} from "./Sectional";
import LivingRoom from "./LivingRoom";
import * as THREE from "three";

function Ground({ width, depth }: { width: number; depth: number }) {
  return (
    <mesh rotation-x={-Math.PI / 2} scale={[width, depth, 1]}>
      <planeGeometry />
      <shaderMaterial
        transparent
        depthWrite={false}
        vertexShader={`varying vec2 vUv;
 void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
        fragmentShader={`varying vec2 vUv;
 void main(){vec2 d=abs(vUv*2.-1.);
 float falloff=1.-smoothstep(.12,1.,length(d*d));
 gl_FragColor=vec4(.065,.032,.018,.62*falloff);}`}
      />
    </mesh>
  );
}

export default function HeroSet({ src }: { src: string }) {
  const [seat, top] = useGLTF(
    [src, "/models/coffee_table_round_01.glb"],
    "/draco/",
  );
  const [weave, normal] = useTexture([
    "/models/linen-Diffuse.jpg",
    "/models/linen-nor_gl.jpg",
  ]);
  const kit = useUpholstery(seat.scene, weave, normal);
  const table = useMemo(() => {
    const copy = top.scene.clone(true);
    copy.traverse((mesh) => {
      if (mesh instanceof THREE.Mesh)
        mesh.castShadow = mesh.receiveShadow = true;
    });
    return copy;
  }, [top]);
  const row = useRef<THREE.Group>(null!);
  const tableRig = useRef<THREE.Group>(null!);
  const invalidate = useThree((state) => state.invalidate);
  const stageRef = useRef<HTMLElement | null>(null);
  const canvas = useThree((state) => state.gl.domElement);

  const film = useRef({
    target: 0,
    position: 0,
    entered: 0,
    yaw: 0,
    pitch: 0,
    settled: false,
    slow: 0,
    active: false,
  });
  const input = useRef({ x: 0, y: 0, turn: 0, drag: false, reduced: false });
  useEffect(() => {
    const region = canvas.closest<HTMLElement>(".reel");
    if (!region) return;
    stageRef.current = region;
    const track = region.parentElement!;
    const shot = film.current;
    invalidate();
    function measure() {
      const range = track.offsetHeight - region!.offsetHeight;
      const target =
        range > 0
          ? THREE.MathUtils.clamp(
              -track.getBoundingClientRect().top / range,
              0,
              1,
            )
          : 0;
      if (target !== shot.target) {
        shot.target = target;
        invalidate();
      }
    }
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    measure();
    const state = input.current;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      state.reduced = media.matches;
      invalidate();
    };
    sync();
    let last = 0;
    function start(e: PointerEvent) {
      if (e.button !== 0) return;
      state.drag = true;
      invalidate();
      last = e.clientX;
      canvas.setPointerCapture(e.pointerId);
    }
    function move(e: PointerEvent) {
      invalidate();
      if (state.drag) {
        state.turn += (e.clientX - last) * 0.006;
        last = e.clientX;
      } else if (e.pointerType === "mouse" && !state.reduced) {
        const rect = region!.getBoundingClientRect();
        state.x = (2 * (e.clientX - rect.left)) / rect.width - 1;
        state.y = (2 * (e.clientY - rect.top)) / rect.height - 1;
      }
    }
    function end() {
      state.drag = false;
      invalidate();
    }
    function reset() {
      state.x = state.y = 0;
      invalidate();
    }
    const abort = new AbortController();
    const opts = { signal: abort.signal };
    window.addEventListener("scroll", measure, { passive: true, ...opts });
    region.addEventListener("pointermove", move, opts);
    region.addEventListener("pointerleave", reset, opts);
    canvas.addEventListener("pointerdown", start, opts);
    canvas.addEventListener("lostpointercapture", end, opts);
    media.addEventListener("change", sync, opts);
    return () => {
      observer.disconnect();
      abort.abort();
      region.removeAttribute("data-take");
      region.removeAttribute("data-hidden");
      for (const k of ["--push", "--fade", "--travel", "--lift"])
        region.style.removeProperty(k);
    };
  }, [canvas, invalidate]);

  useFrame(({ camera: baseCamera, gl, size, setDpr, viewport }, dt) => {
    const camera = baseCamera as THREE.PerspectiveCamera;
    const state = input.current;
    const shot = film.current;
    const { damp, smootherstep } = THREE.MathUtils;
    const tick = shot.active ? Math.min(dt, 0.055) : 1 / 60;
    // Calibrate only during assembly. Resizing the drawing buffer mid-orbit causes a hitch.
    if (
      !shot.settled &&
      !state.drag &&
      shot.target === 0 &&
      shot.active &&
      dt > 0.025 &&
      viewport.dpr > 0.76
    ) {
      if (++shot.slow > 12) {
        setDpr(Math.max(0.75, viewport.dpr - 0.15));
        shot.slow = 0;
      }
    } else shot.slow = Math.max(0, shot.slow - 1);
    shot.entered = state.reduced ? 1 : Math.min(1, shot.entered + tick / 2.6);
    shot.position = state.reduced
      ? 0
      : damp(shot.position, shot.target, 10, tick);
    const t = shot.position;
    const intro = state.reduced ? 0 : (1 - shot.entered) ** 3;
    const push = smootherstep(t, 0, 0.34);
    const detail = smootherstep(t, 0.25, 0.57);
    const exit = smootherstep(t, 0.63, 1);
    const orbit = smootherstep(t, 0, 1);
    const close = detail - exit;

    const late = state.reduced ? 0 : 1 - smootherstep(shot.entered, 0.15, 0.91);
    if (!shot.settled) {
      row.current.children.forEach((part, i) => {
        const index = sections[i];
        const lag = state.reduced
          ? 0
          : 1 -
            smootherstep(
              shot.entered,
              0.065 * Math.abs(index),
              0.59 + 0.1 * Math.abs(index),
            );
        const angle = index * arcStep;
        const spread = arcRadius + lag * 0.85;
        part.position.set(
          spread * Math.sin(angle),
          -0.44,
          arcRadius - 0.82 - spread * Math.cos(angle),
        );
        part.rotation.y = -angle * (1 - 0.38 * lag);
      });
      tableRig.current.position.set(0, -0.44, 0.85 + 1.8 * late);
      tableRig.current.rotation.y = 0.5 - 0.9 * late;
      if (shot.entered === 1) {
        shot.settled = true;
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
      }
    }
    const yaw = state.turn + (state.reduced ? 0 : state.x * 0.12);
    const pitch = state.reduced ? 0 : state.y * 0.055;
    shot.yaw = state.reduced
      ? yaw
      : damp(shot.yaw, yaw, state.drag ? 22 : 9, tick);
    shot.pitch = damp(shot.pitch, pitch, 8, tick);
    shot.active =
      shot.entered < 1 ||
      (!state.reduced && Math.abs(shot.target - t) > 0.00008) ||
      Math.abs(shot.yaw - yaw) > 0.0002 ||
      Math.abs(shot.pitch - pitch) > 0.0002;
    if (shot.active) invalidate();

    // Orbit the seating area, then glide past the table toward the centre cushions.
    // Off-axis framing keeps the horizon level and leaves space for the headline.
    const narrow = size.width <= 760;
    const azimuth =
      -0.23 +
      0.48 * intro +
      0.72 * push -
      0.38 * orbit -
      0.84 * exit -
      shot.yaw;
    const elevation =
      0.26 +
      0.065 * intro +
      0.12 * push -
      0.19 * close +
      0.025 * exit +
      shot.pitch;
    const distance =
      5.25 + 0.19 * intro - 1.17 * push - 1.24 * close + 0.62 * exit;
    const focusY = -0.045 + 0.115 * close;
    const focusZ = -0.06 - 0.44 * close;
    // Keep the lens outside the curved arms even when orbiting in the close shot.
    const radius =
      distance * Math.cos(elevation) + 0.48 * close * (1 - Math.cos(azimuth));
    camera.position.set(
      radius * Math.sin(azimuth),
      focusY + distance * Math.sin(elevation),
      focusZ + radius * Math.cos(azimuth),
    );
    camera.lookAt(0, focusY, focusZ);
    const halfWidth =
      (narrow ? 3.04 : 5.12) -
      (narrow ? 0.02 : 2.05) * push -
      1.67 * close +
      0.35 * exit;
    const fov =
      2 * Math.atan(Math.max(0.34, halfWidth / (camera.aspect * distance)));
    camera.fov = THREE.MathUtils.radToDeg(fov);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] = narrow ? 0 : -0.405 * (1 - push);
    camera.projectionMatrix.elements[9] = (narrow ? 0.33 : 0.025) * (1 - push);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    const stage = stageRef.current;
    if (stage && stage.style.getPropertyValue("--travel") !== t.toFixed(4)) {
      stage.style.setProperty("--travel", t.toFixed(4));
      if (t <= 0.35 || stage.style.getPropertyValue("--push") !== "1") {
        stage.style.setProperty("--fade", String(smootherstep(t, 0.01, 0.17)));
        stage.style.setProperty("--push", String(push));
      }

      stage.toggleAttribute("data-hidden", t > 0.17);
      const take = t < 0.38 ? "form" : t < 0.73 ? "texture" : "silhouette";
      if (stage.dataset.take !== take) stage.dataset.take = take;
    }
  });
  return (
    <>
      <LivingRoom />
      <group>
        {" "}
        <group ref={row}>
          {sections.map((index) => (
            <group key={index}>
              <Ground
                width={Math.abs(index) === 3 ? 1.68 : 1.27}
                depth={1.62}
              />
              <Section index={index} kit={kit} />
            </group>
          ))}
        </group>
        <group ref={tableRig} scale={[0.96, 0.73, 0.96]}>
          <Ground width={1.74} depth={1.74} />
          <primitive object={table} />
        </group>
      </group>
    </>
  );
}
