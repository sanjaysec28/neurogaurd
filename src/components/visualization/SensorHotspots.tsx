import React, { useEffect } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CNC_SENSOR_HOTSPOTS,
  CncSensorKey,
  TrainingDistributionCheck,
  formatSensorValue,
} from '../../data/cncSensors';
import type { StoredPrediction } from '../../services/predictionService';

const _projVec = new THREE.Vector3();
const _objPos = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();

interface HotspotProjectorProps {
  visible: boolean;
  hotspotElementsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
}

/**
 * Projects 3D sensor hotspot anchors into 2D CSS pixel transforms on regular DOM nodes,
 * avoiding nested ReactDOM roots inside R3F and keeping all hotspots accessible in the DOM.
 */
export const HotspotProjector: React.FC<HotspotProjectorProps> = ({
  visible,
  hotspotElementsRef,
}) => {
  const { camera, size } = useThree();

  const syncPositions = () => {
    if (!visible) return;
    camera.updateMatrixWorld();
    _camPos.setFromMatrixPosition(camera.matrixWorld);
    camera.getWorldDirection(_camDir);

    const halfW = size.width * 0.5;
    const halfH = size.height * 0.5;

    for (const spot of CNC_SENSOR_HOTSPOTS) {
      const el = hotspotElementsRef.current[spot.key];
      if (!el) continue;

      _objPos.set(spot.position[0], spot.position[1], spot.position[2]);
      const deltaAngle = _projVec.copy(_objPos).sub(_camPos).angleTo(_camDir);
      if (deltaAngle > Math.PI * 0.5) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        continue;
      }

      _projVec.copy(_objPos).project(camera);
      const x = _projVec.x * halfW + halfW;
      const y = -_projVec.y * halfH + halfH;

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  };

  useEffect(() => {
    syncPositions();
  });

  useFrame(() => {
    syncPositions();
  });

  return null;
};

interface HotspotOverlayProps {
  visible: boolean;
  selectedSensor: CncSensorKey;
  onSelectSensor: (key: CncSensorKey) => void;
  latestPrediction: StoredPrediction | null;
  distributionCheck: TrainingDistributionCheck | null;
  hotspotElementsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
}

export const HotspotOverlay: React.FC<HotspotOverlayProps> = ({
  visible,
  selectedSensor,
  onSelectSensor,
  latestPrediction,
  distributionCheck,
  hotspotElementsRef,
}) => {
  if (!visible) return null;

  const outlierKeys = new Set(distributionCheck?.outliers.map((o) => o.key) ?? []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      aria-label="3D CNC sensor hotspots"
    >
      {CNC_SENSOR_HOTSPOTS.map((hotspot, index) => {
        const isSelected = selectedSensor === hotspot.key;
        const isOutlier = outlierKeys.has(hotspot.key);
        const readingText = formatSensorValue(hotspot.key, latestPrediction?.request);

        return (
          <div
            key={hotspot.key}
            ref={(node) => {
              hotspotElementsRef.current[hotspot.key] = node;
            }}
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              transform: 'translate3d(-999px, -999px, 0)',
            }}
            className="group select-none"
          >
            <button
              type="button"
              onClick={() => onSelectSensor(hotspot.key)}
              aria-label={`Inspect ${hotspot.label} (${hotspot.unit})`}
              aria-pressed={isSelected}
              data-sensor-hotspot={hotspot.key}
              className={`pointer-events-auto flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border shadow-md transition-transform cursor-pointer whitespace-nowrap focus:outline-none focus:ring-2 focus:ring-sky-400 ${
                isSelected
                  ? 'bg-[#2563EB] text-white border-white ring-2 ring-sky-300/60 scale-105'
                  : isOutlier
                  ? 'bg-[#78350F] text-amber-100 border-amber-300/70 hover:bg-[#92400E]'
                  : 'bg-[#0F1B2D]/92 text-slate-100 border-slate-400/50 hover:bg-[#163B65] hover:border-sky-300'
              }`}
            >
              <span
                className={`w-4 h-4 rounded-full text-[10px] font-mono flex items-center justify-center shrink-0 ${
                  isSelected
                    ? 'bg-white text-[#2563EB]'
                    : isOutlier
                    ? 'bg-amber-400 text-[#0F1B2D]'
                    : 'bg-sky-400/20 text-sky-200'
                }`}
              >
                {index + 1}
              </span>
              <span>{hotspot.shortLabel}</span>
            </button>

            {/* Hover / Focus Tooltip */}
            <div
              role="tooltip"
              className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-52 bg-[#0B1424] text-white border border-slate-600/80 rounded-xl p-2.5 shadow-xl z-30"
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-bold text-white truncate">
                  {hotspot.label} [{hotspot.unit}]
                </span>
                {hotspot.isControllerCounter && (
                  <span className="text-[9px] font-semibold uppercase tracking-wide px-1.5 py-0.5 rounded bg-slate-700 text-slate-200 shrink-0">
                    Counter
                  </span>
                )}
              </div>
              <div className="text-[11px] font-mono text-sky-300">{readingText}</div>
              <div className="text-[10px] text-slate-300 mt-1 leading-snug">
                {hotspot.measurementConcept}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
