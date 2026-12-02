'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex min-h-[var(--target-min)] items-center justify-center rounded-lg border border-solid border-transparent px-3 py-1.5 text-[length:var(--ui-font-control)] font-semibold select-none disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground hover:bg-primary/90',
        outline: 'border-input bg-background text-primary hover:bg-muted',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

type ButtonProps = Omit<ButtonPrimitive.Props, 'className'> & VariantProps<typeof buttonVariants> & {
  className?: string;
};

export function Button({ className, variant, type = 'button', ...props }: ButtonProps) {
  return <ButtonPrimitive {...props} type={type} data-slot="button" className={cn(buttonVariants({ variant }), className)} />;
}
