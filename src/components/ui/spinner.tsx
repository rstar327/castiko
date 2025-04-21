import React from 'react';
import { cn } from '@/lib/utils';

interface SpinnerProps {
  className?: string;
  size?: 'small' | 'medium' | 'large';
  color?: 'primary' | 'white';
}

export function Spinner({ className, size = 'medium', color = 'primary' }: SpinnerProps) {
  const sizeClass = {
    small: 'h-4 w-4 border-2',
    medium: 'h-8 w-8 border-3',
    large: 'h-12 w-12 border-4',
  };
  
  const colorClass = {
    primary: 'border-t-[#780177]',
    white: 'border-t-white',
  };

  return (
    <div 
      className={cn(
        'animate-spin rounded-full border-gray-300 border-t-transparent', 
        sizeClass[size],
        colorClass[color],
        className
      )}
    />
  );
}

export default Spinner; 