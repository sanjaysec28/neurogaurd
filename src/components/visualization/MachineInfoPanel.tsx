import React from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Clock,
  Cpu,
  Info,
  ShieldAlert,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { Badge } from '../common/Badge';
import {
  CNC_SENSOR_HOTSPOTS,
  CncSensorKey,
  TrainingDistributionCheck,
  formatSensorValue,
} from '../../data/cncSensors';
import type { StoredPrediction } from '../../services/predictionService';

interface MachineInfoPanelProps {
  latestPrediction: StoredPrediction | null;
  distributionCheck: TrainingDistributionCheck | null;
  selectedSensor: CncSensorKey;
  onSelectSensor: (key: CncSensorKey) => void;
}

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const MachineInfoPanel: React.FC<MachineInfoPanelProps> = ({
  latestPrediction,
  distributionCheck,
  selectedSensor,
  onSelectSensor,
}) => {
  const isFailure = latestPrediction ? latestPrediction.response.prediction === 1 : false;

  return (
    <div className="bg-white border border-[#E5EAF1] rounded-xl p-3.5 flex flex-col justify-between gap-3">
      <div className="space-y-3">
        {/* Machine Identity & Honest Disconnection Label */}
        <div className="space-y-1.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="text-sm font-bold text-[#172B4D] leading-tight">
                CNC Vertical Machining Centre
              </h4>
              <p className="text-[11px] text-[#64748B]">
                Reference Machine Model · Illustrative 3D Asset
              </p>
            </div>
            <Badge variant="neutral">Reference</Badge>
          </div>

          <div className="flex items-start gap-2 rounded-lg bg-[#F7F9FC] border border-[#E5EAF1] px-2.5 py-2 text-[11px] text-[#475569]">
            <Info className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
            <span className="leading-snug font-medium">
              Reference CNC Machine – Physical Sensor Connection Not Available
            </span>
          </div>
        </div>

        {/* Prediction Sync Section */}
        {!latestPrediction ? (
          <div
            data-testid="cnc-empty-prediction"
            className="rounded-xl bg-[#F7F9FC] border border-dashed border-[#CBD5E1] p-4 text-center space-y-2.5"
          >
            <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center mx-auto">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#172B4D]">No prediction available yet</div>
              <p className="text-[11px] text-[#64748B] mt-1 leading-snug">
                Evaluate sensor values on the Predict page to display the latest evaluated input on
                this CNC reference model.
              </p>
            </div>
            <Link
              to="/predict"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
            >
              <span>Go to Predict</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : (
          <div data-testid="cnc-synced-prediction" className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
              <span className="font-semibold text-[#172B4D]">Last Prediction</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3 shrink-0" />
                {formatTimestamp(latestPrediction.timestamp)}
              </span>
            </div>

            <div
              className={`rounded-xl border p-2.5 space-y-1.5 ${
                isFailure
                  ? 'bg-[#DC5252]/5 border-[#DC5252]/25'
                  : 'bg-[#16A36A]/5 border-[#16A36A]/25'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#172B4D]">
                  {isFailure ? (
                    <ShieldAlert className="w-4 h-4 text-[#DC5252]" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 text-[#16A36A]" />
                  )}
                  <span>{latestPrediction.response.status}</span>
                </span>
                <Badge variant={isFailure ? 'critical' : 'success'}>
                  Class {latestPrediction.response.prediction}
                </Badge>
              </div>

              <div className="flex items-center justify-between text-[11px] text-[#64748B]">
                <span>
                  Failure Risk:{' '}
                  <strong className="font-mono text-[#172B4D] tabular-nums">
                    {latestPrediction.response.failure_percentage}%
                  </strong>
                </span>
                <span>
                  p ={' '}
                  <strong className="font-mono text-[#172B4D] tabular-nums">
                    {latestPrediction.response.failure_probability}
                  </strong>
                </span>
              </div>

              <div className="flex items-center gap-1 text-[10px] text-[#64748B]">
                <Cpu className="w-3 h-3 shrink-0" />
                <span>Model: {latestPrediction.response.model}</span>
              </div>
            </div>

            {/* Out-of-Distribution Warning Banner (never alters model output) */}
            {distributionCheck?.isOutOfDistribution && distributionCheck.warningMessage && (
              <div
                role="alert"
                data-testid="ood-warning-banner"
                className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-300 px-2.5 py-2 text-[11px] text-amber-900"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                <span className="leading-snug font-medium">{distributionCheck.warningMessage}</span>
              </div>
            )}

            {/* Latest Evaluated Input Table (click row to inspect hotspot) */}
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wide text-[#64748B] mb-1.5">
                Latest Evaluated Input
              </div>
              <div className="rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] bg-[#F7F9FC]">
                {CNC_SENSOR_HOTSPOTS.map((spot) => {
                  const active = spot.key === selectedSensor;
                  return (
                    <button
                      key={spot.key}
                      type="button"
                      onClick={() => onSelectSensor(spot.key)}
                      className={`w-full px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-left transition-colors cursor-pointer ${
                        active ? 'bg-[#E8F1FF]/70 font-semibold' : 'hover:bg-white'
                      }`}
                    >
                      <span className="text-[#475569] truncate">{spot.label}</span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums shrink-0">
                        {formatSensorValue(spot.key, latestPrediction.request)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {latestPrediction && (
        <Link
          to="/predict"
          className="w-full py-2 px-3 rounded-xl bg-[#163B65] hover:bg-[#112d4e] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Run New Evaluation</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
};
