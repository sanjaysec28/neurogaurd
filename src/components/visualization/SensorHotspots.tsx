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
const _anchorPos = new THREE.Vector3();
const _labelPos = new THREE.Vector3();
const _camPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();

export interface HotspotLeaderRefs {
  line: SVGLineElement | null;
  dot: SVGCircleElement | null;
}

interface HotspotProjectorProps {
  visible: boolean;
  hotspotElementsRef: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  leaderElementsRef: React.MutableRefObject<Record<string, HotspotLeaderRefs | undefined>>;
}

/**
 * Projects 3D sensor component anchors and 3D label positions into 2D CSS/SVG overlay coordinates,
 * keeping labels and thin leader lines locked to the CNC GLB geometry during orbit, zoom, pan, and resize.
 */
export const HotspotProjector: React.FC<HotspotProjectorProps> = ({
  visible,
  hotspotElementsRef,
  leaderElementsRef,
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
      const leader = leaderElementsRef.current[spot.key];
      if (!el) continue;

      _anchorPos.set(spot.position[0], spot.position[1], spot.position[2]);
      _labelPos.set(spot.labelPosition[0], spot.labelPosition[1], spot.labelPosition[2]);

      const anchorDeltaAngle = _projVec.copy(_anchorPos).sub(_camPos).angleTo(_camDir);
      const labelDeltaAngle = _projVec.copy(_labelPos).sub(_camPos).angleTo(_camDir);

      if (anchorDeltaAngle > Math.PI * 0.5 || labelDeltaAngle > Math.PI * 0.5) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
        if (leader?.line) leader.line.style.opacity = '0';
        if (leader?.dot) leader.dot.style.opacity = '0';
        continue;
      }

      _projVec.copy(_anchorPos).project(camera);
      const ax = _projVec.x * halfW + halfW;
      const ay = -_projVec.y * halfH + halfH;

      _projVec.copy(_labelPos).project(camera);
      const lx = _projVec.x * halfW + halfW;
      const ly = -_projVec.y * halfH + halfH;

      el.style.opacity = '1';
      el.style.pointerEvents = 'auto';
      el.style.transform = `translate3d(${lx.toFixed(1)}px, ${ly.toFixed(1)}px, 0) translate(-50%, -50%)`;

      if (leader?.line) {
        leader.line.setAttribute('x1', ax.toFixed(1));
        leader.line.setAttribute('y1', ay.toFixed(1));
        leader.line.setAttribute('x2', lx.toFixed(1));
        leader.line.setAttribute('y2', ly.toFixed(1));
        leader.line.style.opacity = '1';
      }
      if (leader?.dot) {
        leader.dot.setAttribute('cx', ax.toFixed(1));
        leader.dot.setAttribute('cy', ay.toFixed(1));
        leader.dot.style.opacity = '1';
      }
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
  leaderElementsRef: React.MutableRefObject<Record<string, HotspotLeaderRefs | undefined>>;
}

export const HotspotOverlay: React.FC<HotspotOverlayProps> = ({
  visible,
  selectedSensor,
  onSelectSensor,
  latestPrediction,
  distributionCheck,
  hotspotElementsRef,
  leaderElementsRef,
}) => {
  if (!visible) return null;

  const outlierKeys = new Set(distributionCheck?.outliers.map((o) => o.key) ?? []);

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden z-10"
      aria-label="3D CNC sensor hotspots"
    >
      {/* Thin SVG leader lines linking 3D CNC component anchors to their labels */}
      <svg
        className="pointer-events-none absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        {CNC_SENSOR_HOTSPOTS.map((hotspot) => {
          const isSelected = selectedSensor === hotspot.key;
          const isOutlier = outlierKeys.has(hotspot.key);
          const strokeColor = isSelected
            ? 'rgba(56, 189, 248, 0.95)'
            : isOutlier
            ? 'rgba(251, 191, 36, 0.85)'
            : 'rgba(148, 163, 184, 0.72)';
          const dotFill = isSelected
            ? '#38bdf8'
            : isOutlier
            ? '#fbbf24'
            : '#7dd3fc';

          return (
            <g key={`leader-${hotspot.key}`}>
              <line
                ref={(node) => {
                  const current = leaderElementsRef.current[hotspot.key] ?? { line: null, dot: null };
                  leaderElementsRef.current[hotspot.key] = { ...current, line: node };
                }}
                x1="-999"
                y1="-999"
                x2="-999"
                y2="-999"
                stroke={strokeColor}
                strokeWidth={isSelected ? 1.6 : 1.15}
                strokeDasharray={isSelected ? undefined : '2.5 2.5'}
                style={{ opacity: 0 }}
              />
              <circle
                ref={(node) => {
                  const current = leaderElementsRef.current[hotspot.key] ?? { line: null, dot: null };
                  leaderElementsRef.current[hotspot.key] = { ...current, dot: node };
                }}
                cx="-999"
                cy="-999"
                r={isSelected ? 4 : 3.2}
                fill={dotFill}
                stroke="#0B1424"
                strokeWidth={1.25}
                style={{ opacity: 0 }}
              />
            </g>
          );
        })}
      </svg>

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
