import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card: React.FC<CardProps> = ({ 
  children, 
  className = '', 
  padding = 'md',
  ...props 
}) => {
  const paddingStyles = {
    none: '',
    sm: 'p-4',
    md: 'p-5',
    lg: 'p-6',
  };

  return (
    <div 
      className={`bg-white rounded-[18px] border border-[#E5EAF1] shadow-[0_2px_8px_rgba(0,0,0,0.02)] ${paddingStyles[padding]} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
