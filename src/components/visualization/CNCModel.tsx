import React, { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import { CNC_SENSOR_HOTSPOTS, type CncTargetComponent } from '../../data/cncSensors';

export interface CNCModelProps {
  selectedComponent: CncTargetComponent | null;
  spinSpindle: boolean;
  isSoftwareGl: boolean;
  predictionStatus: 'normal' | 'failure' | 'none';
}

const HIGHLIGHT_COLOR = new THREE.Color('#38bdf8');
const ZERO_EMISSIVE = new THREE.Color('#000000');

function createControllerScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#0b172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#163B65';
    ctx.fillRect(0, 0, canvas.width, 46);

    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('CNC CONTROLLER // REF-VMC', 18, 30);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 62, 480, 178);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '16px monospace';
    ctx.fillText('X  +000.000 mm     WORK OFFSET: G54', 30, 96);
    ctx.fillText('Y  +000.000 mm     TOOL TABLE : T01', 30, 126);
    ctx.fillText('Z  +142.500 mm     WEAR CNTR  : AI4I-REF', 30, 156);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 17px monospace';
    ctx.fillText('MODE: REFERENCE MODEL (OFFLINE)', 30, 202);

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(16, 256, 480, 44);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '14px monospace';
    ctx.fillText('F1 PROG   F2 TOOL   F3 DIAG   F4 OFFSET', 32, 283);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

const HIGHLIGHT_ANCHORS: Record<CncTargetComponent, [number, number, number]> = {
  enclosure: [-0.82, 1.38, 0.35],
  workpiece: [0.22, 0.92, 0.72],
  spindle: [0.02, 1.32, 0.7],
  spindleMotor: [0.04, 1.9, 0.16],
  controllerTool: [1.12, 1.22, 0.92],
};

const GLB_HIGHLIGHT_ANCHORS: Record<CncTargetComponent, [number, number, number]> =
  CNC_SENSOR_HOTSPOTS.reduce((acc, spot) => {
    acc[spot.targetComponent] = spot.position;
    return acc;
  }, {} as Record<CncTargetComponent, [number, number, number]>);

export const ProceduralCNCModel: React.FC<CNCModelProps> = ({
  selectedComponent,
  spinSpindle,
  isSoftwareGl,
  predictionStatus,
}) => {
  const toolGroupRef = useRef<THREE.Group>(null);
  const screenTexture = useMemo(() => createControllerScreenTexture(), []);

  useEffect(() => {
    return () => {
      screenTexture.dispose();
    };
  }, [screenTexture]);

  useFrame((_, delta) => {
    if (!spinSpindle || isSoftwareGl || !toolGroupRef.current) return;
    toolGroupRef.current.rotation.y += Math.min(delta, 0.05) * 8.0;
  });

  const isHighlighted = (component: CncTargetComponent) => selectedComponent === component;

  const towerTopColor =
    predictionStatus === 'failure'
      ? '#ef4444'
      : predictionStatus === 'normal'
      ? '#10b981'
      : '#64748b';

  const towerMidColor = predictionStatus === 'none' ? '#f59e0b' : '#334155';

  return (
    <group name="procedural-cnc-vertical-machining-centre" position={[0, 0, 0]}>
      {/* 1. Heavy Cast-Iron Machine Base & Leveling Pads */}
      <group name="machine-base">
        <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.36, 0.28, 1.88]} />
          <meshStandardMaterial color="#1e293b" roughness={0.62} metalness={0.55} />
        </mesh>
        {[
          [-1.02, 0.025, 0.78],
          [1.02, 0.025, 0.78],
          [-1.02, 0.025, -0.78],
          [1.02, 0.025, -0.78],
        ].map((pos, idx) => (
          <mesh key={idx} position={pos as [number, number, number]} castShadow receiveShadow>
            <cylinderGeometry args={[0.09, 0.11, 0.05, 16]} />
            <meshStandardMaterial color="#0f172a" roughness={0.8} metalness={0.3} />
          </mesh>
        ))}
        {/* Front CNC Apron Trim */}
        <mesh position={[0, 0.18, 0.95]} castShadow receiveShadow>
          <boxGeometry args={[2.32, 0.16, 0.04]} />
          <meshStandardMaterial color="#163B65" roughness={0.42} metalness={0.35} />
        </mesh>
      </group>

      {/* 2. Rear Structural Column Casting & Electrical Cabinet */}
      <group name="rear-column">
        <mesh position={[0, 1.28, -0.58]} castShadow receiveShadow>
          <boxGeometry args={[1.28, 2.02, 0.66]} />
          <meshStandardMaterial color="#273449" roughness={0.55} metalness={0.5} />
        </mesh>
        <mesh position={[-0.78, 1.15, -0.68]} castShadow receiveShadow>
          <boxGeometry args={[0.48, 1.68, 0.44]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.4} />
        </mesh>
      </group>

      {/* 3. Sheet-Metal Outer Enclosure (Air Temperature Ambient Target) */}
      <group name="outer-enclosure">
        {/* Left Side Wall */}
        <mesh position={[-1.12, 1.24, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 1.92, 1.76]} />
          <meshStandardMaterial
            color="#d8e0ea"
            roughness={0.38}
            metalness={0.28}
            emissive={isHighlighted('enclosure') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('enclosure') ? 0.24 : 0}
          />
        </mesh>
        {/* Right Side Wall */}
        <mesh position={[1.12, 1.24, 0.02]} castShadow receiveShadow>
          <boxGeometry args={[0.12, 1.92, 1.76]} />
          <meshStandardMaterial
            color="#d8e0ea"
            roughness={0.38}
            metalness={0.28}
            emissive={isHighlighted('enclosure') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('enclosure') ? 0.24 : 0}
          />
        </mesh>
        {/* Lower Front Sill */}
        <mesh position={[0, 0.46, 0.86]} castShadow receiveShadow>
          <boxGeometry args={[2.18, 0.36, 0.12]} />
          <meshStandardMaterial
            color="#d8e0ea"
            roughness={0.38}
            metalness={0.28}
            emissive={isHighlighted('enclosure') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('enclosure') ? 0.2 : 0}
          />
        </mesh>
        {/* Top Header Crown */}
        <mesh position={[0, 2.16, 0.12]} castShadow receiveShadow>
          <boxGeometry args={[2.32, 0.22, 1.56]} />
          <meshStandardMaterial
            color="#163B65"
            roughness={0.36}
            metalness={0.35}
            emissive={isHighlighted('enclosure') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('enclosure') ? 0.22 : 0}
          />
        </mesh>
        {/* Top Roof Enclosure Cap */}
        <mesh position={[0, 2.31, -0.04]} castShadow receiveShadow>
          <boxGeometry args={[2.24, 0.1, 1.62]} />
          <meshStandardMaterial color="#cbd5e1" roughness={0.45} metalness={0.3} />
        </mesh>
      </group>

      {/* 4. Sliding Front Doors with Transparent Viewing Windows */}
      <group name="sliding-doors">
        {/* Left Door Frame (partially open to showcase machining area) */}
        <group position={[-0.74, 1.32, 0.89]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.62, 1.34, 0.05]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[0.02, 0.04, 0.015]} renderOrder={2}>
            <boxGeometry args={[0.46, 0.92, 0.03]} />
            <meshPhysicalMaterial
              color="#93c5fd"
              transparent
              opacity={isSoftwareGl ? 0.28 : 0.32}
              roughness={0.08}
              metalness={0.05}
              depthWrite={false}
            />
          </mesh>
          {/* Door Handle */}
          <mesh position={[0.25, 0, 0.05]} castShadow>
            <boxGeometry args={[0.035, 0.28, 0.04]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.85} />
          </mesh>
        </group>

        {/* Right Door Frame (partially open) */}
        <group position={[0.74, 1.32, 0.89]}>
          <mesh castShadow receiveShadow>
            <boxGeometry args={[0.62, 1.34, 0.05]} />
            <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.5} />
          </mesh>
          <mesh position={[-0.02, 0.04, 0.015]} renderOrder={2}>
            <boxGeometry args={[0.46, 0.92, 0.03]} />
            <meshPhysicalMaterial
              color="#93c5fd"
              transparent
              opacity={isSoftwareGl ? 0.28 : 0.32}
              roughness={0.08}
              metalness={0.05}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[-0.25, 0, 0.05]} castShadow>
            <boxGeometry args={[0.035, 0.28, 0.04]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.22} metalness={0.85} />
          </mesh>
        </group>
      </group>

      {/* 5 & 6. X/Y/Z Linear Guide Rails & Saddle */}
      <group name="linear-rails">
        {/* Y-Axis Bed Rails */}
        {[-0.36, 0.36].map((xPos, idx) => (
          <mesh key={`y-${idx}`} position={[xPos, 0.44, 0.14]} castShadow receiveShadow>
            <boxGeometry args={[0.07, 0.06, 0.92]} />
            <meshStandardMaterial color="#94a3b8" roughness={0.18} metalness={0.92} />
          </mesh>
        ))}
        {/* X-Axis Cross Saddle */}
        <mesh position={[0, 0.51, 0.14]} castShadow receiveShadow>
          <boxGeometry args={[1.18, 0.08, 0.64]} />
          <meshStandardMaterial color="#334155" roughness={0.52} metalness={0.62} />
        </mesh>
        {/* Z-Axis Vertical Ways */}
        {[-0.22, 0.22].map((xPos, idx) => (
          <mesh key={`z-${idx}`} position={[xPos, 1.44, -0.22]} castShadow receiveShadow>
            <boxGeometry args={[0.065, 1.38, 0.07]} />
            <meshStandardMaterial color="#cbd5e1" roughness={0.16} metalness={0.92} />
          </mesh>
        ))}
      </group>

      {/* 7. T-Slotted Machined Worktable */}
      <group name="worktable" position={[0, 0.62, 0.14]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.12, 0.11, 0.58]} />
          <meshStandardMaterial color="#9aa5b4" roughness={0.26} metalness={0.88} />
        </mesh>
        {/* T-Slot Channels */}
        {[-0.18, 0, 0.18].map((zOffset, idx) => (
          <mesh key={idx} position={[0, 0.058, zOffset]}>
            <boxGeometry args={[1.08, 0.012, 0.025]} />
            <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.4} />
          </mesh>
        ))}
      </group>

      {/* 8. Machine Vise / Fixture */}
      <group name="machine-vise" position={[0, 0.74, 0.14]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.1, 0.28]} />
          <meshStandardMaterial color="#3b495e" roughness={0.42} metalness={0.7} />
        </mesh>
        {/* Fixed & Movable Jaws */}
        <mesh position={[0, 0.08, -0.09]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.09, 0.05]} />
          <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.08, 0.09]} castShadow receiveShadow>
          <boxGeometry args={[0.36, 0.09, 0.05]} />
          <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.8} />
        </mesh>
      </group>

      {/* 9. Metal Workpiece (Process Temperature Target) */}
      <group name="workpiece" position={[0, 0.85, 0.14]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.28, 0.11, 0.13]} />
          <meshStandardMaterial
            color={isHighlighted('workpiece') ? '#cbd5e1' : '#b8c4d4'}
            roughness={0.22}
            metalness={0.92}
            emissive={
              isHighlighted('workpiece')
                ? HIGHLIGHT_COLOR
                : predictionStatus === 'failure'
                ? new THREE.Color('#b45309')
                : ZERO_EMISSIVE
            }
            emissiveIntensity={isHighlighted('workpiece') ? 0.35 : predictionStatus === 'failure' ? 0.18 : 0}
          />
        </mesh>
      </group>

      {/* 10. Spindle Motor Housing (Torque Target) */}
      <group name="spindle-motor-housing" position={[0, 1.98, -0.02]}>
        <mesh position={[0, -0.1, -0.1]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.44, 0.36]} />
          <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.58} />
        </mesh>
        <mesh position={[0, 0.08, 0.08]} castShadow receiveShadow>
          <cylinderGeometry args={[0.17, 0.18, 0.36, 24]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.38}
            metalness={0.75}
            emissive={isHighlighted('spindleMotor') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('spindleMotor') ? 0.35 : 0}
          />
        </mesh>
        {/* Cooling Fins */}
        {[0.0, 0.08, 0.16].map((yOff, idx) => (
          <mesh key={idx} position={[0, yOff, 0.08]} castShadow>
            <cylinderGeometry args={[0.19, 0.19, 0.024, 24]} />
            <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.82} />
          </mesh>
        ))}
      </group>

      {/* 11 & 12. Spindle Head & Rotating End Mill Cutting Tool (Rotational Speed Target) */}
      <group name="spindle-head-assembly" position={[0, 1.56, 0.14]}>
        {/* Spindle Carrier Arm */}
        <mesh position={[0, 0.08, -0.08]} castShadow receiveShadow>
          <boxGeometry args={[0.34, 0.3, 0.36]} />
          <meshStandardMaterial
            color="#475569"
            roughness={0.42}
            metalness={0.68}
            emissive={isHighlighted('spindle') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('spindle') ? 0.3 : 0}
          />
        </mesh>
        {/* Spindle Quill Nose */}
        <mesh position={[0, -0.12, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.115, 0.095, 0.24, 24]} />
          <meshStandardMaterial
            color="#cbd5e1"
            roughness={0.18}
            metalness={0.92}
            emissive={isHighlighted('spindle') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('spindle') ? 0.35 : 0}
          />
        </mesh>

        {/* Rotating Chuck & Helical End Mill */}
        <group ref={toolGroupRef} position={[0, -0.32, 0]}>
          {/* BT40 Tool Holder Collar */}
          <mesh position={[0, 0.05, 0]} castShadow>
            <cylinderGeometry args={[0.058, 0.044, 0.12, 20]} />
            <meshStandardMaterial color="#1e293b" roughness={0.28} metalness={0.88} />
          </mesh>
          {/* Cutting Tool Flute Shank */}
          <mesh position={[0, -0.1, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.02, 0.22, 16]} />
            <meshStandardMaterial
              color="#e2e8f0"
              roughness={0.14}
              metalness={0.96}
              emissive={isHighlighted('controllerTool') || isHighlighted('spindle') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
              emissiveIntensity={isHighlighted('controllerTool') || isHighlighted('spindle') ? 0.35 : 0}
            />
          </mesh>
          {/* Tool Flute Collar Detail */}
          <mesh position={[0, -0.02, 0]}>
            <boxGeometry args={[0.046, 0.015, 0.015]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.3} metalness={0.7} />
          </mesh>
        </group>
      </group>

      {/* 13. Articulated Coolant Nozzle */}
      <group name="coolant-nozzle" position={[-0.24, 1.36, 0.14]}>
        <mesh position={[0, 0.06, 0]} rotation={[0, 0, -0.45]} castShadow>
          <cylinderGeometry args={[0.016, 0.016, 0.24, 10]} />
          <meshStandardMaterial color="#0284c7" roughness={0.35} metalness={0.35} />
        </mesh>
        <mesh position={[0.07, -0.04, 0]} rotation={[0, 0, -0.85]} castShadow>
          <cylinderGeometry args={[0.01, 0.014, 0.12, 10]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.3} metalness={0.5} />
        </mesh>
      </group>

      {/* 14. Chip Tray / Conveyor Chute */}
      <group name="chip-conveyor" position={[1.36, 0.28, -0.16]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.42, 0.28, 0.62]} />
          <meshStandardMaterial color="#273449" roughness={0.58} metalness={0.62} />
        </mesh>
        <mesh position={[0.08, 0.14, 0]} rotation={[0, 0, -0.18]} castShadow>
          <boxGeometry args={[0.38, 0.06, 0.52]} />
          <meshStandardMaterial color="#475569" roughness={0.48} metalness={0.7} />
        </mesh>
      </group>

      {/* 15. Articulated CNC Control Pendant & E-Stop (Tool Wear Controller Counter Target) */}
      <group name="control-pendant" position={[1.26, 1.36, 0.74]} rotation={[0, -0.32, 0]}>
        {/* Swing Arm */}
        <mesh position={[-0.14, 0.34, -0.22]} rotation={[0.4, 0, 0]} castShadow>
          <cylinderGeometry args={[0.032, 0.032, 0.58, 12]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.78} />
        </mesh>
        {/* Operator Console Housing */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[0.44, 0.62, 0.14]} />
          <meshStandardMaterial
            color="#1e293b"
            roughness={0.42}
            metalness={0.5}
            emissive={isHighlighted('controllerTool') ? HIGHLIGHT_COLOR : ZERO_EMISSIVE}
            emissiveIntensity={isHighlighted('controllerTool') ? 0.3 : 0}
          />
        </mesh>
        {/* Controller Screen */}
        <mesh position={[0, 0.12, 0.072]}>
          <planeGeometry args={[0.36, 0.23]} />
          <meshStandardMaterial map={screenTexture} roughness={0.25} metalness={0.1} />
        </mesh>
        {/* Keypad Panel */}
        <mesh position={[-0.04, -0.14, 0.072]}>
          <boxGeometry args={[0.24, 0.18, 0.015]} />
          <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.3} />
        </mesh>
        {/* Red Emergency Stop Button */}
        <mesh position={[0.14, -0.18, 0.085]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.034, 0.034, 0.035, 16]} />
          <meshStandardMaterial color="#dc2626" roughness={0.35} metalness={0.2} />
        </mesh>
        <mesh position={[0.14, -0.18, 0.072]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.012, 16]} />
          <meshStandardMaterial color="#eab308" roughness={0.4} metalness={0.2} />
        </mesh>
      </group>

      {/* Status Light Tower (Static, honest reflection of latest prediction status) */}
      <group name="status-light-tower" position={[0.96, 2.48, 0.56]}>
        <mesh position={[0, -0.09, 0]} castShadow>
          <cylinderGeometry args={[0.018, 0.022, 0.18, 12]} />
          <meshStandardMaterial color="#94a3b8" roughness={0.25} metalness={0.85} />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.07, 16]} />
          <meshStandardMaterial
            color={towerTopColor}
            emissive={new THREE.Color(towerTopColor)}
            emissiveIntensity={predictionStatus === 'none' ? 0.15 : 0.6}
            roughness={0.2}
          />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <cylinderGeometry args={[0.045, 0.045, 0.06, 16]} />
          <meshStandardMaterial
            color={towerMidColor}
            emissive={new THREE.Color(towerMidColor)}
            emissiveIntensity={predictionStatus === 'none' ? 0.4 : 0.08}
            roughness={0.25}
          />
        </mesh>
      </group>

      {/* Subtle Selection Highlight Ring around active target component */}
      {selectedComponent && (
        <mesh
          position={HIGHLIGHT_ANCHORS[selectedComponent]}
          rotation={[Math.PI / 2, 0, 0]}
        >
          <torusGeometry args={[0.24, 0.012, 12, 36]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
};

export const CNC_GLB_MODEL_URL = '/models/cnc-vertical-machining-centre4.glb';

export interface GlbLoadMetadata {
  meshCount: number;
  boundingSize: [number, number, number];
}

interface GLBCNCModelProps extends CNCModelProps {
  url?: string;
  onLoaded?: (meta: GlbLoadMetadata) => void;
}

export const GLBCNCModel: React.FC<GLBCNCModelProps> = ({
  url = CNC_GLB_MODEL_URL,
  selectedComponent,
  spinSpindle,
  isSoftwareGl,
  onLoaded,
}) => {
  const gltf = useGLTF(url);
  const spindleCandidateRef = useRef<THREE.Object3D | null>(null);

  const { normalizedScene, metadata } = useMemo(() => {
    const clone = gltf.scene.clone(true);
    spindleCandidateRef.current = null;
    let meshCount = 0;

    clone.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        meshCount += 1;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = true;

        if (isSoftwareGl && mesh.material) {
          const adjustMaterial = (mat: THREE.Material): THREE.Material => {
            const phys = mat as THREE.MeshPhysicalMaterial;
            if (phys.isMeshPhysicalMaterial && typeof phys.transmission === 'number' && phys.transmission > 0) {
              const clonedMat = phys.clone();
              clonedMat.transmission = 0;
              clonedMat.transparent = true;
              clonedMat.opacity = 0.32;
              clonedMat.depthWrite = false;
              return clonedMat;
            }
            return mat;
          };
          mesh.material = Array.isArray(mesh.material)
            ? mesh.material.map(adjustMaterial)
            : adjustMaterial(mesh.material);
        }
      }
      if (/spindle|tool|cutter|chuck/i.test(child.name) && !spindleCandidateRef.current) {
        spindleCandidateRef.current = child;
      }
    });

    clone.position.set(0, 0, 0);
    clone.rotation.set(0, 0, 0);
    clone.scale.setScalar(1);
    clone.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(clone);
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetScale = 2.6 / maxDim;
    clone.scale.setScalar(targetScale);
    clone.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(clone);
    const center = scaledBox.getCenter(new THREE.Vector3());
    const scaledSize = scaledBox.getSize(new THREE.Vector3());
    clone.position.set(-center.x, -scaledBox.min.y, -center.z);
    clone.updateMatrixWorld(true);

    return {
      normalizedScene: clone,
      metadata: {
        meshCount,
        boundingSize: [
          Number(scaledSize.x.toFixed(3)),
          Number(scaledSize.y.toFixed(3)),
          Number(scaledSize.z.toFixed(3)),
        ] as [number, number, number],
      },
    };
  }, [gltf.scene, isSoftwareGl]);

  useEffect(() => {
    onLoaded?.(metadata);
  }, [metadata, onLoaded]);

  useFrame((_, delta) => {
    if (!spinSpindle || isSoftwareGl || !spindleCandidateRef.current) return;
    spindleCandidateRef.current.rotation.y += Math.min(delta, 0.05) * 6.0;
  });

  return (
    <group name="glb-cnc-vertical-machining-centre">
      <primitive object={normalizedScene} />
      {selectedComponent && (
        <mesh position={GLB_HIGHLIGHT_ANCHORS[selectedComponent]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.18, 0.01, 12, 36]} />
          <meshBasicMaterial color="#38bdf8" transparent opacity={0.85} />
        </mesh>
      )}
    </group>
  );
};
