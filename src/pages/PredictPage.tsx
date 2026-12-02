import React, { useMemo, useState } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import {
  predictMachineFailure,
  PredictionApiError,
  PredictRequest,
  PredictResponse,
  saveLatestPrediction,
} from '../services/predictionService';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Gauge,
  Loader2,
  Play,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  Thermometer,
  Wrench,
  Zap,
} from 'lucide-react';

interface FeatureFieldConfig {
  key: keyof PredictRequest;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  sliderMin: number;
  sliderMax: number;
  helper: string;
  icon: React.ComponentType<{ className?: string }>;
}

const FEATURE_FIELDS: FeatureFieldConfig[] = [
  {
    key: 'air_temperature',
    label: 'Air Temperature',
    unit: 'K',
    min: 200,
    max: 450,
    step: 0.1,
    sliderMin: 290,
    sliderMax: 315,
    helper: 'Ambient factory air temperature around machine (typical AI4I: 295–305 K).',
    icon: Thermometer,
  },
  {
    key: 'process_temperature',
    label: 'Process Temperature',
    unit: 'K',
    min: 200,
    max: 500,
    step: 0.1,
    sliderMin: 300,
    sliderMax: 325,
    helper: 'Internal machining process temperature (typical AI4I: 305–315 K).',
    icon: Thermometer,
  },
  {
    key: 'rotational_speed',
    label: 'Rotational Speed',
    unit: 'rpm',
    min: 0,
    max: 10000,
    step: 1,
    sliderMin: 1000,
    sliderMax: 3000,
    helper: 'Spindle / shaft rotational velocity (typical AI4I: 1,100–2,900 rpm).',
    icon: Gauge,
  },
  {
    key: 'torque',
    label: 'Torque',
    unit: 'Nm',
    min: 0,
    max: 300,
    step: 0.1,
    sliderMin: 5,
    sliderMax: 90,
    helper: 'Mechanical torque load applied during operation (typical AI4I: 10–80 Nm).',
    icon: Activity,
  },
  {
    key: 'tool_wear',
    label: 'Tool Wear',
    unit: 'min',
    min: 0,
    max: 1000,
    step: 1,
    sliderMin: 0,
    sliderMax: 260,
    helper: 'Cumulative cutting tool usage time (typical AI4I: 0–255 min).',
    icon: Wrench,
  },
];

const DEFAULT_INPUTS: Record<keyof PredictRequest, string> = {
  air_temperature: '300.0',
  process_temperature: '310.0',
  rotational_speed: '1500.0',
  torque: '40.0',
  tool_wear: '100.0',
};

const HIGH_STRESS_INPUTS: Record<keyof PredictRequest, string> = {
  air_temperature: '304.0',
  process_temperature: '313.0',
  rotational_speed: '1250.0',
  torque: '72.0',
  tool_wear: '220.0',
};

export const PredictPage: React.FC = () => {
  const [formValues, setFormValues] = useState<Record<keyof PredictRequest, string>>(DEFAULT_INPUTS);
  const [validationErrors, setValidationErrors] = useState<
    Partial<Record<keyof PredictRequest, string>>
  >({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictResponse | null>(null);
  const [lastSubmittedPayload, setLastSubmittedPayload] = useState<PredictRequest | null>(null);

  const validateAndBuildPayload = (): PredictRequest | null => {
    const errors: Partial<Record<keyof PredictRequest, string>> = {};
    const parsed: Partial<PredictRequest> = {};

    for (const field of FEATURE_FIELDS) {
      const raw = formValues[field.key].trim();
      if (raw === '') {
        errors[field.key] = `${field.label} is required.`;
        continue;
      }
      const num = Number(raw);
      if (!Number.isFinite(num)) {
        errors[field.key] = `${field.label} must be a valid number.`;
        continue;
      }
      if (num < field.min || num > field.max) {
        errors[field.key] = `Must be between ${field.min} and ${field.max} ${field.unit}.`;
        continue;
      }
      parsed[field.key] = num;
    }

    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) {
      return null;
    }

    return parsed as PredictRequest;
  };

  const isDirtySinceLastPrediction = useMemo(() => {
    if (!result || !lastSubmittedPayload) return false;
    return FEATURE_FIELDS.some((field) => {
      const current = Number(formValues[field.key]);
      return !Number.isFinite(current) || current !== lastSubmittedPayload[field.key];
    });
  }, [formValues, lastSubmittedPayload, result]);

  const runPrediction = async (payloadToSend?: PredictRequest) => {
    const payload = payloadToSend ?? validateAndBuildPayload();
    if (!payload) return;

    setLoading(true);
    setApiError(null);

    try {
      const response = await predictMachineFailure(payload);
      saveLatestPrediction(payload, response);
      setResult(response);
      setLastSubmittedPayload(payload);
    } catch (err) {
      const message =
        err instanceof PredictionApiError
          ? err.message
          : 'An unexpected error occurred while running prediction.';
      setApiError(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runPrediction();
  };

  const handleFieldChange = (key: keyof PredictRequest, value: string) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
    if (validationErrors[key]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (apiError) {
      setApiError(null);
    }
  };

  const applyPreset = (preset: Record<keyof PredictRequest, string>) => {
    setFormValues(preset);
    setValidationErrors({});
    setApiError(null);
  };

  const handleExportJson = () => {
    if (!result) return;
    const blob = new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `neuroguard-prediction-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const isFailurePrediction = result ? result.prediction === 1 : false;

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page Heading */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="info">Live FastAPI Inference</Badge>
            <span className="text-xs font-medium text-[#64748B]">
              AI4I 2020 • 5-Feature Sensor Vector
            </span>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-bold text-[#172B4D] tracking-tight leading-tight">
            Machine Failure Prediction
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Enter live industrial telemetry parameters to evaluate failure probability using the deployed NeuroGuard MLP model.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            icon={<RotateCcw className="w-4 h-4" />}
            onClick={() => applyPreset(DEFAULT_INPUTS)}
            disabled={loading}
          >
            Normal Sample
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="md"
            icon={<AlertTriangle className="w-4 h-4" />}
            onClick={() => applyPreset(HIGH_STRESS_INPUTS)}
            disabled={loading}
          >
            High-Stress Sample
          </Button>
        </div>
      </div>

      {/* Main Content Grid */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid grid-cols-1 min-[1200px]:grid-cols-[minmax(0,1.45fr)_minmax(340px,1fr)] gap-5 lg:gap-6 items-start"
      >
        {/* Left: 5 AI4I Model Feature Inputs */}
        <Card padding="lg" className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E5EAF1]">
            <div>
              <h2 className="font-bold text-base text-[#172B4D]">
                Sensor Feature Vector (AI4I 2020)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Scaling and MLP forward-pass inference are executed remotely on the FastAPI backend.
              </p>
            </div>
            <span className="text-[11px] font-semibold bg-[#F7F9FC] border border-[#E5EAF1] text-[#64748B] px-2.5 py-1 rounded-full whitespace-nowrap self-start sm:self-auto">
              5 Input Features
            </span>
          </div>

          <div className="space-y-5">
            {FEATURE_FIELDS.map((field) => {
              const Icon = field.icon;
              const rawVal = formValues[field.key];
              const numericVal = Number(rawVal);
              const clampedSliderVal = Number.isFinite(numericVal)
                ? Math.min(field.sliderMax, Math.max(field.sliderMin, numericVal))
                : field.sliderMin;
              const fieldError = validationErrors[field.key];

              return (
                <div
                  key={field.key}
                  className={`p-4 rounded-xl border transition-colors ${
                    fieldError
                      ? 'bg-[#DC5252]/5 border-[#DC5252]/40'
                      : 'bg-[#F7F9FC] border-[#E5EAF1]'
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2.5">
                    <label
                      htmlFor={`input-${field.key}`}
                      className="flex items-center gap-2.5 text-sm font-semibold text-[#172B4D]"
                    >
                      <span className="w-8 h-8 rounded-lg bg-white border border-[#E5EAF1] text-[#2563EB] flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4" />
                      </span>
                      <span>
                        {field.label}{' '}
                        <span className="text-xs font-medium text-[#64748B]">[{field.unit}]</span>
                      </span>
                    </label>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <input
                        id={`input-${field.key}`}
                        type="number"
                        step={field.step}
                        min={field.min}
                        max={field.max}
                        value={rawVal}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        disabled={loading}
                        aria-invalid={Boolean(fieldError)}
                        className={`w-28 h-9 px-3 bg-white border rounded-lg text-sm font-bold text-right tabular-nums text-[#172B4D] focus:outline-none transition-colors ${
                          fieldError
                            ? 'border-[#DC5252] focus:border-[#DC5252]'
                            : 'border-[#E5EAF1] focus:border-[#2563EB]'
                        }`}
                      />
                      <span className="text-xs font-semibold text-[#64748B] w-8">{field.unit}</span>
                    </div>
                  </div>

                  <input
                    type="range"
                    aria-label={`${field.label} slider`}
                    min={field.sliderMin}
                    max={field.sliderMax}
                    step={field.step}
                    value={clampedSliderVal}
                    onChange={(e) => handleFieldChange(field.key, e.target.value)}
                    disabled={loading}
                    className="w-full accent-[#2563EB] cursor-pointer"
                  />

                  <div className="flex items-center justify-between text-[11px] text-[#64748B] mt-1">
                    <span>{field.helper}</span>
                    <span className="tabular-nums shrink-0 ml-2">
                      {field.sliderMin}–{field.sliderMax} {field.unit}
                    </span>
                  </div>

                  {fieldError && (
                    <p className="text-xs font-medium text-[#DC5252] mt-2" role="alert">
                      {fieldError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-[#E5EAF1]">
            <span className="text-xs text-[#64748B]">
              Endpoint: <code className="font-mono text-[#172B4D]">POST /api/predict</code>
            </span>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={loading}
              icon={
                loading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )
              }
            >
              {loading ? 'Running Inference...' : 'Run Prediction'}
            </Button>
          </div>
        </Card>

        {/* Right: Actual API Inference Output */}
        <div className="space-y-5">
          <Card padding="lg" className="space-y-5">
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5EAF1]">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                  <Cpu className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-[#172B4D]">Inference Output</h2>
                  <p className="text-xs text-[#64748B]">Live response from deployed backend</p>
                </div>
              </div>

              {result && !loading && !apiError && (
                <Badge variant={isFailurePrediction ? 'critical' : 'success'}>
                  {result.status}
                </Badge>
              )}
            </div>

            {/* Loading State */}
            {loading && (
              <div className="py-10 px-4 text-center bg-[#F7F9FC] rounded-2xl border border-[#E5EAF1] space-y-3">
                <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin mx-auto" />
                <div>
                  <p className="text-sm font-bold text-[#172B4D]">
                    Executing NeuroGuard MLP Inference...
                  </p>
                  <p className="text-xs text-[#64748B] mt-1">
                    Sending sensor payload to FastAPI backend. Cold-start requests may take a few seconds.
                  </p>
                </div>
              </div>
            )}

            {/* API Error & Retry State */}
            {!loading && apiError && (
              <div
                className="p-5 rounded-2xl bg-[#DC5252]/5 border border-[#DC5252]/25 space-y-4"
                role="alert"
              >
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-[#DC5252] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-[#172B4D]">Prediction Request Failed</h3>
                    <p className="text-xs text-[#DC5252] mt-1 break-words">{apiError}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="md"
                  className="w-full"
                  icon={<RefreshCw className="w-4 h-4" />}
                  onClick={() => void runPrediction()}
                >
                  Retry Prediction
                </Button>
              </div>
            )}

            {/* Empty / Ready State */}
            {!loading && !apiError && !result && (
              <div className="py-10 px-5 text-center bg-[#F7F9FC] rounded-2xl border border-dashed border-[#CBD5E1] space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center mx-auto">
                  <Zap className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-[#172B4D]">Ready for Inference</h3>
                <p className="text-xs text-[#64748B] max-w-xs mx-auto">
                  Adjust the five sensor parameters on the left and click{' '}
                  <span className="font-semibold text-[#172B4D]">Run Prediction</span> to fetch a real model evaluation.
                </p>
              </div>
            )}

            {/* Live Prediction Response State */}
            {!loading && !apiError && result && (
              <div className="space-y-4">
                {isDirtySinceLastPrediction && (
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#D99A23]/10 border border-[#D99A23]/25 text-xs font-medium text-[#92610A] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#D99A23] shrink-0" />
                    <span>Inputs modified since last run. Submit again to refresh output.</span>
                  </div>
                )}

                {/* Primary Probability Highlight */}
                <div
                  className={`p-5 rounded-2xl border ${
                    isFailurePrediction
                      ? 'bg-[#DC5252]/5 border-[#DC5252]/25'
                      : 'bg-[#16A36A]/5 border-[#16A36A]/25'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-xs font-semibold text-[#64748B]">Failure Percentage</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold">
                      {isFailurePrediction ? (
                        <ShieldAlert className="w-4 h-4 text-[#DC5252]" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#16A36A]" />
                      )}
                      <span className={isFailurePrediction ? 'text-[#DC5252]' : 'text-[#16A36A]'}>
                        {result.status}
                      </span>
                    </span>
                  </div>

                  <div className="text-3xl font-bold text-[#172B4D] tabular-nums tracking-tight">
                    {result.failure_percentage}%
                  </div>

                  <div className="w-full h-2.5 bg-white rounded-full overflow-hidden border border-[#E5EAF1] mt-3">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isFailurePrediction ? 'bg-[#DC5252]' : 'bg-[#16A36A]'
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, result.failure_percentage))}%`,
                      }}
                    />
                  </div>
                </div>

                {/* Structured Response Fields */}
                <div className="bg-[#F7F9FC] rounded-2xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-4">
                  <div className="py-3 flex items-center justify-between text-xs">
                    <span className="text-[#64748B] font-medium">Failure Probability</span>
                    <span className="font-mono font-bold text-[#172B4D] tabular-nums">
                      {result.failure_probability}
                    </span>
                  </div>
                  <div className="py-3 flex items-center justify-between text-xs">
                    <span className="text-[#64748B] font-medium">Failure Percentage</span>
                    <span className="font-mono font-bold text-[#172B4D] tabular-nums">
                      {result.failure_percentage}%
                    </span>
                  </div>
                  <div className="py-3 flex items-center justify-between text-xs">
                    <span className="text-[#64748B] font-medium">Prediction Class</span>
                    <span className="font-mono font-bold text-[#172B4D] tabular-nums">
                      {result.prediction} ({result.prediction === 1 ? 'Failure' : 'No Failure'})
                    </span>
                  </div>
                  <div className="py-3 flex items-center justify-between text-xs">
                    <span className="text-[#64748B] font-medium">Status</span>
                    <Badge variant={isFailurePrediction ? 'critical' : 'success'}>
                      {result.status}
                    </Badge>
                  </div>
                  <div className="py-3 flex items-center justify-between text-xs">
                    <span className="text-[#64748B] font-medium">Model</span>
                    <span className="font-semibold text-[#163B65]">{result.model}</span>
                  </div>
                  {typeof result.threshold === 'number' && (
                    <div className="py-3 flex items-center justify-between text-xs">
                      <span className="text-[#64748B] font-medium">Decision Threshold</span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                        {result.threshold}
                      </span>
                    </div>
                  )}
                </div>

                {/* Echoed Backend Input Features */}
                {result.input_features && (
                  <div className="p-4 rounded-xl bg-white border border-[#E5EAF1] space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                      Evaluated Feature Payload
                    </div>
                    <div className="space-y-1.5 text-xs">
                      {Object.entries(result.input_features).map(([featureName, featureValue]) => (
                        <div key={featureName} className="flex items-center justify-between">
                          <span className="text-[#64748B]">{featureName}</span>
                          <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                            {featureValue}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  className="w-full"
                  icon={<Download className="w-4 h-4" />}
                  onClick={handleExportJson}
                >
                  Export Prediction JSON
                </Button>
              </div>
            )}
          </Card>
        </div>
      </form>
    </div>
  );
};
