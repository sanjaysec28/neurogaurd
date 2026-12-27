import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ShieldCheck,
  Search,
  Bell,
  ChevronDown,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Server,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  BackendHealthResponse,
  fetchBackendHealth,
} from '../../services/predictionService';

interface HeaderProps {
  setMobileOpen?: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [statusPopoverOpen, setStatusPopoverOpen] = useState(false);

  const [health, setHealth] = useState<BackendHealthResponse | null>(null);
  const [healthLoading, setHealthLoading] = useState<boolean>(true);
  const [healthError, setHealthError] = useState<string | null>(null);
  const healthAbortRef = useRef<AbortController | null>(null);

  const checkHealth = useCallback(async () => {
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
          error instanceof Error ? error.message : 'Unable to reach backend health endpoint.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setHealthLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void checkHealth();
    return () => {
      healthAbortRef.current?.abort();
    };
  }, [checkHealth]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setNotificationsOpen(false);
        setProfileOpen(false);
        setStatusPopoverOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    if (q.includes('predict')) navigate('/predict');
    else if (q.includes('explain') || q.includes('shap')) navigate('/explainability');
    else if (q.includes('robust')) navigate('/robustness');
    else if (q.includes('model')) navigate('/models');
    else if (q.includes('history') || q.includes('log')) navigate('/history');
    else if (q.includes('setting') || q.includes('config')) navigate('/settings');
    else navigate('/dashboard');
  };

  const isHealthy = Boolean(
    health &&
      health.status.toLowerCase() === 'healthy' &&
      health.model_loaded &&
      health.scaler_loaded
  );

  const statusLabel = healthLoading
    ? 'Checking connection'
    : isHealthy
    ? 'Backend API Healthy'
    : 'Backend API Unavailable';

  return (
    <header className="h-[72px] bg-white border-b border-[#E5EAF1] sticky top-0 z-40 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
      <div className="max-w-[1600px] mx-auto h-full px-4 sm:px-7 xl:px-9 flex items-center justify-between gap-4 lg:gap-6">
        {/* Left: Brand Logo & Genuine Backend API Health */}
        <div className="flex items-center gap-3.5 sm:gap-4 shrink-0 min-w-0">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-[#163B65] to-[#2563EB] flex items-center justify-center text-white shadow-sm shadow-blue-500/20 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <span className="font-bold text-base sm:text-lg text-[#172B4D] tracking-tight block">
                NeuroGuard
              </span>
              <span className="text-[11px] sm:text-xs text-[#64748B] block whitespace-nowrap">
                AI Predictive Maintenance
              </span>
            </div>
          </button>

          <div className="hidden md:block h-7 w-px bg-[#E5EAF1] shrink-0" />

          {/* Genuine FastAPI Backend Status + Popover */}
          <div className="relative hidden md:flex flex-col justify-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setStatusPopoverOpen((prev) => !prev);
                setNotificationsOpen(false);
                setProfileOpen(false);
              }}
              aria-expanded={statusPopoverOpen}
              className={`inline-flex items-center gap-1.5 border px-2.5 py-0.5 rounded-full w-fit cursor-pointer transition-colors ${
                healthLoading
                  ? 'bg-[#E8F1FF] border-[#2563EB]/25 text-[#2563EB]'
                  : isHealthy
                  ? 'bg-[#16A36A]/10 border-[#16A36A]/25 text-[#16A36A]'
                  : 'bg-[#DC5252]/10 border-[#DC5252]/25 text-[#DC5252]'
              }`}
            >
              {healthLoading ? (
                <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              ) : isHealthy ? (
                <span className="inline-block w-2 h-2 rounded-full bg-[#16A36A] shrink-0" />
              ) : (
                <AlertCircle className="w-3 h-3 shrink-0" />
              )}
              <span className="text-[11px] font-semibold whitespace-nowrap">{statusLabel}</span>
            </button>

            <span className="text-[11px] text-[#64748B] mt-0.5 whitespace-nowrap">
              {healthLoading
                ? 'FastAPI /api/health'
                : isHealthy && health
                ? `${health.model} • ${health.framework} • Model & Scaler loaded`
                : 'Physical sensors not connected'}
            </span>

            {statusPopoverOpen && (
              <div className="absolute left-0 top-full mt-2 w-72 bg-white border border-[#E5EAF1] rounded-2xl shadow-lg p-4 z-50 space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#E5EAF1]">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-[#2563EB]" />
                    <span className="text-xs font-bold text-[#172B4D]">Backend API Status</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void checkHealth()}
                    disabled={healthLoading}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:text-[#163B65] disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`w-3 h-3 ${healthLoading ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                {healthLoading ? (
                  <div className="text-xs text-[#64748B] flex items-center gap-2 py-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB]" />
                    <span>Checking connection...</span>
                  </div>
                ) : isHealthy && health ? (
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Status</span>
                      <span className="font-semibold text-[#16A36A] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Backend API Healthy
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Model</span>
                      <span className="font-semibold text-[#172B4D]">{health.model}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Framework</span>
                      <span className="font-semibold text-[#172B4D]">{health.framework}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Model loaded</span>
                      <span className="font-semibold text-[#16A36A]">
                        {health.model_loaded ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#64748B]">Scaler loaded</span>
                      <span className="font-semibold text-[#16A36A]">
                        {health.scaler_loaded ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs text-[#DC5252] space-y-1">
                    <div className="font-semibold">Backend API Unavailable</div>
                    {healthError && <p className="text-[11px] break-words">{healthError}</p>}
                  </div>
                )}

                <div className="pt-2 border-t border-[#E5EAF1] text-[11px] text-[#64748B]">
                  Inference uses manual AI4I 2020 inputs; physical CNC telemetry is not connected.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Wide Rounded Search Input */}
        <form
          onSubmit={handleSearchSubmit}
          className="hidden lg:flex flex-1 justify-center max-w-md xl:max-w-lg min-w-0"
        >
          <div className="relative w-full">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#64748B]">
              <Search className="w-4 h-4" />
            </span>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search prediction, SHAP, robustness, history..."
              className="w-full h-10 pl-10 pr-16 bg-[#F7F9FC] border border-[#E5EAF1] rounded-full text-sm text-[#172B4D] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-all"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <kbd className="text-[10px] font-semibold bg-white border border-[#E5EAF1] text-[#64748B] px-2 py-0.5 rounded-md">
                Ctrl + K
              </kbd>
            </div>
          </div>
        </form>

        {/* Right: Notifications (Honest Empty State) & User Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          {/* Notification Bell + Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileOpen(false);
                setStatusPopoverOpen(false);
              }}
              className="relative w-10 h-10 flex items-center justify-center text-[#64748B] hover:text-[#172B4D] bg-[#F7F9FC] hover:bg-[#E8F1FF] border border-[#E5EAF1] rounded-xl transition-colors cursor-pointer"
              aria-label="View notifications"
              aria-expanded={notificationsOpen}
            >
              <Bell className="w-[18px] h-[18px]" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-72 bg-white border border-[#E5EAF1] rounded-2xl shadow-lg p-4 z-50">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#E5EAF1]">
                  <span className="text-sm font-bold text-[#172B4D]">Notifications</span>
                  <span className="text-[11px] font-semibold text-[#64748B] bg-[#F7F9FC] border border-[#E5EAF1] px-2 py-0.5 rounded-full">
                    0 Unread
                  </span>
                </div>
                <div className="py-5 text-center space-y-1.5">
                  <Bell className="w-5 h-5 text-[#94A3B8] mx-auto" />
                  <p className="text-xs font-semibold text-[#172B4D]">No new notifications.</p>
                  <p className="text-[11px] text-[#64748B]">
                    Live plant alerting and PLC telemetry notifications are not configured in this prototype.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* User Profile + Dropdown */}
          <div className="relative pl-2.5 sm:pl-3 border-l border-[#E5EAF1]">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotificationsOpen(false);
                setStatusPopoverOpen(false);
              }}
              aria-expanded={profileOpen}
              className="flex items-center gap-2.5 cursor-pointer text-left rounded-xl py-1 px-1.5 hover:bg-[#F7F9FC] transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#163B65] to-[#2563EB] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                SB
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-bold text-[#172B4D] whitespace-nowrap">Sanjay Kumar B</div>
                <div className="text-[11px] text-[#64748B] whitespace-nowrap">Project Author</div>
              </div>
              <ChevronDown className="w-4 h-4 text-[#64748B] hidden sm:block shrink-0" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-[#E5EAF1] rounded-2xl shadow-lg p-2 z-50">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/settings');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#172B4D] hover:bg-[#F7F9FC] transition-colors cursor-pointer"
                >
                  Platform Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    navigate('/history');
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-[#172B4D] hover:bg-[#F7F9FC] transition-colors cursor-pointer"
                >
                  Prediction History
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

