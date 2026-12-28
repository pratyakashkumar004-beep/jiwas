import { notFound } from 'next/navigation';
import { settings } from '@/lib/catalog';
import { POLICIES } from '@/lib/policies';
type Props = { params: Promise<{ slug: string }> };
async function load(slug: string) {
  if (!Object.hasOwn(POLICIES, slug)) notFound();
  const text = (await settings())[`policy_${slug}`];
  if (!text) notFound();
  return { title: POLICIES[slug as keyof typeof POLICIES], text };
}
export async function generateMetadata({ params }: Props) { return { title: (await load((await params).slug)).title }; }
export default async function Page({ params }: Props) {
  const { title, text } = await load((await params).slug);
  return <div className="wrap max-w-2xl py-8"><h1 className="mb-4 !text-3xl">{title}</h1><p className="whitespace-pre-line">{text}</p></div>;
}
