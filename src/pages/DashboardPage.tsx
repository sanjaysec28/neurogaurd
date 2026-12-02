import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { FactoryVisualizationContainer } from '../components/visualization/FactoryVisualizationContainer';
import {
  BackendHealthResponse,
  fetchBackendHealth,
  getLatestPrediction,
  PredictionApiError,
  StoredPrediction,
  subscribeToLatestPrediction,
} from '../services/predictionService';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Cpu,
  Gauge,
  Loader2,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Wrench,
  Zap,
} from 'lucide-react';

function formatTimestamp(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export const DashboardPage: React.FC = () => {
  const [health, setHealth] = useState<BackendHealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [latestPrediction, setLatestPrediction] = useState<StoredPrediction | null>(() =>
    getLatestPrediction()
  );

  const healthAbortRef = useRef<AbortController | null>(null);

  const loadHealth = useCallback(async () => {
    healthAbortRef.current?.abort();
    const controller = new AbortController();
    healthAbortRef.current = controller;

    setHealthLoading(true);
    setHealthError(null);

    try {
      const data = await fetchBackendHealth(controller.signal);
      if (!controller.signal.aborted) {
        setHealth(data);
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      if (!controller.signal.aborted) {
        setHealth(null);
        setHealthError(
          error instanceof PredictionApiError
            ? error.message
            : 'Unable to reach NeuroGuard backend health service.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setHealthLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void loadHealth();
    return () => {
      healthAbortRef.current?.abort();
    };
  }, [loadHealth]);

  useEffect(() => {
    setLatestPrediction(getLatestPrediction());
    return subscribeToLatestPrediction((updated) => {
      setLatestPrediction(updated);
    });
  }, []);

  const isBackendHealthy = Boolean(
    health &&
      health.status.toLowerCase() === 'healthy' &&
      health.model_loaded &&
      health.scaler_loaded
  );

  const isFailurePrediction = latestPrediction
    ? latestPrediction.response.prediction === 1
    : false;

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page Introduction Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#64748B] mb-1">Welcome to NeuroGuard</p>
          <h1 className="text-2xl lg:text-[28px] font-bold text-[#172B4D] tracking-tight leading-tight">
            Plant Fleet Overview
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Live FastAPI inference backend status, latest evaluated asset prediction, and illustrative plant layout.
          </p>
        </div>

        {/* Refresh Health & Run Prediction Actions */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="md"
            disabled={healthLoading}
            onClick={() => void loadHealth()}
            icon={
              <RefreshCw className={`w-4 h-4 ${healthLoading ? 'animate-spin' : ''}`} />
            }
          >
            {healthLoading ? 'Checking Health...' : 'Refresh Health'}
          </Button>

          <Link
            to="/predict"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-[#163B65] text-white hover:bg-[#112d4e] shadow-sm shadow-[#163B65]/20 transition-all"
          >
            <Zap className="w-4 h-4" />
            <span>Run Prediction</span>
          </Link>
        </div>
      </div>

      {/* Four Live-Backed KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 min-[1200px]:grid-cols-4 gap-4 lg:gap-5">
        {/* Card 1: Backend Connection */}
        <Card padding="md" className="h-full flex flex-col justify-between hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-medium text-[#64748B] truncate">Backend Connection</span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                healthLoading
                  ? 'bg-[#E8F1FF] text-[#2563EB]'
                  : isBackendHealthy
                  ? 'bg-[#16A36A]/10 text-[#16A36A]'
                  : 'bg-[#DC5252]/10 text-[#DC5252]'
              }`}
            >
              {healthLoading ? (
                <Loader2 className="w-[18px] h-[18px] animate-spin" />
              ) : (
                <Server className="w-[18px] h-[18px]" />
              )}
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="text-2xl font-bold text-[#172B4D] tracking-tight leading-none">
              {healthLoading
                ? 'Checking...'
                : health
                ? isBackendHealthy
                  ? 'Healthy'
                  : 'Degraded'
                : 'Unavailable'}
            </div>
            {!healthLoading && (
              <Badge variant={isBackendHealthy ? 'success' : 'critical'}>
                {isBackendHealthy ? 'Online' : 'Offline'}
              </Badge>
            )}
          </div>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E5EAF1] truncate">
            {health
              ? `Model: ${health.model_loaded ? 'Yes' : 'No'} • Scaler: ${health.scaler_loaded ? 'Yes' : 'No'}`
              : healthError
              ? 'FastAPI /api/health unreachable'
              : 'Connecting to Render backend'}
          </p>
        </Card>

        {/* Card 2: Active Inference Model */}
        <Card padding="md" className="h-full flex flex-col justify-between hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-medium text-[#64748B] truncate">Inference Model</span>
            <div className="w-9 h-9 rounded-xl bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center shrink-0">
              <Cpu className="w-[18px] h-[18px]" />
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="text-2xl font-bold text-[#172B4D] tracking-tight leading-none truncate">
              {healthLoading ? 'Loading...' : health ? health.model : 'Not available'}
            </div>
          </div>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E5EAF1] truncate">
            {health
              ? `${health.framework} • Device: ${health.device.toUpperCase()}`
              : 'Waiting for backend health metadata'}
          </p>
        </Card>

        {/* Card 3: Latest Machine Condition */}
        <Card padding="md" className="h-full flex flex-col justify-between hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-medium text-[#64748B] truncate">Latest Prediction</span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                !latestPrediction
                  ? 'bg-[#F7F9FC] text-[#64748B]'
                  : isFailurePrediction
                  ? 'bg-[#DC5252]/10 text-[#DC5252]'
                  : 'bg-[#16A36A]/10 text-[#16A36A]'
              }`}
            >
              {!latestPrediction ? (
                <Activity className="w-[18px] h-[18px]" />
              ) : isFailurePrediction ? (
                <ShieldAlert className="w-[18px] h-[18px]" />
              ) : (
                <ShieldCheck className="w-[18px] h-[18px]" />
              )}
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="text-2xl font-bold text-[#172B4D] tracking-tight leading-none truncate">
              {latestPrediction ? latestPrediction.response.status : 'No predictions yet'}
            </div>
            {latestPrediction && (
              <Badge variant={isFailurePrediction ? 'critical' : 'success'}>
                Class {latestPrediction.response.prediction}
              </Badge>
            )}
          </div>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E5EAF1] truncate">
            {latestPrediction
              ? `Evaluated ${formatTimestamp(latestPrediction.timestamp)}`
              : 'Run an evaluation on the Predict page'}
          </p>
        </Card>

        {/* Card 4: Actual Failure Probability */}
        <Card padding="md" className="h-full flex flex-col justify-between hover:border-[#CBD5E1] transition-colors">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-sm font-medium text-[#64748B] truncate">Failure Probability</span>
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                !latestPrediction
                  ? 'bg-[#F7F9FC] text-[#64748B]'
                  : isFailurePrediction
                  ? 'bg-[#DC5252]/10 text-[#DC5252]'
                  : 'bg-[#2563EB]/10 text-[#2563EB]'
              }`}
            >
              <AlertTriangle className="w-[18px] h-[18px]" />
            </div>
          </div>

          <div className="flex items-baseline justify-between gap-2 mb-2">
            <div className="text-2xl font-bold text-[#172B4D] tracking-tight tabular-nums leading-none">
              {latestPrediction
                ? `${latestPrediction.response.failure_percentage}%`
                : 'Not available'}
            </div>
            {latestPrediction && (
              <span className="text-xs font-mono font-semibold text-[#64748B] tabular-nums">
                p = {latestPrediction.response.failure_probability}
              </span>
            )}
          </div>

          <p className="text-xs text-[#64748B] pt-2 border-t border-[#E5EAF1] truncate">
            {latestPrediction
              ? `Model: ${latestPrediction.response.model}`
              : 'No prediction persisted yet'}
          </p>
        </Card>
      </div>

      {/* Main Dashboard Grid: Illustrative Factory Overview (Left) & Live Backend / Prediction Cards (Right) */}
      <div className="grid grid-cols-1 min-[1200px]:grid-cols-[minmax(0,2.3fr)_minmax(280px,0.9fr)] gap-5 lg:gap-6 items-stretch">
        {/* Left Column: Illustrative Factory Layout */}
        <div className="min-w-0 flex flex-col">
          <FactoryVisualizationContainer />
        </div>

        {/* Right Column: Live Backend Health & Latest Saved Prediction */}
        <div className="min-w-0 grid grid-cols-1 md:grid-cols-2 min-[1200px]:grid-cols-1 min-[1200px]:flex min-[1200px]:flex-col gap-5 lg:gap-6">
          {/* Card A: Live Backend Health Diagnostics */}
          <Card padding="md" className="flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="flex items-center gap-2 min-w-0">
                <Server className="w-4 h-4 text-[#2563EB] shrink-0" />
                <h3 className="font-bold text-base text-[#172B4D] truncate">Backend Health</h3>
              </div>

              <button
                type="button"
                onClick={() => void loadHealth()}
                disabled={healthLoading}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:text-[#163B65] disabled:opacity-50 cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${healthLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {healthLoading && (
              <div className="p-5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] text-center space-y-2">
                <Loader2 className="w-5 h-5 text-[#2563EB] animate-spin mx-auto" />
                <p className="text-xs font-semibold text-[#172B4D]">Checking FastAPI backend...</p>
                <p className="text-[11px] text-[#64748B]">
                  Cold-start responses from Render may take a few seconds.
                </p>
              </div>
            )}

            {!healthLoading && healthError && (
              <div
                className="p-4 rounded-xl bg-[#DC5252]/5 border border-[#DC5252]/25 space-y-3"
                role="alert"
              >
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="w-4 h-4 text-[#DC5252] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#172B4D]">
                      Backend Connection: Unavailable
                    </div>
                    <p className="text-[11px] text-[#DC5252] mt-1 break-words">{healthError}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  className="w-full"
                  icon={<RefreshCw className="w-3.5 h-3.5" />}
                  onClick={() => void loadHealth()}
                >
                  Retry Health Check
                </Button>
              </div>
            )}

            {!healthLoading && !healthError && health && (
              <div className="space-y-3">
                <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-3.5 text-xs">
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Backend connection</span>
                    <Badge variant={isBackendHealthy ? 'success' : 'warning'}>
                      {isBackendHealthy ? 'Healthy' : health.status}
                    </Badge>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Model</span>
                    <span className="font-semibold text-[#172B4D]">{health.model}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Framework</span>
                    <span className="font-semibold text-[#172B4D]">{health.framework}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Device</span>
                    <span className="font-mono font-semibold text-[#172B4D]">
                      {health.device.toUpperCase()}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Model loaded</span>
                    <span
                      className={`font-semibold inline-flex items-center gap-1 ${
                        health.model_loaded ? 'text-[#16A36A]' : 'text-[#DC5252]'
                      }`}
                    >
                      {health.model_loaded && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {health.model_loaded ? 'Yes' : 'No'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[#64748B]">Scaler loaded</span>
                    <span
                      className={`font-semibold inline-flex items-center gap-1 ${
                        health.scaler_loaded ? 'text-[#16A36A]' : 'text-[#DC5252]'
                      }`}
                    >
                      {health.scaler_loaded && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {health.scaler_loaded ? 'Yes' : 'No'}
                    </span>
                  </div>
                </div>

                <div className="text-[11px] text-[#64748B] flex items-center justify-between px-1">
                  <span>Multi-machine alerts stream</span>
                  <span className="font-medium text-[#172B4D]">Not connected</span>
                </div>
              </div>
            )}
          </Card>

          {/* Card B: Latest Actual Prediction */}
          <Card padding="md" className="flex-1 flex flex-col justify-between min-w-0">
            <div>
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2 min-w-0">
                  <Activity className="w-4 h-4 text-[#2563EB] shrink-0" />
                  <h3 className="font-bold text-base text-[#172B4D] truncate">
                    Latest Prediction
                  </h3>
                </div>
                {latestPrediction && (
                  <Badge variant={isFailurePrediction ? 'critical' : 'success'}>
                    {latestPrediction.response.status}
                  </Badge>
                )}
              </div>

              {!latestPrediction ? (
                <div className="py-8 px-4 rounded-xl bg-[#F7F9FC] border border-dashed border-[#CBD5E1] text-center space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center mx-auto">
                    <Zap className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#172B4D]">No predictions yet</p>
                    <p className="text-xs text-[#64748B] mt-1">
                      Submit sensor measurements on the Predict page to see live model results here.
                    </p>
                  </div>
                  <Link
                    to="/predict"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
                  >
                    <span>Go to Predict</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Probability & Class Summary */}
                  <div
                    className={`p-3.5 rounded-xl border ${
                      isFailurePrediction
                        ? 'bg-[#DC5252]/5 border-[#DC5252]/25'
                        : 'bg-[#16A36A]/5 border-[#16A36A]/25'
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-medium text-[#64748B]">Failure Percentage</span>
                      <span className="text-xl font-bold text-[#172B4D] tabular-nums">
                        {latestPrediction.response.failure_percentage}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-[#64748B] mt-1.5">
                      <span>
                        Probability:{' '}
                        <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                          {latestPrediction.response.failure_probability}
                        </span>
                      </span>
                      <span>
                        Class:{' '}
                        <span className="font-mono font-semibold text-[#172B4D]">
                          {latestPrediction.response.prediction} (
                          {latestPrediction.response.prediction === 1 ? 'Failure' : 'No Failure'})
                        </span>
                      </span>
                    </div>
                  </div>

                  {/* Five Sensor Readings from Latest Prediction */}
                  <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-3.5 text-xs">
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1.5">
                        <Thermometer className="w-3.5 h-3.5 shrink-0" /> Air temperature
                      </span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                        {latestPrediction.request.air_temperature} K
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1.5">
                        <Thermometer className="w-3.5 h-3.5 shrink-0" /> Process temperature
                      </span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                        {latestPrediction.request.process_temperature} K
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1.5">
                        <Gauge className="w-3.5 h-3.5 shrink-0" /> Rotational speed
                      </span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                        {latestPrediction.request.rotational_speed} rpm
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1.5">
                        <Activity className="w-3.5 h-3.5 shrink-0" /> Torque
                      </span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                        {latestPrediction.request.torque} Nm
                      </span>
                    </div>
                    <div className="py-2 flex items-center justify-between gap-2">
                      <span className="text-[#64748B] flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 shrink-0" /> Tool wear
                      </span>
                      <span className="font-mono font-semibold text-[#172B4D] tabular-nums">
                        {latestPrediction.request.tool_wear} min
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {latestPrediction && (
              <div className="pt-3 mt-3 border-t border-[#E5EAF1] flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                <span className="inline-flex items-center gap-1 truncate">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{formatTimestamp(latestPrediction.timestamp)}</span>
                </span>
                <Link
                  to="/predict"
                  className="font-semibold text-[#2563EB] hover:underline shrink-0 inline-flex items-center gap-1"
                >
                  <span>New Run</span>
                  <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
};
