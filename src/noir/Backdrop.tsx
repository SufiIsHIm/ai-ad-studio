import { useMemo } from "react";
import * as THREE from "three";

// Warm, softly falling-off glow behind the bottle. It shows through the
// smoked glass (backlighting the juice) and gives the black stage depth.
export const Backdrop: React.FC<{ intensity: number }> = ({ intensity }) => {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        depthWrite: false,
        uniforms: { uIntensity: { value: 0 } },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
        `,
        fragmentShader: /* glsl */ `
          uniform float uIntensity; varying vec2 vUv;
          void main() {
            vec2 p = (vUv - vec2(0.5, 0.44)) * vec2(1.7, 1.0);
            float d = length(p);
            float core = exp(-d * d * 22.0);
            float halo = exp(-d * d * 4.5);
            vec3 col = vec3(1.0, 0.6, 0.2) * core * 0.55 + vec3(0.42, 0.22, 0.05) * halo * 0.22;
            float worldY = (vUv.y - 0.5) * 16.0 + 3.2;
            col *= smoothstep(-0.2, 1.6, worldY);
            gl_FragColor = vec4(col * uIntensity, 1.0);
          }
        `,
      }),
    [],
  );
  material.uniforms.uIntensity.value = intensity;
  return (
    <mesh position={[0, 3.2, -7]} material={material}>
      <planeGeometry args={[18, 16]} />
    </mesh>
  );
};
