import React from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Sparkles, BarChart2, HelpCircle } from 'lucide-react';

export const ExplainabilityPage: React.FC = () => {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <Badge variant="info">XAI & Feature Importance</Badge>
        <h1 className="text-2xl lg:text-3xl font-bold text-[#172B4D] mt-1 tracking-tight">
          Explainable AI (SHAP & LIME Diagnostics)
        </h1>
        <p className="text-sm text-[#64748B]">
          Inspect feature contributions, SHAP values, and model decision pathways for industrial sensor anomalies.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card padding="md">
          <h3 className="font-bold text-base text-[#172B4D] mb-1">SHAP Global Feature Importance</h3>
          <p className="text-xs text-[#64748B] mb-6">Relative impact of sensor telemetry on failure prediction outputs.</p>
          
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Bearing Vibration RMS</span>
                <span className="text-[#2563EB]">42.8%</span>
              </div>
              <div className="w-full h-3 bg-[#F7F9FC] rounded-full overflow-hidden border border-[#E5EAF1]">
                <div className="h-full bg-[#2563EB] rounded-full" style={{ width: '42.8%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Lubricant Viscosity</span>
                <span className="text-[#2563EB]">28.4%</span>
              </div>
              <div className="w-full h-3 bg-[#F7F9FC] rounded-full overflow-hidden border border-[#E5EAF1]">
                <div className="h-full bg-[#2563EB] rounded-full" style={{ width: '28.4%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Operating Temperature</span>
                <span className="text-[#2563EB]">18.2%</span>
              </div>
              <div className="w-full h-3 bg-[#F7F9FC] rounded-full overflow-hidden border border-[#E5EAF1]">
                <div className="h-full bg-[#2563EB] rounded-full" style={{ width: '18.2%' }}></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold mb-1">
                <span>Hydraulic Pressure Delta</span>
                <span className="text-[#2563EB]">10.6%</span>
              </div>
              <div className="w-full h-3 bg-[#F7F9FC] rounded-full overflow-hidden border border-[#E5EAF1]">
                <div className="h-full bg-[#2563EB] rounded-full" style={{ width: '10.6%' }}></div>
              </div>
            </div>
          </div>
        </Card>

        <Card padding="md">
          <h3 className="font-bold text-base text-[#172B4D] mb-1">Local LIME Waterfall Explanation</h3>
          <p className="text-xs text-[#64748B] mb-6">Individual prediction breakdown for Asset #101 (Hydraulic Press Alpha).</p>
          
          <div className="bg-[#F7F9FC] p-4 rounded-xl border border-[#E5EAF1] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#64748B]">Base Model Value:</span>
              <span className="font-mono font-bold">0.12 (Normal)</span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#DC5252]">
              <span>+ Vibration &gt; 4.0 mm/s:</span>
              <span className="font-mono font-bold">+0.48 Risk</span>
            </div>
            <div className="flex items-center justify-between text-xs text-[#DC5252]">
              <span>+ Temp &gt; 80°C:</span>
              <span className="font-mono font-bold">+0.22 Risk</span>
            </div>
            <div className="pt-2 border-t border-[#E5EAF1] flex items-center justify-between text-xs font-bold text-[#172B4D]">
              <span>Final Anomaly Probability:</span>
              <span className="font-mono text-[#DC5252]">0.82 (High)</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};
