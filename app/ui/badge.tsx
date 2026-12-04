import type { ReactNode } from 'react';
import type { PledgeStatus } from '../pledges';
import { cn } from '@/lib/utils';

const statusStyles: Partial<Record<PledgeStatus, string>> = {
  Fulfilled: 'bg-status-success text-status-success-foreground',
  'In progress': 'bg-status-progress text-status-progress-foreground',
  'Partially fulfilled': 'bg-status-progress text-status-progress-foreground',
  Unfulfilled: 'bg-status-missed text-status-missed-foreground',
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
