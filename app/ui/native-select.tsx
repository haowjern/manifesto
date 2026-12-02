import type { ComponentProps } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <span data-slot="native-select-wrapper" className="relative block min-w-0">
      <select {...props} data-slot="native-select" className={cn(
        'ui-field w-full min-h-[var(--field-height)] appearance-none rounded-lg border border-solid border-input bg-background py-2.5 pr-8 pl-3 text-foreground',
        className,
      )} />
      <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-3.5 -translate-y-1/2 text-primary" />
    </span>
  );
}
