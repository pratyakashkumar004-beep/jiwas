import Link from 'next/link';
export default function NF() {
  return <div className="wrap py-24 text-center"><h1>Page not found</h1><p className="my-4">This thread leads nowhere.</p><Link className="btn" href="/shop">Browse the collection</Link></div>;
}
