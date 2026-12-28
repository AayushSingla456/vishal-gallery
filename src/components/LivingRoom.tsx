import { useGLTF, useTexture } from "@react-three/drei";
import { useMemo, useEffect } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

// The shell stays fixed in metres. Batch trim and window frames into a single draw.
function architecture() {
  const pieces: THREE.BufferGeometry[] = [];
  function box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: string,
    angle: number,
  ) {
    const g = new THREE.BoxGeometry(w, h, d);
    g.translate(x, y, z).rotateY(angle);
    const color = new THREE.Color(tint);
    const values = [];
    for (let i = 0; i < g.attributes.position.count; i++) {
      const light =
        0.65 +
        0.35 *
          THREE.MathUtils.smoothstep(
            g.attributes.position.getY(i),
            -0.48,
            0.52,
          );
      values.push(color.r * light, color.g * light, color.b * light);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(values, 3));
    pieces.push(g);
  }
  for (let side = 0; side < 4; side++) {
    const angle = (side * Math.PI) / 2;
    const start = [-0.35, -4.8, -1.8, -5.4][side];
    const end = [5.55, -0.3, 3.1, 3.25][side];
    for (const [a, b] of [
      [-6, start],
      [end, 6],
    ]) {
      box((a + b) / 2, 1.38, -6, b - a, 3.7, 0.15, "#ad8769", angle);
      for (let x = a + 0.055; x < b; x += 0.112)
        box(x, 1.36, -5.91, 0.076, 3.58, 0.075, "#83583d", angle);
      box((a + b) / 2, -0.386, -5.86, b - a, 0.13, 0.08, "#463126", angle);
    }
    for (let i = 0; i <= 5; i++) {
      const x = THREE.MathUtils.lerp(start, end, i / 5);
      box(x, 1.36, -5.94, 0.055, 3.68, 0.14, "#382a20", angle);
      box(x + 0.022, 1.36, -5.86, 0.008, 3.68, 0.014, "#d4ab76", angle);
    }
    box(
      (start + end) / 2,
      2.55,
      -5.94,
      end - start,
      0.045,
      0.14,
      "#493629",
      angle,
    );
    box(
      (start + end) / 2,
      -0.414,
      -5.93,
      end - start,
      0.085,
      0.25,
      "#594437",
      angle,
    );
    box(0, 3.16, -5.84, 12, 0.18, 0.48, "#e7d5bb", angle);
    box(0, 3.05, -5.79, 12, 0.03, 0.34, "#ffe6b4", angle);
  }
  const combined = mergeGeometries(pieces);
  pieces.forEach((g) => g.dispose());
  return combined;
}

function daylight(
  shader: Parameters<THREE.MeshStandardMaterial["onBeforeCompile"]>[0],
) {
  const vars = "varying vec3 floorPoint;\n";
  shader.vertexShader =
    vars +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
 #include <begin_vertex>
 floorPoint=(modelMatrix*vec4(position,1.)).xyz;`,
    );
  shader.fragmentShader =
    vars +
    shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
 #include <map_fragment>
 vec2 p=floorPoint.xz;
 float ray=p.x+.48*p.y;
 float frame=abs(fract((ray+.35)/1.18)-.5);
 float sun=smoothstep(-2.6,.6,ray)*(1.-smoothstep(.40,.52,frame))*(1.-smoothstep(2.6,5.,p.y));
 float pots=min(length(p-vec2(4.53,-4.68)),length(p-vec2(-4.7,4.58)));
 diffuseColor.rgb*=.34+.66*smoothstep(.20,.85,pots);
 float edge=smoothstep(0.,.8,6.-max(abs(p.x),abs(p.y)));
 diffuseColor.rgb*= (.64+.36*edge)*(vec3(.80)+sun*vec3(.65,.51,.34));
 `,
    );
}

export default function LivingRoom() {
  const [garden, wood, wool] = useTexture([
    "/gardens.webp",
    "/herringbone_parquet.webp",
    "/poly_wool_herringbone.webp",
  ]);
  const [plant, lamp] = useGLTF([
    "/models/potted_plant_02.glb",
    "/models/modern_ceiling_lamp_01.glb",
  ]);
  const room = useMemo(() => {
    const floor = wood.clone(),
      rug = wool.clone();
    for (const texture of [floor, rug]) {
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.setScalar(texture === floor ? 4 : 3);
      texture.anisotropy = 2;
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;
    }
    const panorama = garden.clone();
    panorama.colorSpace = THREE.SRGBColorSpace;
    const pendants = [1, 1.3, 0.85].map((scale) => {
      const fixture = lamp.scene.clone(true);
      fixture.traverse((m) => {
        if (m instanceof THREE.Mesh && m.material.name.includes("glass"))
          m.material = new THREE.MeshBasicMaterial({
            color: "#fff1cd",
            toneMapped: false,
          });
      });
      fixture.scale.setScalar(scale);
      return fixture;
    });
    return {
      panorama,
      shell: architecture(),
      floor,
      rug,
      pendants,
      fern: plant.scene.clone(true),
      second: plant.scene.clone(true),
    };
  }, [garden, wood, wool, lamp, plant]);
  useEffect(
    () => () => {
      room.panorama.dispose();
      room.shell.dispose();
      room.floor.dispose();
      room.rug.dispose();
      room.pendants.forEach((item) =>
        item.traverse((m) => {
          if (m instanceof THREE.Mesh && m.material.isMeshBasicMaterial)
            m.material.dispose();
        }),
      );
    },
    [room],
  );
  return (
    <>
      <mesh scale={[-1, 1, 1]} rotation-y={1.6} renderOrder={10}>
        <sphereGeometry args={[45, 48, 24]} />
        <meshBasicMaterial
          map={room.panorama}
          color={[3.1, 3, 2.7]}
          side={THREE.BackSide}
          toneMapped={false}
        />
      </mesh>
      <mesh geometry={room.shell}>
        <meshStandardMaterial vertexColors roughness={0.74} />
      </mesh>
      <mesh position-y={3.24} rotation-x={Math.PI / 2}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#f7e9d8" />
      </mesh>
      <mesh position-y={-0.47} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial
          map={room.floor}
          roughness={0.65}
          onBeforeCompile={daylight}
        />
      </mesh>
      <mesh position={[0, -0.462, 0.06]} scale={[1, 0.01, 0.82]} receiveShadow>
        <cylinderGeometry args={[2.83, 2.83, 2.6, 96]} />
        <meshStandardMaterial
          map={room.rug}
          color={[3.8, 3.1, 2.45]}
          roughness={1}
          onBeforeCompile={daylight}
        />
      </mesh>
      <primitive
        object={room.fern}
        position={[4.53, -0.47, -4.68]}
        scale={2.32}
      />
      <primitive
        object={room.second}
        position={[-4.7, -0.47, 4.58]}
        scale={2.1}
        rotation-y={1.5}
      />
      {room.pendants.map((light, i) => (
        <primitive
          key={i}
          object={light}
          position={[
            -1.98 + i * 0.53,
            3.24 - 1.17 * light.scale.x,
            -1.55 + (i % 2) * 0.34,
          ]}
        />
      ))}
    </>
  );
}
