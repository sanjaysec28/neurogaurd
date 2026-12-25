import React from 'react';
import {
  AlertTriangle,
  Cpu,
  Gauge,
  Info,
  Thermometer,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  AI4I_TRAINING_STATS,
  CNC_SENSOR_HOTSPOTS,
  CncSensorKey,
  TrainingDistributionCheck,
  formatSensorValue,
} from '../../data/cncSensors';
import type { StoredPrediction } from '../../services/predictionService';

interface SensorDetailPanelProps {
  selectedSensor: CncSensorKey;
  onSelectSensor: (key: CncSensorKey) => void;
  latestPrediction: StoredPrediction | null;
  distributionCheck: TrainingDistributionCheck | null;
}

function getSensorIcon(key: CncSensorKey) {
  switch (key) {
    case 'air_temperature':
    case 'process_temperature':
      return <Thermometer className="w-4 h-4" />;
    case 'rotational_speed':
      return <Gauge className="w-4 h-4" />;
    case 'torque':
      return <Zap className="w-4 h-4" />;
    case 'tool_wear':
      return <Wrench className="w-4 h-4" />;
  }
}

export const SensorDetailPanel: React.FC<SensorDetailPanelProps> = ({
  selectedSensor,
  onSelectSensor,
  latestPrediction,
  distributionCheck,
}) => {
  const hotspot =
    CNC_SENSOR_HOTSPOTS.find((h) => h.key === selectedSensor) ?? CNC_SENSOR_HOTSPOTS[0];
  const stats = AI4I_TRAINING_STATS[hotspot.key];
  const outlier = distributionCheck?.outliers.find((o) => o.key === hotspot.key);
  const readingText = formatSensorValue(hotspot.key, latestPrediction?.request);

  return (
    <div className="bg-[#F7F9FC] border border-[#E5EAF1] rounded-xl p-3.5 space-y-3">
      {/* Quick Sensor Selector Tabs */}
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Select CNC feature">
        {CNC_SENSOR_HOTSPOTS.map((item, idx) => {
          const active = item.key === hotspot.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => onSelectSensor(item.key)}
              aria-pressed={active}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer border ${
                active
                  ? 'bg-[#163B65] text-white border-[#163B65]'
                  : 'bg-white text-[#64748B] border-[#E5EAF1] hover:text-[#172B4D] hover:border-[#CBD5E1]'
              }`}
            >
              {idx + 1}. {item.shortLabel}
            </button>
          );
        })}
      </div>

      {/* Selected Feature Card */}
      <div className="bg-white border border-[#E5EAF1] rounded-xl p-3 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
              {getSensorIcon(hotspot.key)}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#172B4D] truncate">
                {hotspot.label} [{hotspot.unit}]
              </div>
              <div className="text-[11px] text-[#64748B] flex items-center gap-1">
                {hotspot.isControllerCounter ? (
                  <>
                    <Cpu className="w-3 h-3 text-[#2563EB] shrink-0" />
                    <span>CNC Controller Counter</span>
                  </>
                ) : (
                  <span>Conceptual Sensor Reference</span>
                )}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] uppercase tracking-wide text-[#64748B] font-semibold">
              Latest Input
            </div>
            <div
              data-testid="selected-sensor-value"
              className="text-xs font-mono font-bold text-[#172B4D] tabular-nums"
            >
              {readingText}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-1.5 text-[11px] pt-2 border-t border-[#E5EAF1]">
          <div>
            <span className="font-semibold text-[#172B4D]">Placement: </span>
            <span className="text-[#64748B]">{hotspot.conceptualPlacement}</span>
          </div>
          <div>
            <span className="font-semibold text-[#172B4D]">Measurement concept: </span>
            <span className="text-[#64748B]">{hotspot.measurementConcept}</span>
          </div>
          <div>
            <span className="font-semibold text-[#172B4D]">AI4I 2020 reference range: </span>
            <span className="font-mono text-[#172B4D]">
              {stats.observedMin}–{stats.observedMax} {stats.unit}
            </span>
            <span className="text-[#64748B]"> (mean {stats.mean.toFixed(1)})</span>
          </div>
        </div>

        <div className="flex items-start gap-2 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1] px-2.5 py-2 text-[11px] text-[#64748B]">
          <Info className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
          <span className="leading-snug">{hotspot.sourceDescription}</span>
        </div>

        {outlier && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-2 text-[11px] text-amber-900"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
            <span>
              Evaluated value ({outlier.value} {outlier.unit}) differs substantially from the AI4I
              2020 training distribution (|z| = {outlier.zScore}).
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
