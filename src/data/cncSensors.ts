import type { PredictRequest } from '../services/predictionService';

export type CncSensorKey = keyof PredictRequest;

export type CncTargetComponent =
  | 'enclosure'
  | 'workpiece'
  | 'spindle'
  | 'spindleMotor'
  | 'controllerTool';

export interface CncSensorHotspotSpec {
  key: CncSensorKey;
  label: string;
  unit: string;
  shortLabel: string;
  targetComponent: CncTargetComponent;
  position: [number, number, number];
  labelPosition: [number, number, number];
  conceptualPlacement: string;
  measurementConcept: string;
  sourceDescription: string;
  isControllerCounter?: boolean;
}

export interface FeatureTrainingStats {
  label: string;
  unit: string;
  mean: number;
  std: number;
  observedMin: number;
  observedMax: number;
}

/**
 * Published summary statistics for the 5 continuous process features in the
 * AI4I 2020 Predictive Maintenance Dataset (10,000 synthetic milling records).
 * Used strictly to flag inputs that differ substantially from training data.
 */
export const AI4I_TRAINING_STATS: Record<CncSensorKey, FeatureTrainingStats> = {
  air_temperature: {
    label: 'Air Temperature',
    unit: 'K',
    mean: 300.0049,
    std: 2.0002,
    observedMin: 295.3,
    observedMax: 304.5,
  },
  process_temperature: {
    label: 'Process Temperature',
    unit: 'K',
    mean: 310.0056,
    std: 1.4837,
    observedMin: 305.7,
    observedMax: 313.8,
  },
  rotational_speed: {
    label: 'Rotational Speed',
    unit: 'rpm',
    mean: 1538.7761,
    std: 179.2841,
    observedMin: 1168,
    observedMax: 2886,
  },
  torque: {
    label: 'Torque',
    unit: 'Nm',
    mean: 39.9869,
    std: 9.9689,
    observedMin: 3.8,
    observedMax: 76.6,
  },
  tool_wear: {
    label: 'Tool Wear',
    unit: 'min',
    mean: 107.951,
    std: 63.6541,
    observedMin: 0,
    observedMax: 253,
  },
};

export const CNC_SENSOR_HOTSPOTS: readonly CncSensorHotspotSpec[] = [
  {
    key: 'air_temperature',
    label: 'Air Temperature',
    unit: 'K',
    shortLabel: 'Air Temp',
    targetComponent: 'enclosure',
    position: [-0.67, 1.38, 0.3],
    labelPosition: [-0.95, 1.48, 0.34],
    conceptualPlacement: 'Near the upper-left exterior of the CNC machine enclosure',
    measurementConcept: 'Conceptual ambient temperature probe or RTD',
    sourceDescription:
      'Manually entered on the Predict page (or sampled from AI4I 2020 test inputs); physical RTD hardware is not connected.',
  },
  {
    key: 'process_temperature',
    label: 'Process Temperature',
    unit: 'K',
    shortLabel: 'Process Temp',
    targetComponent: 'workpiece',
    position: [0.1, 0.84, -0.14],
    labelPosition: [0.42, 0.48, 0.42],
    conceptualPlacement:
      'Inside the machining chamber near the spindle/workpiece cutting zone (visible through the viewing window)',
    measurementConcept: 'Conceptual process-temperature measurement inside machining area',
    sourceDescription:
      'Manually entered on the Predict page; physical thermal sensors are not connected in this prototype.',
  },
  {
    key: 'rotational_speed',
    label: 'Rotational Speed',
    unit: 'rpm',
    shortLabel: 'Spindle Speed',
    targetComponent: 'spindle',
    position: [0.064, 1.16, -0.24],
    labelPosition: [0.7, 1.18, -0.22],
    conceptualPlacement:
      'Directly near the vertical spindle head and rotating spindle assembly inside the upper machining chamber',
    measurementConcept: 'Conceptual rotary encoder or spindle-drive speed feedback',
    sourceDescription:
      'Manually entered on the Predict page and forwarded to the FastAPI StandardScaler + NeuroGuard MLP backend.',
  },
  {
    key: 'torque',
    label: 'Torque',
    unit: 'Nm',
    shortLabel: 'Spindle Torque',
    targetComponent: 'spindleMotor',
    position: [0.066, 1.5, -0.466],
    labelPosition: [0.38, 1.66, -0.54],
    conceptualPlacement:
      'Near the upper spindle motor and drive housing above/behind the spindle-head assembly',
    measurementConcept: 'Conceptual torque transducer or drive load telemetry',
    sourceDescription:
      'Manually entered on the Predict page; represents mechanical load fed into the trained PyTorch MLP.',
  },
  {
    key: 'tool_wear',
    label: 'Tool Wear',
    unit: 'min',
    shortLabel: 'Tool Wear',
    targetComponent: 'controllerTool',
    position: [-0.305, 1.18, -0.28],
    labelPosition: [-0.92, 0.68, 0.28],
    conceptualPlacement:
      'Near the cutting tool holder and automatic tool-changing (ATC) magazine area (tracked by CNC controller)',
    measurementConcept:
      'Accumulated cutting-tool usage time tracked as a tool-life counter in the CNC controller',
    sourceDescription:
      'In the AI4I 2020 dataset, Tool Wear [min] represents accumulated usage time rather than a direct physical wear transducer.',
    isControllerCounter: true,
  },
];

export const OUT_OF_DISTRIBUTION_WARNING =
  'Input differs substantially from training data. Interpret this prediction cautiously.';

export interface DistributionOutlier {
  key: CncSensorKey;
  label: string;
  unit: string;
  value: number;
  zScore: number;
  observedMin: number;
  observedMax: number;
  reason: 'outside-observed-range' | 'high-z-score';
}

export interface TrainingDistributionCheck {
  isOutOfDistribution: boolean;
  outliers: DistributionOutlier[];
  warningMessage: string | null;
}

/**
 * Evaluates whether a 5-feature sensor input vector differs substantially from
 * the AI4I 2020 training distribution (|z| > 3.0 or outside observed dataset bounds).
 * Never mutates or overrides the model's prediction or classification.
 */
export function evaluateTrainingDistribution(
  input: PredictRequest
): TrainingDistributionCheck {
  const outliers: DistributionOutlier[] = [];
  const keys = Object.keys(AI4I_TRAINING_STATS) as CncSensorKey[];

  for (const key of keys) {
    const stats = AI4I_TRAINING_STATS[key];
    const value = input[key];
    if (!Number.isFinite(value)) continue;

    const zScore = Math.abs(value - stats.mean) / stats.std;
    const outsideRange = value < stats.observedMin || value > stats.observedMax;

    if (outsideRange || zScore > 3.0) {
      outliers.push({
        key,
        label: stats.label,
        unit: stats.unit,
        value,
        zScore: Number(zScore.toFixed(2)),
        observedMin: stats.observedMin,
        observedMax: stats.observedMax,
        reason: outsideRange ? 'outside-observed-range' : 'high-z-score',
      });
    }
  }

  const isOutOfDistribution = outliers.length > 0;
  return {
    isOutOfDistribution,
    outliers,
    warningMessage: isOutOfDistribution ? OUT_OF_DISTRIBUTION_WARNING : null,
  };
}

export function formatSensorValue(
  key: CncSensorKey,
  request: PredictRequest | null | undefined
): string {
  if (!request) return 'Not evaluated yet';
  const value = request[key];
  const unit = AI4I_TRAINING_STATS[key].unit;
  return Number.isFinite(value) ? `${value} ${unit}` : 'Unavailable';
}
