import React from 'react';

type BadgeVariant = 'success' | 'warning' | 'critical' | 'info' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ 
  children, 
  variant = 'neutral',
  className = '' 
}) => {
  const variantStyles = {
    success: 'bg-[#16A36A]/10 text-[#16A36A] border border-[#16A36A]/20',
    warning: 'bg-[#D99A23]/10 text-[#D99A23] border border-[#D99A23]/20',
    critical: 'bg-[#DC5252]/10 text-[#DC5252] border border-[#DC5252]/20',
    info: 'bg-[#2563EB]/10 text-[#2563EB] border border-[#2563EB]/20',
    neutral: 'bg-[#F7F9FC] text-[#64748B] border border-[#E5EAF1]',
  };

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${variantStyles[variant]} ${className}`}>
      {children}
    </span>
  );
};
