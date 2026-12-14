import * as React from 'react';
import { Progress as Primitive } from 'radix-ui';
import { cn } from '@/shared/utils';

export function Progress({
  className,
  value,
  ...props
}: React.ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      data-slot="progress"
      className={cn(
        'relative h-1.5 w-full overflow-hidden rounded-full bg-muted',
        className,
      )}
      value={value}
      {...props}>
      <Primitive.Indicator
        className="h-full w-full rounded-full bg-primary transition-transform"
        style={{ transform: 'translateX(-' + (100 - (value ?? 0)) + '%)' }}
      />
    </Primitive.Root>
  );
}
