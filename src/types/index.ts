export interface NavItem {
  label: string;
  path: string;
  icon: string;
  badge?: string | number;
}

export type MachineStatus = 'healthy' | 'warning' | 'critical' | 'offline';

export interface Machine {
  id: string;
  name: string;
  section: string;
  status: MachineStatus;
  healthScore: number;
  temperature: number;
  vibration: number;
  pressure: number;
  rpm: number;
  lastInspection: string;
}

export interface MetricItem {
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  icon: string;
  description?: string;
}
