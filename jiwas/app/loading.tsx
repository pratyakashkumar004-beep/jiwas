import Image from 'next/image';
export default function Loading() {
  return <div role="status" className="grid min-h-[60vh] place-items-center"><div className="text-center">
    <Image src="/brand/logo.png" alt="" width={130} height={130} className="animate-pulse" priority /><p className="mt-3 font-serif italic">Unfolding elegance…</p></div></div>;
}
