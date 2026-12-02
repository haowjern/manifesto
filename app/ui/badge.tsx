import type { ReactNode } from 'react';
import type { PledgeStatus } from '../pledges';
import { cn } from '@/lib/utils';

const statusStyles: Partial<Record<PledgeStatus, string>> = {
  Met: 'bg-status-success text-status-success-foreground',
  'Partly met': 'bg-status-partial text-status-partial-foreground',
  'Not met': 'bg-status-missed text-status-missed-foreground',
  'Not met by the deadline': 'bg-status-missed text-status-missed-foreground',
};

export function Badge({ children, status }: { children: ReactNode; status: PledgeStatus }) {
  return (
    <span data-slot="badge" data-status={status} className={cn(
      'w-fit rounded-full px-2.5 py-1 text-[length:var(--ui-font-badge)]',
      statusStyles[status] ?? 'bg-secondary text-secondary-foreground',
    )}>
      {children}
    </span>
  );
}
