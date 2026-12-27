import React, {
  Component,
  ErrorInfo,
  ReactNode,
  Suspense,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { Canvas, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { AlertTriangle, Loader2, RefreshCw } from 'lucide-react';
import {
  CNC_SENSOR_HOTSPOTS,
  CncSensorKey,
  TrainingDistributionCheck,
} from '../../data/cncSensors';
import type { StoredPrediction } from '../../services/predictionService';
import {
  CNC_GLB_MODEL_URL,
  GLBCNCModel,
  GlbLoadMetadata,
  ProceduralCNCModel,
} from './CNCModel';
import { HotspotLeaderRefs, HotspotOverlay, HotspotProjector } from './SensorHotspots';

const GLB_MODEL_URL = CNC_GLB_MODEL_URL;
const DEFAULT_CAMERA_POSITION: [number, number, number] = [3.75, 2.25, 4.55];
const DEFAULT_CAMERA_TARGET: [number, number, number] = [0, 1.15, 0];

const _vecDir = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

type GlbLoadStatus = 'checking' | 'loaded' | 'missing' | 'error';

interface ModelErrorBoundaryProps {
  onError: () => void;
  fallback: ReactNode;
  children: ReactNode;
}

interface ModelErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<ModelErrorBoundaryProps, ModelErrorBoundaryState> {
  state: ModelErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ModelErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

const StudioEnvironment: React.FC = () => {
  const { gl, scene } = useThree();

  useEffect(() => {
    const pmremGenerator = new THREE.PMREMGenerator(gl);
    const roomEnv = new RoomEnvironment();
    const envRT = pmremGenerator.fromScene(roomEnv, 0.04);
    const previousEnv = scene.environment;
    scene.environment = envRT.texture;

    roomEnv.dispose();
    pmremGenerator.dispose();

    return () => {
      scene.environment = previousEnv;
      envRT.dispose();
    };
  }, [gl, scene]);

  return null;
};

const StudioFloor: React.FC<{ isSoftwareGl: boolean }> = ({ isSoftwareGl }) => {
  const contactTexture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 128);
      grad.addColorStop(0, 'rgba(3, 7, 18, 0.72)');
      grad.addColorStop(0.55, 'rgba(3, 7, 18, 0.32)');
      grad.addColorStop(1, 'rgba(3, 7, 18, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 256, 256);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }, []);

  useEffect(() => {
    return () => {
      contactTexture.dispose();
    };
  }, [contactTexture]);

  return (
    <group name="studio-floor">
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.008, 0]} receiveShadow={!isSoftwareGl}>
        <circleGeometry args={[12, 48]} />
        <meshStandardMaterial color="#162235" roughness={0.88} metalness={0.12} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]}>
        <planeGeometry args={[4.4, 3.6]} />
        <meshBasicMaterial map={contactTexture} transparent depthWrite={false} />
      </mesh>
      <gridHelper args={[14, 28, '#283b59', '#1c2b42']} position={[0, 0.004, 0]} />
    </group>
  );
};

export interface CNCSceneHandle {
  zoomIn: () => void;
  zoomOut: () => void;
  resetView: () => void;
}

export interface CNCSceneProps {
  selectedSensor: CncSensorKey;
  onSelectSensor: (key: CncSensorKey) => void;
  latestPrediction: StoredPrediction | null;
  distributionCheck: TrainingDistributionCheck | null;
  panMode: boolean;
  spinSpindle: boolean;
  showHotspots: boolean;
}

interface InnerSceneProps extends CNCSceneProps {
  isSoftwareGl: boolean;
  glbStatus: GlbLoadStatus;
  onGlbError: () => void;
  onGlbLoaded: (meta: GlbLoadMetadata) => void;
  controlsRef: React.MutableRefObject<OrbitControlsImpl | null>;
  hotspotElementsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  leaderElementsRef: React.MutableRefObject<Record<string, HotspotLeaderRefs | undefined>>;
  onReadyInvalidate: (fn: () => void) => void;
}

const InnerScene: React.FC<InnerSceneProps> = ({
  selectedSensor,
  latestPrediction,
  panMode,
  spinSpindle,
  showHotspots,
  isSoftwareGl,
  glbStatus,
  onGlbError,
  onGlbLoaded,
  controlsRef,
  hotspotElementsRef,
  leaderElementsRef,
  onReadyInvalidate,
}) => {
  const { invalidate } = useThree();

  useEffect(() => {
    onReadyInvalidate(invalidate);
  }, [invalidate, onReadyInvalidate]);

  useEffect(() => {
    invalidate();
  }, [selectedSensor, showHotspots, latestPrediction, glbStatus, panMode, invalidate]);

  const selectedHotspot = useMemo(
    () => CNC_SENSOR_HOTSPOTS.find((h) => h.key === selectedSensor) ?? null,
    [selectedSensor]
  );

  const predictionStatus: 'normal' | 'failure' | 'none' = latestPrediction
    ? latestPrediction.response.prediction === 1
      ? 'failure'
      : 'normal'
    : 'none';

  const proceduralFallback = (
    <ProceduralCNCModel
      selectedComponent={selectedHotspot?.targetComponent ?? null}
      spinSpindle={spinSpindle}
      isSoftwareGl={isSoftwareGl}
      predictionStatus={predictionStatus}
    />
  );

  return (
    <>
      <color attach="background" args={['#0F1B2D']} />
      <fog attach="fog" args={['#0F1B2D', 12, 28]} />

      <StudioEnvironment />

      {/* 3-Point Studio Lighting Rig */}
      <hemisphereLight args={['#dbeafe', '#1e293b', 0.6]} />
      <directionalLight
        position={[5.2, 7.5, 4.8]}
        intensity={1.55}
        color="#fff7ed"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0005}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-4.8, 3.8, -4.5]} intensity={0.85} color="#93c5fd" />
      <pointLight position={[0, 1.45, 0.85]} intensity={0.55} distance={3.5} color="#f8fafc" />

      <StudioFloor isSoftwareGl={isSoftwareGl} />

      {glbStatus === 'loaded' ? (
        <ModelErrorBoundary onError={onGlbError} fallback={proceduralFallback}>
          <Suspense fallback={null}>
            <GLBCNCModel
              url={GLB_MODEL_URL}
              selectedComponent={selectedHotspot?.targetComponent ?? null}
              spinSpindle={spinSpindle}
              isSoftwareGl={isSoftwareGl}
              predictionStatus={predictionStatus}
              onLoaded={onGlbLoaded}
            />
          </Suspense>
        </ModelErrorBoundary>
      ) : glbStatus === 'missing' || glbStatus === 'error' ? (
        proceduralFallback
      ) : null}

      <HotspotProjector
        visible={showHotspots}
        hotspotElementsRef={hotspotElementsRef}
        leaderElementsRef={leaderElementsRef}
      />

      <OrbitControls
        ref={controlsRef}
        target={DEFAULT_CAMERA_TARGET}
        enableDamping={!isSoftwareGl}
        dampingFactor={0.06}
        enablePan
        enableZoom
        minDistance={2.2}
        maxDistance={9.5}
        minPolarAngle={0.22}
        maxPolarAngle={Math.PI / 2 - 0.04}
        mouseButtons={
          panMode
            ? {
                LEFT: THREE.MOUSE.PAN,
                MIDDLE: THREE.MOUSE.DOLLY,
                RIGHT: THREE.MOUSE.ROTATE,
              }
            : {
                LEFT: THREE.MOUSE.ROTATE,
                MIDDLE: THREE.MOUSE.DOLLY,
                RIGHT: THREE.MOUSE.PAN,
              }
        }
        onChange={() => invalidate()}
      />
    </>
  );
};

export const CNCScene = forwardRef<CNCSceneHandle, CNCSceneProps>((props, ref) => {
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const hotspotElementsRef = useRef<Record<string, HTMLDivElement | null>>({});
  const leaderElementsRef = useRef<Record<string, HotspotLeaderRefs | undefined>>({});
  const invalidateRef = useRef<() => void>(() => {});
  const [glbStatus, setGlbStatus] = useState<GlbLoadStatus>('checking');
  const [glbMeta, setGlbMeta] = useState<GlbLoadMetadata | null>(null);
  const [probeTrigger, setProbeTrigger] = useState<number>(0);

  const handleGlbLoaded = useCallback((meta: GlbLoadMetadata) => {
    setGlbMeta(meta);
    invalidateRef.current();
  }, []);

  const checkGlbAvailability = useCallback(async (signal: AbortSignal) => {
    setGlbStatus('checking');
    setGlbMeta(null);
    try {
      const response = await fetch(GLB_MODEL_URL, {
        method: 'GET',
        cache: 'no-cache',
        signal,
      });

      if (!response.ok) {
        if (!signal.aborted) setGlbStatus('missing');
        return;
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        if (!signal.aborted) setGlbStatus('missing');
        return;
      }

      let headerBytes: Uint8Array;
      if (response.body) {
        const reader = response.body.getReader();
        const chunks: Uint8Array[] = [];
        let total = 0;
        while (total < 12) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          chunks.push(value);
          total += value.byteLength;
        }
        void reader.cancel().catch(() => {});
        if (total < 12) {
          if (!signal.aborted) setGlbStatus('error');
          return;
        }
        headerBytes = new Uint8Array(12);
        let offset = 0;
        for (const chunk of chunks) {
          const copyLen = Math.min(chunk.byteLength, 12 - offset);
          headerBytes.set(chunk.subarray(0, copyLen), offset);
          offset += copyLen;
          if (offset >= 12) break;
        }
      } else {
        const buffer = await response.arrayBuffer();
        if (buffer.byteLength < 12) {
          if (!signal.aborted) setGlbStatus('error');
          return;
        }
        headerBytes = new Uint8Array(buffer, 0, 12);
      }

      const view = new DataView(headerBytes.buffer, headerBytes.byteOffset, 12);
      const magic = view.getUint32(0, true);
      const version = view.getUint32(4, true);
      if (magic === 0x46546c67 && version === 2) {
        if (!signal.aborted) setGlbStatus('loaded');
      } else {
        if (!signal.aborted) setGlbStatus('error');
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      if (!signal.aborted) setGlbStatus('error');
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void checkGlbAvailability(controller.signal);
    return () => controller.abort();
  }, [checkGlbAvailability, probeTrigger]);

  useImperativeHandle(
    ref,
    () => ({
      zoomIn: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        const cam = controls.object;
        _vecDir.subVectors(cam.position, controls.target);
        const dist = _vecDir.length();
        const nextDist = Math.max(2.2, dist * 0.84);
        _vecDir.setLength(nextDist);
        cam.position.copy(controls.target).add(_vecDir);
        controls.update();
        invalidateRef.current();
      },
      zoomOut: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        const cam = controls.object;
        _vecDir.subVectors(cam.position, controls.target);
        const dist = _vecDir.length();
        const nextDist = Math.min(9.5, dist * 1.18);
        _vecDir.setLength(nextDist);
        cam.position.copy(controls.target).add(_vecDir);
        controls.update();
        invalidateRef.current();
      },
      resetView: () => {
        const controls = controlsRef.current;
        if (!controls) return;
        controls.object.position.set(...DEFAULT_CAMERA_POSITION);
        controls.target.set(...DEFAULT_CAMERA_TARGET);
        controls.update();
        invalidateRef.current();
      },
    }),
    []
  );

  return (
    <div
      data-testid="cnc-canvas-container"
      data-glb-status={glbStatus}
      data-glb-rendered={String(glbStatus === 'loaded' && Boolean(glbMeta && glbMeta.meshCount > 0))}
      data-glb-mesh-count={glbMeta?.meshCount ?? 0}
      data-software-gl={String(isSoftwareGl)}
      className="relative w-full h-[320px] sm:h-[390px] lg:h-[430px] bg-[#0F1B2D] overflow-hidden select-none"
    >
      <Canvas
        frameloop={isSoftwareGl || !props.spinSpindle ? 'demand' : 'always'}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        shadows={!isSoftwareGl}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 0.96,
        }}
        camera={{
          position: DEFAULT_CAMERA_POSITION,
          fov: 38,
          near: 0.1,
          far: 60,
        }}
      >
        <InnerScene
          {...props}
          isSoftwareGl={isSoftwareGl}
          glbStatus={glbStatus}
          onGlbError={() => {
            setGlbMeta(null);
            setGlbStatus('error');
          }}
          onGlbLoaded={handleGlbLoaded}
          controlsRef={controlsRef}
          hotspotElementsRef={hotspotElementsRef}
          leaderElementsRef={leaderElementsRef}
          onReadyInvalidate={(fn) => {
            invalidateRef.current = fn;
          }}
        />
      </Canvas>

      {/* Accessible 3D-Projected Hotspot Buttons */}
      <HotspotOverlay
        visible={props.showHotspots}
        selectedSensor={props.selectedSensor}
        onSelectSensor={props.onSelectSensor}
        latestPrediction={props.latestPrediction}
        distributionCheck={props.distributionCheck}
        hotspotElementsRef={hotspotElementsRef}
        leaderElementsRef={leaderElementsRef}
      />

      {/* Top-Left Machine Designation Tag */}
      <div className="pointer-events-none absolute top-3 left-3 z-10 flex flex-col gap-1 max-w-[260px]">
        <div className="bg-[#0B1424]/92 border border-slate-600/70 rounded-lg px-2.5 py-1.5 shadow-md">
          <div className="text-[11px] font-bold text-white leading-tight">
            CNC Vertical Machining Centre
          </div>
          <div className="text-[10px] text-slate-300 leading-tight mt-0.5">
            Reference Machine Model · Illustrative 3D Asset
          </div>
        </div>
      </div>

      {/* Loading GLB indicator */}
      {(glbStatus === 'checking' || (glbStatus === 'loaded' && !glbMeta)) && (
        <div className="absolute bottom-3 left-3 z-20 flex items-center gap-2 bg-[#0B1424]/95 border border-slate-600/70 rounded-lg px-3 py-1.5 text-[11px] text-slate-200 shadow-md">
          <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-400" />
          <span>
            {glbStatus === 'checking'
              ? 'Checking 3D CNC asset...'
              : 'Loading CNC Vertical Machining Centre GLB...'}
          </span>
        </div>
      )}

      {/* Explicit Graceful GLB Fallback / Failure Notice */}
      {(glbStatus === 'missing' || glbStatus === 'error') && (
        <div
          role="status"
          className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md z-20 flex items-center justify-between gap-2.5 bg-[#0B1424]/95 border border-amber-400/40 rounded-xl px-3 py-2 text-[11px] text-amber-100 shadow-lg"
        >
          <div className="flex items-start gap-2 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
            <span className="leading-snug">
              {glbStatus === 'missing'
                ? 'Local GLB asset missing at public/models/cnc-vertical-machining-centre4.glb — displaying procedural 3D CNC reference.'
                : 'Unable to parse public/models/cnc-vertical-machining-centre4.glb — displaying procedural 3D CNC reference.'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setProbeTrigger((n) => n + 1)}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-semibold text-white shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Subtle Navigation Hint (bottom-right) */}
      <div className="pointer-events-none hidden sm:block absolute bottom-3 right-3 z-10 bg-[#0B1424]/88 border border-slate-700/80 rounded-lg px-2.5 py-1 text-[10px] text-slate-300">
        {props.panMode
          ? 'Drag to pan · Scroll to zoom'
          : 'Drag to orbit · Scroll to zoom · Right-drag to pan'}
      </div>
    </div>
  );
});

CNCScene.displayName = 'CNCScene';
