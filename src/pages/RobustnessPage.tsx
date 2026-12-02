import React from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { ShieldAlert, ShieldCheck } from 'lucide-react';

export const RobustnessPage: React.FC = () => {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <Badge variant="warning">Adversarial Testing</Badge>
        <h1 className="text-2xl lg:text-3xl font-bold text-[#172B4D] mt-1 tracking-tight">
          Model Robustness & Uncertainty Analysis
        </h1>
        <p className="text-sm text-[#64748B]">
          Evaluate ML model resilience against sensor noise, missing telemetry data, and adversarial perturbations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card padding="md">
          <div className="text-[#16A36A] mb-3"><ShieldCheck className="w-8 h-8" /></div>
          <h3 className="font-bold text-base text-[#172B4D] mb-1">Gaussian Noise Resilience</h3>
          <p className="text-xs text-[#64748B] mb-4">Tested with up to 15% random sensor jitter.</p>
          <div className="text-xl font-bold text-[#172B4D]">96.4% Stability</div>
        </Card>

        <Card padding="md">
          <div className="text-[#D99A23] mb-3"><ShieldAlert className="w-8 h-8" /></div>
          <h3 className="font-bold text-base text-[#172B4D] mb-1">Missing Sensor Imputation</h3>
          <p className="text-xs text-[#64748B] mb-4">Performance drop when 20% of telemetry packets drop.</p>
          <div className="text-xl font-bold text-[#172B4D]">91.2% Stability</div>
        </Card>

        <Card padding="md">
          <div className="text-[#2563EB] mb-3"><ShieldCheck className="w-8 h-8" /></div>
          <h3 className="font-bold text-base text-[#172B4D] mb-1">Adversarial Perturbation</h3>
          <p className="text-xs text-[#64748B] mb-4">Fast Gradient Sign Method (FGSM) test results.</p>
          <div className="text-xl font-bold text-[#172B4D]">88.9% Stability</div>
        </Card>
      </div>
    </div>
  );
};
