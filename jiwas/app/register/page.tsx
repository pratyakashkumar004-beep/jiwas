import Link from 'next/link';
import { ActionForm } from '@/components/ActionForm';
import { register } from '../actions';
export const metadata = { title: 'Create account', robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  return <div className="wrap max-w-md py-10"><h1 className="mb-4 !text-3xl">Create your account</h1>
    <ActionForm action={register} submit="Register"><input type="hidden" name="next" value={(await searchParams).next ?? ''} />
      <label><span className="lbl">Full name</span><input name="name" required autoComplete="name" className="field" /></label>
      <label><span className="lbl">Email</span><input name="email" type="email" required autoComplete="email" className="field" /></label>
      <label><span className="lbl">Mobile number</span><input name="phone" type="tel" required autoComplete="tel" className="field" /></label>
      <label><span className="lbl">Password (8+ characters)</span><input name="password" type="password" required minLength={8} autoComplete="new-password" className="field" /></label></ActionForm>
    <p className="mt-4 text-sm">Already registered? <Link className="underline" href="/login">Sign in</Link></p></div>;
}
