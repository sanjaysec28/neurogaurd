import React from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { History, FileText } from 'lucide-react';

export const HistoryPage: React.FC = () => {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <Badge variant="neutral">Audit Trail</Badge>
        <h1 className="text-2xl lg:text-3xl font-bold text-[#172B4D] mt-1 tracking-tight">
          History & Audit Logs
        </h1>
        <p className="text-sm text-[#64748B]">
          Complete chronological record of maintenance actions, sensor anomalies, and AI prediction events.
        </p>
      </div>

      <Card padding="md">
        <div className="space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#16A36A]/10 text-[#16A36A] rounded-xl">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#172B4D]">Preventive Maintenance Ticket #8841</div>
                <p className="text-xs text-[#64748B]">Hydraulic Press Alpha bearing lubrication completed by technician J. Miller</p>
              </div>
            </div>
            <span className="text-xs font-mono text-[#64748B]">2 hours ago</span>
          </div>

          <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#DC5252]/10 text-[#DC5252] rounded-xl">
                <FileText className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-bold text-[#172B4D]">Anomaly Alert Triggered: Sector Alpha</div>
                <p className="text-xs text-[#64748B]">Thermal excursion detected on Main Bearing #4 (84.2°C)</p>
              </div>
            </div>
            <span className="text-xs font-mono text-[#64748B]">4 hours ago</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
