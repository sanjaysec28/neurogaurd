import React from 'react';
import { ArrowRight, Layers } from 'lucide-react';

const CURRENT_PIPELINE_STEPS = [
  'CNC Machine Reference',
  'Sensor Inputs (5 AI4I Features)',
  'Preprocessing / StandardScaler',
  'NeuroGuard MLP',
  'Failure-Risk Output',
];

const PROPOSED_INDUSTRIAL_STEPS = [
  'Physical sensors & CNC controller',
  'PLC / Industrial IoT gateway',
  'FastAPI Backend',
  'NeuroGuard MLP model',
  'Dashboard',
];

export const MachineDataFlow: React.FC = () => {
  return (
    <div className="px-4 sm:px-5 py-3.5 bg-[#F7F9FC] border-t border-[#E5EAF1] space-y-2.5">
      {/* Active Prototype Data Flow */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#172B4D] shrink-0 lg:w-48">
          <Layers className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
          <span>Active Data Pipeline</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {CURRENT_PIPELINE_STEPS.map((step, index) => (
            <React.Fragment key={step}>
              <span className="px-2 py-0.5 rounded-md bg-white border border-[#E5EAF1] text-[11px] font-semibold text-[#172B4D]">
                {step}
              </span>
              {index < CURRENT_PIPELINE_STEPS.length - 1 && (
                <ArrowRight className="w-3 h-3 text-[#64748B] shrink-0" />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Proposed Future Industrial Integration */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-2 pt-2 border-t border-[#E5EAF1]">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#64748B] shrink-0 lg:w-48">
          <span>Proposed Industrial Integration</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {PROPOSED_INDUSTRIAL_STEPS.map((step, index) => (
            <React.Fragment key={step}>
              <span className="px-2 py-0.5 rounded-md bg-[#EEF2F7] border border-[#E2E8F0] text-[10px] font-medium text-[#475569]">
                {step}
              </span>
              {index < PROPOSED_INDUSTRIAL_STEPS.length - 1 && (
                <ArrowRight className="w-3 h-3 text-[#94A3B8] shrink-0" />
              )}
            </React.Fragment>
          ))}
          <span className="text-[10px] text-[#64748B] italic ml-1">
            (Conceptual target — PLC/IoT not connected)
          </span>
        </div>
      </div>
    </div>
  );
};
