import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import {
  BackendHealthResponse,
  fetchBackendHealth,
  getApiConfiguration,
  PredictionApiError,
} from '../services/predictionService';
import {
  getUserPreferences,
  resetUserPreferences,
  saveUserPreferences,
  UserPreferences,
} from '../services/preferencesService';
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  Info,
  Loader2,
  RefreshCw,
  RotateCcw,
  Server,
  Settings as SettingsIcon,
  Sliders,
} from 'lucide-react';

const APPLICATION_CONFIG = [
  { label: 'Project', value: 'NeuroGuard' },
  { label: 'Industry', value: 'Manufacturing – CNC Milling / Machine-tool Operations' },
  { label: 'Dataset', value: 'AI4I 2020 Predictive Maintenance Dataset' },
  { label: 'Deployed model', value: 'NeuroGuard MLP' },
  { label: 'Architecture', value: '5 → 64 → 32 → 1' },
  { label: 'Decision threshold', value: '0.5' },
  { label: 'Backend framework', value: 'FastAPI' },
  { label: 'ML framework', value: 'PyTorch' },
] as const;

export const SettingsPage: React.FC = () => {
  const apiConfig = useMemo(() => getApiConfiguration(), []);
  const [health, setHealth] = useState<BackendHealthResponse | null>(null);
  const [testingConnection, setTestingConnection] = useState(true);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [preferences, setPreferences] = useState<UserPreferences>(() => getUserPreferences());
  const [storageFeedback, setStorageFeedback] = useState<string | null>(null);

  const testConnection = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setTestingConnection(true);
    setConnectionError(null);

    try {
      const response = await fetchBackendHealth(controller.signal);
      if (!controller.signal.aborted) {
        setHealth(response);
        setLastCheckedAt(new Date().toLocaleTimeString());
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      if (!controller.signal.aborted) {
        setHealth(null);
        setLastCheckedAt(new Date().toLocaleTimeString());
        setConnectionError(
          error instanceof PredictionApiError
            ? error.message
            : 'Unable to reach backend health endpoint.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setTestingConnection(false);
      }
    }
  }, []);

  useEffect(() => {
    void testConnection();
    return () => {
      abortRef.current?.abort();
    };
  }, [testConnection]);

  const updatePreference = <K extends keyof UserPreferences>(
    key: K,
    value: UserPreferences[K]
  ) => {
    const next: UserPreferences = { ...preferences, [key]: value };
    setPreferences(next);
    const result = saveUserPreferences(next);
    setStorageFeedback(
      result.saved
        ? 'Preferences saved to browser localStorage.'
        : 'Browser localStorage unavailable; applied for current session only.'
    );
  };

  const handleResetPreferences = () => {
    const result = resetUserPreferences();
    setPreferences(result.preferences);
    setStorageFeedback(
      result.saved
        ? 'Default preferences restored and saved.'
        : 'Default preferences restored for current session.'
    );
  };

  const isHealthy = Boolean(
    health &&
      health.status.toLowerCase() === 'healthy' &&
      health.model_loaded &&
      health.scaler_loaded
  );

  return (
    <div className="space-y-5 lg:space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="info">System Configuration</Badge>
            <Badge variant="neutral">Read-Only Backend / Local Preferences</Badge>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-bold text-[#172B4D] tracking-tight leading-tight">
            Platform Settings &amp; Configuration
          </h1>
          <p className="text-sm text-[#64748B] mt-1">
            Inspect active NeuroGuard model and FastAPI backend configuration, test live connectivity, and manage browser-persisted UI preferences.
          </p>
        </div>
      </div>

      {/* Top Grid: Application Configuration & API Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
        {/* Application Configuration */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Cpu className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">Application Configuration</h2>
                <p className="text-xs text-[#64748B]">
                  Deployed model architecture and dataset specification
                </p>
              </div>
            </div>
            <Badge variant="success">Verified</Badge>
          </div>

          <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-4 text-xs">
            {APPLICATION_CONFIG.map((item) => (
              <div key={item.label} className="py-2.5 flex items-center justify-between gap-3">
                <span className="text-[#64748B] font-medium">{item.label}</span>
                <span className="font-semibold text-[#172B4D] text-right">{item.value}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* API Configuration & Live Health Test */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Server className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">API Configuration</h2>
                <p className="text-xs text-[#64748B]">
                  Public frontend environment configuration (<code className="font-mono">{apiConfig.envVarName}</code>)
                </p>
              </div>
            </div>
            <Badge variant={testingConnection ? 'info' : isHealthy ? 'success' : 'critical'}>
              {testingConnection ? 'Checking' : isHealthy ? 'Healthy' : 'Unavailable'}
            </Badge>
          </div>

          <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-4 text-xs">
            <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-[#64748B] font-medium shrink-0">Active API base URL</span>
              <span className="font-mono font-semibold text-[#163B65] break-all sm:text-right">
                {apiConfig.baseUrl}
              </span>
            </div>
            <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-[#64748B] font-medium shrink-0">Prediction endpoint</span>
              <span className="font-mono text-[#172B4D] break-all sm:text-right">
                POST {apiConfig.predictEndpoint}
              </span>
            </div>
            <div className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
              <span className="text-[#64748B] font-medium shrink-0">Health endpoint</span>
              <span className="font-mono text-[#172B4D] break-all sm:text-right">
                GET {apiConfig.healthEndpoint}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-3">
              <span className="text-[#64748B] font-medium">Backend connectivity status</span>
              <span
                className={`font-semibold inline-flex items-center gap-1.5 ${
                  testingConnection
                    ? 'text-[#2563EB]'
                    : isHealthy
                    ? 'text-[#16A36A]'
                    : 'text-[#DC5252]'
                }`}
              >
                {testingConnection ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking connection...</span>
                  </>
                ) : isHealthy && health ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      Healthy ({health.model} • {health.framework})
                    </span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>Unavailable</span>
                  </>
                )}
              </span>
            </div>
          </div>

          {connectionError && !testingConnection && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#DC5252]/5 border border-[#DC5252]/25 text-xs text-[#DC5252] break-words"
            >
              {connectionError}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <Button
              type="button"
              variant="primary"
              size="md"
              disabled={testingConnection}
              icon={<RefreshCw className={`w-4 h-4 ${testingConnection ? 'animate-spin' : ''}`} />}
              onClick={() => void testConnection()}
            >
              {testingConnection ? 'Testing Connection...' : 'Test Connection'}
            </Button>

            <span className="text-[11px] text-[#64748B]">
              {lastCheckedAt ? `Last checked at ${lastCheckedAt}` : 'Public build-time URL (no API secrets)'}
            </span>
          </div>

          <p className="text-[11px] text-[#64748B] leading-relaxed">
            Note: <code className="font-mono text-[#172B4D]">VITE_API_BASE_URL</code> is a public compile-time frontend environment variable and contains no secret credentials. Changing it requires updating deployment environment variables and rebuilding.
          </p>
        </Card>
      </div>

      {/* Bottom Grid: Functional Preferences & Scope / Planned Features */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-6">
        {/* Functional Browser Preferences */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Sliders className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">Interface Preferences</h2>
                <p className="text-xs text-[#64748B]">
                  Controlled preferences persisted locally in browser storage
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              icon={<RotateCcw className="w-3.5 h-3.5" />}
              onClick={handleResetPreferences}
            >
              Reset
            </Button>
          </div>

          <div className="space-y-3.5">
            <label className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] flex items-start justify-between gap-4 cursor-pointer">
              <div>
                <div className="text-xs sm:text-sm font-semibold text-[#172B4D]">
                  Save Completed Predictions to Local History
                </div>
                <p className="text-[11px] text-[#64748B] mt-0.5">
                  Automatically appends each successful Predict run to <code className="font-mono">neuroguard_prediction_history</code>.
                </p>
              </div>
              <input
                type="checkbox"
                checked={preferences.savePredictionHistory}
                onChange={(e) => updatePreference('savePredictionHistory', e.target.checked)}
                className="w-4 h-4 mt-1 accent-[#2563EB] shrink-0 cursor-pointer"
              />
            </label>

            <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="pref-history-sort"
                  className="text-xs sm:text-sm font-semibold text-[#172B4D] block"
                >
                  Default History Sort Order
                </label>
                <p className="text-[11px] text-[#64748B]">
                  Initial ordering used when opening the History page.
                </p>
              </div>
              <select
                id="pref-history-sort"
                value={preferences.defaultHistorySort}
                onChange={(e) =>
                  updatePreference(
                    'defaultHistorySort',
                    e.target.value === 'oldest' ? 'oldest' : 'newest'
                  )
                }
                className="h-9 px-3 bg-white border border-[#E5EAF1] rounded-lg text-xs font-semibold text-[#172B4D] focus:outline-none focus:border-[#2563EB] shrink-0"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
              </select>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="pref-export-format"
                  className="text-xs sm:text-sm font-semibold text-[#172B4D] block"
                >
                  Preferred History Export Format
                </label>
                <p className="text-[11px] text-[#64748B]">
                  Highlighted export action on the History page.
                </p>
              </div>
              <select
                id="pref-export-format"
                value={preferences.defaultExportFormat}
                onChange={(e) =>
                  updatePreference(
                    'defaultExportFormat',
                    e.target.value === 'json' ? 'json' : 'csv'
                  )
                }
                className="h-9 px-3 bg-white border border-[#E5EAF1] rounded-lg text-xs font-semibold text-[#172B4D] focus:outline-none focus:border-[#2563EB] shrink-0"
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
              </select>
            </div>
          </div>

          {storageFeedback && (
            <div
              role="status"
              className="text-xs font-medium text-[#163B65] bg-[#E8F1FF]/65 border border-[#2563EB]/20 rounded-xl px-3.5 py-2"
            >
              {storageFeedback}
            </div>
          )}
        </Card>

        {/* System Pipeline Scope & Planned Integrations */}
        <Card padding="lg" className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E8F1FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <SettingsIcon className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-[#172B4D]">
                  Integration Scope &amp; Planned Features
                </h2>
                <p className="text-xs text-[#64748B]">
                  Honest boundary between active prototype and future work
                </p>
              </div>
            </div>
            <Badge variant="warning">Scope Notice</Badge>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-xl bg-[#16A36A]/5 border border-[#16A36A]/20 space-y-1">
              <div className="font-bold text-[#172B4D]">Current Implementation (Active)</div>
              <p className="text-[#64748B] leading-relaxed">
                Manual sensor input → React dashboard → FastAPI → StandardScaler → PyTorch MLP → Actual prediction response.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#F7F9FC] border border-[#E5EAF1] space-y-1">
              <div className="font-bold text-[#172B4D]">
                Proposed Future Industrial Integration (Not Implemented)
              </div>
              <p className="text-[#64748B] leading-relaxed">
                Physical CNC sensors → CNC controller / PLC → Industrial IoT gateway → Backend → NeuroGuard prediction → Dashboard.
              </p>
            </div>

            <div className="bg-[#F7F9FC] rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] px-3.5">
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#64748B]">Physical PLC / SCADA / OPC UA / MQTT</span>
                <Badge variant="neutral">Not Implemented</Badge>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#64748B]">Automated Email / SMS Alerting</span>
                <Badge variant="neutral">Planned / Unavailable</Badge>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-2">
                <span className="text-[#64748B]">User Authentication &amp; API Key Management</span>
                <Badge variant="neutral">Planned / Unavailable</Badge>
              </div>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-[#64748B] pt-1">
              <Info className="w-3.5 h-3.5 text-[#2563EB] shrink-0 mt-0.5" />
              <span>
                No simulated plant alerts, fake maintenance tickets, or mock API credentials are generated anywhere in Settings or Notifications.
              </span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

