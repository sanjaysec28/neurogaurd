import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Zap, 
  Layers, 
  ShieldCheck, 
  BarChart3, 
  History, 
  Settings
} from 'lucide-react';

export const RoundedNav: React.FC = () => {
  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'Predict', path: '/predict', icon: Zap },
    { label: 'Explainability', path: '/explainability', icon: Layers },
    { label: 'Robustness', path: '/robustness', icon: ShieldCheck },
    { label: 'Models', path: '/models', icon: BarChart3 },
    { label: 'History', path: '/history', icon: History },
    { label: 'Settings', path: '/settings', icon: Settings },
  ];

  return (
    <div className="w-full bg-[#F7F9FC] pt-5 pb-1">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-7 xl:px-9 flex justify-center">
        <nav
          aria-label="Primary navigation"
          className="bg-white border border-[#E5EAF1] rounded-full p-1.5 shadow-[0_4px_16px_rgba(22,59,101,0.05)] flex items-center gap-1 sm:gap-1.5 lg:gap-2 overflow-x-auto no-scrollbar max-w-full"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center justify-center gap-2 px-4 lg:px-5 xl:px-6 h-10 rounded-full text-sm font-semibold transition-all duration-200 shrink-0 whitespace-nowrap ${
                    isActive
                      ? 'bg-[#2563EB] text-white shadow-sm shadow-blue-500/25'
                      : 'text-[#163B65] hover:bg-[#F7F9FC] hover:text-[#2563EB]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#163B65]/75'}`} />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
