/** All money is stored in paise. */
export const inr = (p: number) => '₹' + (p / 100).toLocaleString('en-IN', { maximumFractionDigits: 2 });
export const STATUSES = ['awaiting_payment', 'placed', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'] as const;
export const label = (s: string) => s.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
