import React from 'react';
import { Card } from './Card';
import { TrendingUp, TrendingDown, LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  isPositive?: boolean;
  icon: LucideIcon;
  description?: string;
  statusColor?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  change,
  isPositive = true,
  icon: Icon,
  description,
  statusColor = 'text-[#2563EB] bg-[#E8F1FF]'
}) => {
  return (
    <Card padding="md" className="relative overflow-hidden group hover:border-[#CBD5E1] transition-all">
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm font-medium text-[#64748B]">{title}</span>
        <div className={`p-2.5 rounded-xl ${statusColor}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-baseline justify-between">
        <div className="text-3xl font-bold text-[#172B4D] tracking-tight">{value}</div>
        {change && (
          <div className={`flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full ${
            isPositive ? 'bg-[#16A36A]/10 text-[#16A36A]' : 'bg-[#DC5252]/10 text-[#DC5252]'
          }`}>
            {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
            <span>{change}</span>
          </div>
        )}
      </div>

      {description && (
        <p className="text-xs text-[#64748B] mt-2 border-t border-[#E5EAF1] pt-2">
          {description}
        </p>
      )}
    </Card>
  );
};
