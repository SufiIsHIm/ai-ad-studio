import { useMemo } from "react";
import { random } from "remotion";
import * as THREE from "three";

const NOISE = /* glsl */ `
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float noise(vec2 p) {
    vec2 i = floor(p); vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  float fbm(vec2 p) {
    float v = 0.0; float a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p *= 2.03; a *= 0.5; }
    return v;
  }
`;

// ---------- Volumetric light cone (fake god-ray) ----------
export const LightBeam: React.FC<{ time: number; intensity: number }> = ({
  time,
  intensity,
}) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uColor: { value: new THREE.Color("#ffd49a") },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
          void main() {
            vUv = uv;
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal);
            vView = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float uIntensity; uniform vec3 uColor;
          varying vec2 vUv; varying vec3 vNormal; varying vec3 vView;
          ${NOISE}
          void main() {
            float facing = pow(abs(dot(vNormal, vView)), 2.2);
            float along = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
            along *= mix(0.35, 1.0, vUv.y);
            float shafts = 0.55 + 0.45 * fbm(vec2(vUv.x * 9.0, vUv.y * 2.0 - uTime * 0.08));
            float a = facing * along * shafts * uIntensity * 0.16;
            gl_FragColor = vec4(uColor * a, a);
          }
        `,
      }),
    [],
  );
  material.uniforms.uTime.value = time;
  material.uniforms.uIntensity.value = intensity;

  return (
    <mesh position={[0, 3.3, 0.05]} material={material} renderOrder={10}>
      <cylinderGeometry args={[0.12, 1.55, 6.6, 96, 1, true]} />
    </mesh>
  );
};

// ---------- Drifting haze sheets ----------
const HazeSheet: React.FC<{
  time: number;
  intensity: number;
  position: [number, number, number];
  scale: [number, number];
  seed: number;
  color: string;
}> = ({ time, intensity, position, scale, seed, color }) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uIntensity: { value: 0 },
          uSeed: { value: seed },
          uColor: { value: new THREE.Color(color) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float uIntensity; uniform float uSeed; uniform vec3 uColor;
          varying vec2 vUv;
          ${NOISE}
          void main() {
            vec2 p = vUv * vec2(2.2, 1.6) + uSeed;
            vec2 q = vec2(fbm(p + vec2(uTime * 0.035, 0.0)), fbm(p + vec2(5.2, uTime * 0.02)));
            float n = fbm(p + 1.8 * q + vec2(-uTime * 0.03, uTime * 0.015));
            float mask = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x)
                       * smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.55, vUv.y);
            float a = smoothstep(0.35, 0.95, n) * mask * uIntensity;
            gl_FragColor = vec4(uColor * a, a);
          }
        `,
      }),
    [seed, color],
  );
  material.uniforms.uTime.value = time;
  material.uniforms.uIntensity.value = intensity;

  return (
    <mesh position={position} material={material} renderOrder={5}>
      <planeGeometry args={scale} />
    </mesh>
  );
};

export const Haze: React.FC<{ time: number; intensity: number }> = ({
  time,
  intensity,
}) => (
  <group>
    <HazeSheet
      time={time}
      intensity={intensity * 0.55}
      position={[0, 1.2, -2.2]}
      scale={[9, 4.5]}
      seed={1.3}
      color="#8a6a3c"
    />
    <HazeSheet
      time={time}
      intensity={intensity * 0.35}
      position={[0.4, 0.5, -0.9]}
      scale={[7, 2.4]}
      seed={7.1}
      color="#a07c48"
    />
    <HazeSheet
      time={time * 1.2}
      intensity={intensity * 0.22}
      position={[-0.3, 0.35, 1.3]}
      scale={[6, 1.6]}
      seed={3.7}
      color="#b08a55"
    />
  </group>
);

// ---------- Dust motes catching the light ----------
const DUST_COUNT = 700;

export const Dust: React.FC<{ time: number; intensity: number }> = ({
  time,
  intensity,
}) => {
  const { geometry, material } = useMemo(() => {
    const base = new Float32Array(DUST_COUNT * 3);
    const params = new Float32Array(DUST_COUNT * 2);
    for (let i = 0; i < DUST_COUNT; i++) {
      const r = Math.sqrt(random(`dr${i}`)) * 3.2;
      const a = random(`da${i}`) * Math.PI * 2;
      base[i * 3] = Math.cos(a) * r;
      base[i * 3 + 1] = random(`dy${i}`) * 5.5;
      base[i * 3 + 2] = Math.sin(a) * r;
      params[i * 2] = random(`ds${i}`); // size / phase
      params[i * 2 + 1] = random(`dp${i}`);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(base, 3));
    g.setAttribute("aParams", new THREE.BufferAttribute(params, 2));

    const m = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uIntensity: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime; attribute vec2 aParams; varying float vAlpha;
        void main() {
          vec3 p = position;
          float ph = aParams.y * 6.2831;
          p.x += sin(uTime * 0.25 + ph) * 0.18;
          p.z += cos(uTime * 0.21 + ph * 1.3) * 0.18;
          p.y = mod(p.y + uTime * (0.03 + aParams.x * 0.05), 5.5);
          // inside the light cone? (apex y=6.6, radius grows downward)
          float coneR = mix(1.55, 0.12, clamp(p.y / 6.6, 0.0, 1.0));
          float inBeam = 1.0 - smoothstep(coneR * 0.6, coneR * 1.15, length(p.xz));
          float twinkle = 0.6 + 0.4 * sin(uTime * (1.5 + aParams.x * 3.0) + ph);
          vAlpha = (0.08 + 0.92 * inBeam) * twinkle;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = min((1.2 + aParams.x * 2.4) * (300.0 / -mv.z), 9.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity; varying float vAlpha;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          float a = smoothstep(0.5, 0.0, d) * vAlpha * uIntensity * 0.7;
          gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * a, a);
        }
      `,
    });
    return { geometry: g, material: m };
  }, []);

  material.uniforms.uTime.value = time;
  material.uniforms.uIntensity.value = intensity;

  return <points geometry={geometry} material={material} renderOrder={20} />;
};
