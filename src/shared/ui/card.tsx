import type { ComponentProps } from 'react';
import { cn } from '@/shared/utils';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="card"
      className={cn('rounded-[18px] bg-card text-card-foreground', className)}
      {...props}
    />
  );
}
