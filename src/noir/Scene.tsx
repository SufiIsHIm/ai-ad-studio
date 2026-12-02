import {
  Environment,
  Lightformer,
  MeshReflectorMaterial,
} from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { interpolate, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Dust, Haze, LightBeam } from "./Atmosphere";
import { Bottle } from "./Bottle";
import { Backdrop } from "./Backdrop";
import { CUTS, FPS, getLightLevel, getShot } from "./shots";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const CameraRig: React.FC<{ frame: number }> = ({ frame }) => {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const shot = getShot(frame);
  useLayoutEffect(() => {
    camera.position.set(...shot.position);
    camera.fov = shot.fov;
    camera.near = 0.05;
    camera.far = 60;
    camera.updateProjectionMatrix();
    camera.lookAt(...shot.target);
  });
  return null;
};

export const Scene: React.FC = () => {
  const frame = useCurrentFrame();
  const time = frame / FPS;
  const light = getLightLevel(frame);

  // A tall strip light that sweeps across the bottle during the close-ups,
  // dragging a moving reflection over glass and gold.
  const sweepX = interpolate(
    frame,
    [CUTS.macroCap, CUTS.glassFace, CUTS.glassFace + 1, CUTS.showcase],
    [-3.2, 3.2, 3.6, -3.6],
    clamp,
  );
  const sweepOn = interpolate(
    frame,
    [CUTS.macroCap - 1, CUTS.macroCap, CUTS.showcase, CUTS.showcase + 1],
    [0, 1, 1, 0],
    clamp,
  );
  // Rim light builds during the atmospheric showcase.
  const rim = interpolate(
    frame,
    [CUTS.showcase, CUTS.showcase + 60],
    [0.6, 1.4],
    clamp,
  );
  const haze = interpolate(
    frame,
    [0, 70, CUTS.showcase, CUTS.showcase + 40],
    [0.15, 0.5, 0.5, 1],
    clamp,
  );

  const spotTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0.6, 0);
    return o;
  }, []);

  return (
    <>
      <CameraRig frame={frame} />
      <color attach="background" args={["#000000"]} />
      <fog attach="fog" args={["#030201", 11, 30]} />

      {/* Studio reflections: re-rendered each frame so strips can move */}
      <Environment resolution={256} frames={Infinity} background={false}>
        <Lightformer
          form="rect"
          intensity={3.2 * light}
          color="#fff1dc"
          position={[0, 5, 0.5]}
          rotation-x={Math.PI / 2}
          scale={[2.6, 2.6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={5 * light}
          color="#ffd9a0"
          position={[-3, 1.2, 1.5]}
          rotation-y={Math.PI / 2.6}
          scale={[0.35, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={3.4 * light}
          color="#ffcf8a"
          position={[3, 1.2, -0.5]}
          rotation-y={-Math.PI / 2.3}
          scale={[0.3, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6 * light * rim}
          color="#e0a85a"
          position={[0, 1.2, -3.5]}
          scale={[5, 0.25, 1]}
        />
        <Lightformer
          form="rect"
          intensity={9 * sweepOn}
          color="#fff4e2"
          position={[sweepX, 1.2, 3]}
          rotation-y={Math.PI}
          scale={[0.25, 6, 1]}
        />
        {/* Twin front strips: classic perfume-shot verticals on cap & glass */}
        <Lightformer
          form="rect"
          intensity={2.4 * light}
          color="#ffe6c0"
          position={[-1.6, 2, 5]}
          rotation-y={Math.PI}
          scale={[0.5, 5, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.6 * light}
          color="#ffd59a"
          position={[1.9, 2, 5]}
          rotation-y={Math.PI}
          scale={[0.35, 5, 1]}
        />
      </Environment>

      {/* Key: hard top spotlight that "reveals" the bottle */}
      <primitive object={spotTarget} />
      <spotLight
        position={[0, 6.6, 0.3]}
        target={spotTarget}
        angle={0.3}
        penumbra={0.75}
        intensity={420 * light}
        decay={2}
        color="#ffe1b0"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      {/* Warm rims for glass edges */}
      <pointLight
        position={[-2.2, 1.6, -1.6]}
        intensity={9 * light * rim}
        color="#ffb862"
        distance={6}
      />
      <pointLight
        position={[2.4, 2.2, -1.4]}
        intensity={7 * light * rim}
        color="#ffcc80"
        distance={6}
      />
      <ambientLight intensity={0.015} />
      <Backdrop intensity={light} />

      <Bottle glow={light} />

      {/* Polished black stone floor with soft reflections */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <MeshReflectorMaterial
          blur={[400, 120]}
          resolution={1024}
          mixBlur={1}
          mixStrength={22}
          mixContrast={1.1}
          roughness={0.85}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.3}
          color="#070605"
          metalness={0.6}
          mirror={0.85}
        />
      </mesh>

      <LightBeam time={time} intensity={light} />
      <Haze time={time} intensity={haze * light} />
      <Dust time={time} intensity={light} />
    </>
  );
};
