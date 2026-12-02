import { RoundedBox } from "@react-three/drei";
import { useMemo } from "react";
import * as THREE from "three";
import { SANS, SERIF } from "./fonts";

const GOLD = "#c9a052";

// Gold engraving drawn to a canvas once fonts are ready.
const useEngravingTexture = () =>
  useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.font = `500 230px ${SERIF}`;
    ctx.letterSpacing = "46px";
    ctx.fillText("NOIR", canvas.width / 2 + 23, 270);

    ctx.fillRect(canvas.width / 2 - 90, 420, 180, 3);

    ctx.font = `400 44px ${SANS}`;
    ctx.letterSpacing = "18px";
    ctx.fillText("EAU DE PARFUM", canvas.width / 2 + 9, 500);

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    return tex;
  }, []);

export const Bottle: React.FC<{ glow: number }> = ({ glow }) => {
  const engraving = useEngravingTexture();

  return (
    <group>
      {/* Thick smoked-glass body */}
      <RoundedBox
        args={[1.3, 1.72, 0.78]}
        radius={0.09}
        smoothness={8}
        position={[0, 0.86, 0]}
        castShadow
      >
        <meshPhysicalMaterial
          color="#ffffff"
          transmission={1}
          thickness={1.1}
          roughness={0.04}
          ior={1.52}
          attenuationColor="#7a5020"
          attenuationDistance={2.2}
          specularIntensity={1}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.4}
        />
      </RoundedBox>

      {/* Dark amber juice inside (opaque so it shows through the glass) */}
      <RoundedBox
        args={[1.08, 1.22, 0.56]}
        radius={0.05}
        smoothness={6}
        position={[0, 0.92, 0]}
      >
        <meshPhysicalMaterial
          color="#1c0f04"
          emissive="#7a420c"
          emissiveIntensity={0.32 * glow}
          roughness={0.15}
          metalness={0.2}
          clearcoat={1}
          clearcoatRoughness={0.05}
          sheen={0.4}
          sheenColor="#a06a20"
          envMapIntensity={1.2}
        />
      </RoundedBox>

      {/* Gold engraving on the front face */}
      <mesh position={[0, 0.98, 0.392]}>
        <planeGeometry args={[0.86, 0.54]} />
        <meshStandardMaterial
          color={GOLD}
          map={engraving}
          alphaMap={engraving}
          transparent
          metalness={1}
          roughness={0.28}
          envMapIntensity={1.6}
          emissive="#a07030"
          emissiveMap={engraving}
          emissiveIntensity={0.55 * glow}
          depthWrite={false}
        />
      </mesh>

      {/* Neck + collar */}
      <mesh position={[0, 1.78, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.12, 64]} />
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.855, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.24, 0.035, 64]} />
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.15} />
      </mesh>

      {/* Heavy faceted gold cap with black onyx inlay */}
      <RoundedBox
        args={[0.6, 0.66, 0.6]}
        radius={0.04}
        smoothness={6}
        position={[0, 2.205, 0]}
        castShadow
      >
        <meshPhysicalMaterial
          color={GOLD}
          metalness={1}
          roughness={0.17}
          clearcoat={0.4}
          clearcoatRoughness={0.1}
          envMapIntensity={1.5}
        />
      </RoundedBox>
      <mesh position={[0, 2.538, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.44, 0.44]} />
        <meshPhysicalMaterial
          color="#040404"
          roughness={0.05}
          clearcoat={1}
          clearcoatRoughness={0.02}
        />
      </mesh>
    </group>
  );
};
