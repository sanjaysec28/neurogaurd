import React from 'react';
import { Card } from '../components/common/Card';
import { Badge } from '../components/common/Badge';
import { Button } from '../components/common/Button';
import { Settings, Shield, Bell, Database } from 'lucide-react';

export const SettingsPage: React.FC = () => {
  return (
    <div className="space-y-6 animate-fadeIn">
      <div>
        <Badge variant="neutral">System Config</Badge>
        <h1 className="text-2xl lg:text-3xl font-bold text-[#172B4D] mt-1 tracking-tight">
          Platform Settings & Configurations
        </h1>
        <p className="text-sm text-[#64748B]">
          Manage alert thresholds, sensor data ingestion intervals, and user role permissions.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card padding="md" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#E8F1FF] text-[#2563EB] rounded-xl">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#172B4D]">Alert Notifications</h3>
              <p className="text-xs text-[#64748B]">Configure threshold triggers and email/SMS alerts</p>
            </div>
          </div>
          <div className="space-y-3 pt-2">
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span className="text-[#172B4D]">Critical Thermal Alerts</span>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#2563EB]" />
            </label>
            <label className="flex items-center justify-between text-sm cursor-pointer">
              <span className="text-[#172B4D]">Daily RUL Summary Report</span>
              <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#2563EB]" />
            </label>
          </div>
        </Card>

        <Card padding="md" className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#E8F1FF] text-[#2563EB] rounded-xl">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#172B4D]">Sensor Ingestion API</h3>
              <p className="text-xs text-[#64748B]">FastAPI telemetry stream endpoint settings</p>
            </div>
          </div>
          <div className="space-y-3 pt-2">
            <div>
              <label className="text-xs font-semibold text-[#64748B] block mb-1">API Endpoint URL</label>
              <input type="text" readOnly value="https://api.neuroguard.io/v1/telemetry" className="w-full px-3 py-2 bg-[#F7F9FC] border border-[#E5EAF1] rounded-xl text-xs font-mono text-[#172B4D]" />
            </div>
            <Button variant="outline" size="sm">Regenerate API Key</Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
