export const pledgeStatuses = [
  'Fulfilled', 'Partially fulfilled', 'In progress', 'Not started', 'Unfulfilled',
] as const;

export function normalizePledgeStatus(status: unknown) {
  if (status === 'Insufficient evidence') return undefined;
  if (status === 'Met') return 'Fulfilled';
  if (status === 'Not met') return 'Unfulfilled';
  if (status === 'Partly met') return 'Partially fulfilled';
  return status;
}
