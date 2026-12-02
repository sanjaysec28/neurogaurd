import React from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  children: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  icon,
  children,
  className = '',
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-semibold rounded-xl transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed';

  const variantStyles = {
    primary: 'bg-[#163B65] text-white hover:bg-[#112d4e] shadow-sm shadow-[#163B65]/20',
    secondary: 'bg-[#E8F1FF] text-[#2563EB] hover:bg-[#d0e3ff]',
    outline: 'bg-white text-[#172B4D] border border-[#E5EAF1] hover:bg-[#F7F9FC] hover:border-[#CBD5E1]',
    danger: 'bg-[#DC5252] text-white hover:bg-[#c24141] shadow-sm shadow-[#DC5252]/20',
    ghost: 'text-[#64748B] hover:text-[#172B4D] hover:bg-[#F7F9FC]',
  };

  const sizeStyles = {
    sm: 'px-3 py-1.5 text-xs gap-1.5',
    md: 'px-4 py-2.5 text-sm gap-2',
    lg: 'px-6 py-3.5 text-base gap-2.5',
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
      disabled={disabled}
      {...props}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </button>
  );
};
