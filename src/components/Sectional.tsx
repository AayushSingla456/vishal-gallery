import { useMemo, useEffect } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const arcStep = 0.327;
export const radius = 2.03;
export const sections = [-3, -2, -1, 0, 1, 2, 3];

// Reuse the Scopia seat pad. Soften its corners and taper the inside edge
// so neighbouring pads meet along radial seams when the modules lock together.
function pad(
  source: THREE.Mesh,
  width: number,
  height: number,
  depth: number,
  roundness: number,
  taper: number,
) {
  const g = source.geometry.clone();
  g.deleteAttribute("normal");
  g.deleteAttribute("color");
  g.deleteAttribute("uv");
  g.center();
  const size = g.boundingBox!.getSize(new THREE.Vector3());
  g.scale(2 / size.x, 2 / size.y, 2 / size.z);
  const result = mergeVertices(g, 0.0001);
  g.dispose();
  const positions = result.attributes.position;
  const p = new THREE.Vector3();

  for (let i = 0; i < positions.count; i++) {
    p.fromBufferAttribute(positions, i);
    const { x, y, z } = p;
    const norm = Math.pow(
      Math.abs(x) ** roundness +
        Math.abs(y) ** roundness +
        Math.abs(z) ** roundness,
      1 / roundness,
    );
    p.multiplyScalar(0.045 + 0.955 / norm);

    positions.setXYZ(
      i,
      p.x * width * 0.5 * (1 - taper * p.z),
      p.y * height * 0.5,
      p.z * depth * 0.5,
    );
  }
  result.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(
      new Float32Array(positions.count * 3).fill(1),
      3,
    ),
  );
  const dimensions = new Float32Array(positions.count * 4);
  const profile = new Float32Array(positions.count);
  for (let i = 0; i < positions.count; i++) {
    dimensions.set([width, height, depth, taper], 4 * i);
    profile[i] = roundness - 1;
  }
  result.setAttribute("dimensions", new THREE.BufferAttribute(dimensions, 4));
  result.setAttribute("profile", new THREE.BufferAttribute(profile, 1));
  result.computeVertexNormals();
  return result;
}

// Blend the three linen projections in object space so both colour and relief
// follow the fabric as a module moves. No triangle chooses a single UV plane.
function linen(
  shader: Parameters<THREE.MeshStandardMaterial["onBeforeCompile"]>[0],
) {
  const varyings =
    "varying vec3 clothPosition; varying vec3 clothNormal; varying vec4 padSize; varying float exponentPad;\n";
  shader.vertexShader =
    varyings +
    "attribute vec4 dimensions; attribute float profile;\n" +
    shader.vertexShader.replace(
      "#include <begin_vertex>",
      `
 #include <begin_vertex>
 clothPosition=position;
 padSize=dimensions;
 exponentPad=profile;
 clothNormal=normal;
 `,
    );
  shader.fragmentShader =
    varyings +
    "uniform mat3 normalMatrix;\n" +
    shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `
 vec3 localN=normalize(clothNormal);
 if(exponentPad>0.){
   vec3 point=2.*clothPosition/padSize.xyz;
   float narrowing=1.-padSize.w*point.z;
   point.x/=narrowing;
   // Differentiate the rounded surface at each pixel, including the seat taper.
   vec3 slope=sign(point)*pow(abs(point),vec3(exponentPad));
   slope.x/=narrowing;
   slope.z+=slope.x*padSize.w*point.x;
   localN=normalize(slope/padSize.xyz);
   diffuseColor.rgb*=(.60+.40*smoothstep(-.9,.05,point.y))*(1.-.27*pow(min(1.,abs(point.x)),8.));
 }
 vec3 weights=pow(abs(localN),vec3(4.));
 weights/=dot(weights,vec3(1.));
 vec3 cloth=weights.x*texture2D(map,clothPosition.zy).rgb
 +weights.y*texture2D(map,clothPosition.xz).rgb
 +weights.z*texture2D(map,clothPosition.xy).rgb;
 diffuseColor.rgb*=max(vec3(.1),cloth*1.8-vec3(.455,.535,.644));
 `,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `
 vec2 dx=texture2D(normalMap,clothPosition.zy).xy*2.-1.;
 vec2 dy=texture2D(normalMap,clothPosition.xz).xy*2.-1.;
 vec2 dz=texture2D(normalMap,clothPosition.xy).xy*2.-1.;
 vec3 relief=weights.x*vec3(0.,dx.y,dx.x)+weights.y*vec3(dy.x,0.,dy.y)+weights.z*vec3(dz,0.);
 normal=normalize(normalMatrix*(localN+relief*.92));
 `,
      );
}

export function useUpholstery(
  model: THREE.Group,
  weave: THREE.Texture,
  normal: THREE.Texture,
) {
  const kit = useMemo(() => {
    const parts = model.getObjectsByProperty("isMesh", true);
    const source = parts.find((part) =>
      part.name.startsWith("base_cushion2"),
    ) as THREE.Mesh;
    const pillow = parts.find((part) =>
      part.name.startsWith("cushion_dark2"),
    ) as THREE.Mesh;
    for (const map of [weave, normal]) {
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.anisotropy = 2;
      map.flipY = false;
      map.needsUpdate = true;
    }
    const textile = (tint: string) => {
      const material = new THREE.MeshStandardMaterial({
        map: weave,
        normalMap: normal,
        color: new THREE.Color(tint).multiply(new THREE.Color(1.56, 1.31, 1.1)),
        roughness: 0.93,
        vertexColors: true,
      });
      material.onBeforeCompile = linen;
      return material;
    };
    const accent = pillow.geometry.clone().center();
    accent.setAttribute(
      "dimensions",
      new THREE.BufferAttribute(
        new Float32Array(accent.attributes.position.count * 4),
        4,
      ),
    );
    accent.setAttribute(
      "profile",
      new THREE.BufferAttribute(
        new Float32Array(accent.attributes.position.count),
        1,
      ),
    );
    return {
      seat: pad(source, 0.705, 0.452, 1.12, 3.28, 0.235),
      back: pad(source, 0.805, 0.53, 0.525, 2.75, 0.083),
      arm: pad(source, 0.49, 0.725, 1.085, 2.75, 0),
      accent,
      fabric: textile("#ceb397"),
      light: textile("#fff1db"),
      dark: textile("#795341"),
    };
  }, [model, weave, normal]);
  useEffect(
    () => () => Object.values(kit).forEach((item) => item.dispose()),
    [kit],
  );
  return kit;
}
export function Section({
  index,
  kit,
}: {
  index: number;
  kit: ReturnType<typeof useUpholstery>;
}) {
  const sign = Math.sign(index);
  return (
    <group dispose={null}>
      <mesh
        castShadow
        receiveShadow
        geometry={kit.seat}
        material={kit.fabric}
        position-y={0.23}
      />
      <mesh
        castShadow
        receiveShadow
        geometry={kit.back}
        material={kit.fabric}
        position={[0, 0.59, -0.345]}
        rotation-x={-0.14}
      />
      {Math.abs(index) === 3 && (
        <mesh
          castShadow
          receiveShadow
          geometry={kit.arm}
          material={kit.fabric}
          position={[sign * 0.415, 0.36, -0.01]}
          rotation-y={-sign * 0.16}
        />
      )}
      {(Math.abs(index) === 2 || index === -1) && (
        <mesh
          castShadow
          receiveShadow
          geometry={kit.accent}
          material={index === -1 ? kit.dark : kit.light}
          position={[sign * 0.14, 0.595, -0.042]}
          rotation={[-0.14, sign * -0.23, sign * -0.16]}
          scale={1.14}
        />
      )}
    </group>
  );
}
