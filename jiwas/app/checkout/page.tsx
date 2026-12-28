import type { Metadata } from 'next';
import { currentUser } from '@/lib/auth';
import { razorpayReady } from '@/lib/orders';
import { Checkout } from '@/components/Checkout';
export const metadata: Metadata = { title: 'Checkout', robots: { index: false } };
export default async function Page() { return <Checkout user={await currentUser()} online={razorpayReady()} />; }
