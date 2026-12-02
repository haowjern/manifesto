'use client';

import { Input as InputPrimitive } from '@base-ui/react/input';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

type InputProps = Omit<ComponentProps<typeof InputPrimitive>, 'className'> & { className?: string };

export function Input({ className, ...props }: InputProps) {
  return <InputPrimitive {...props} data-slot="input" className={cn(
    'ui-field w-full min-w-0 min-h-[var(--field-height)] rounded-lg border border-solid border-input bg-background px-3 py-2.5 text-foreground',
    className,
  )} />;
}
