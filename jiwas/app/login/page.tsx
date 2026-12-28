import Link from 'next/link';
import Image from 'next/image';
import { ActionForm } from '@/components/ActionForm';
import { login } from '../actions';
export const metadata = { title: 'Sign in', robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = (await searchParams).next ?? '';
  return <div className="wrap max-w-md py-10 text-center"><Image src="/brand/logo.png" alt="" width={90} height={90} className="mx-auto" /><h1 className="my-3 !text-3xl">Welcome back</h1>
    <div className="text-left"><ActionForm action={login} submit="Sign in"><input type="hidden" name="next" value={next} />
      <label><span className="lbl">Email</span><input name="email" type="email" required autoComplete="email" className="field" /></label>
      <label><span className="lbl">Password</span><input name="password" type="password" required autoComplete="current-password" className="field" /></label></ActionForm></div>
    <p className="mt-4 text-sm">New here? <Link className="underline" href={`/register?next=${encodeURIComponent(next)}`}>Create an account</Link></p>
    <p className="mt-2 text-sm text-mauve">Forgot your password? <Link className="underline" href="/contact">Contact us</Link>.</p></div>;
}
