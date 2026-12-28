'use client';
export default function Err({ reset }: { reset: () => void }) {
  return <div className="wrap py-24 text-center"><h2>Something went wrong</h2><p className="my-4">Please try again in a moment.</p><button className="btn" onClick={reset}>Try again</button></div>;
}
