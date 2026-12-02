import React, { useEffect, useRef, useState } from 'react';
import { ShieldCheck, Search, Bell, ChevronDown, AlertTriangle, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface HeaderProps {
  setMobileOpen?: (open: boolean) => void;
}

export const Header: React.FC<HeaderProps> = () => {
  const navigate = useNavigate();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === 'Escape') {
        setNotificationsOpen(false);
        setProfileOpen(false);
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
    else if (q.includes('setting')) navigate('/settings');
    else navigate('/dashboard');
  };

  return (
    <header className="h-[72px] bg-white border-b border-[#E5EAF1] sticky top-0 z-40 shadow-[0_1px_3px_rgba(0,0,0,0.02)]">
      <div className="max-w-[1600px] mx-auto h-full px-4 sm:px-7 xl:px-9 flex items-center justify-between gap-4 lg:gap-6">
        {/* Left: Brand Logo & Plant Status */}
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

          {/* Plant Online Status + Last sync */}
          <div className="hidden md:flex flex-col justify-center shrink-0">
            <div className="inline-flex items-center gap-1.5 bg-[#16A36A]/10 border border-[#16A36A]/20 px-2.5 py-0.5 rounded-full w-fit">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#16A36A] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#16A36A]" />
              </span>
              <span className="text-[11px] font-semibold text-[#16A36A] whitespace-nowrap">
                Plant Online
              </span>
            </div>
            <span className="text-[11px] text-[#64748B] mt-0.5 whitespace-nowrap">
              Last sync: <span className="font-medium text-[#172B4D]">Just now</span>
            </span>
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
              placeholder="Search machines, predictions, or reports..."
              className="w-full h-10 pl-10 pr-16 bg-[#F7F9FC] border border-[#E5EAF1] rounded-full text-sm text-[#172B4D] placeholder-[#64748B] focus:outline-none focus:border-[#2563EB] focus:bg-white transition-all"
            />
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <kbd className="text-[10px] font-semibold bg-white border border-[#E5EAF1] text-[#64748B] px-2 py-0.5 rounded-md">
                Ctrl + K
              </kbd>
            </div>
          </div>
        </form>

        {/* Right: Notifications & User Profile */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          {/* Notification Bell + Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              className="relative w-10 h-10 flex items-center justify-center text-[#64748B] hover:text-[#172B4D] bg-[#F7F9FC] hover:bg-[#E8F1FF] border border-[#E5EAF1] rounded-xl transition-colors cursor-pointer"
              aria-label="View notifications"
            >
              <Bell className="w-[18px] h-[18px]" />
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#DC5252] rounded-full ring-2 ring-white" />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E5EAF1] rounded-2xl shadow-lg p-4 z-50">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
                  <span className="text-sm font-bold text-[#172B4D]">Notifications</span>
                  <span className="text-[11px] font-semibold text-[#DC5252] bg-[#DC5252]/10 px-2 py-0.5 rounded-full">
                    3 Unread
                  </span>
                </div>
                <div className="divide-y divide-[#E5EAF1]">
                  <div className="py-2.5 flex items-start gap-2.5">
                    <ShieldAlert className="w-4 h-4 text-[#DC5252] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-[#172B4D]">CNC-04 — High failure risk</p>
                      <p className="text-[11px] text-[#64748B]">Health score dropped to 48 • 2 min ago</p>
                    </div>
                  </div>
                  <div className="py-2.5 flex items-start gap-2.5">
                    <AlertTriangle className="w-4 h-4 text-[#D99A23] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-[#172B4D]">PMP-02 — Abnormal vibration</p>
                      <p className="text-[11px] text-[#64748B]">RMS threshold exceeded • 11 min ago</p>
                    </div>
                  </div>
                  <div className="py-2.5 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#16A36A] mt-0.5 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-[#172B4D]">MTR-07 — Sensor recalibrated</p>
                      <p className="text-[11px] text-[#64748B]">Monitoring temperature rise • 18 min ago</p>
                    </div>
                  </div>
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
              }}
              className="flex items-center gap-2.5 cursor-pointer text-left rounded-xl py-1 px-1.5 hover:bg-[#F7F9FC] transition-colors"
            >
              <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#163B65] to-[#2563EB] text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                SB
              </div>
              <div className="hidden sm:block leading-tight">
                <div className="text-sm font-bold text-[#172B4D] whitespace-nowrap">Sanjay Kumar B</div>
                <div className="text-[11px] text-[#64748B] whitespace-nowrap">Reliability Engineer</div>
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
                  Activity & Audit Logs
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
