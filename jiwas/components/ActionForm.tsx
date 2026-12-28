'use client';
import { startTransition, useActionState } from 'react';
export type State = { error?: string; ok?: string } | null;
type Action = (s: State, f: FormData) => Promise<State>;
export function ActionForm({ action, submit, children, className = 'grid gap-4', buttonClass = 'btn', confirm: ask }:
  { action: Action; submit: string; children?: React.ReactNode; className?: string; buttonClass?: string; confirm?: string }) {
  const [state, run, pending] = useActionState(action, null);
  return (
    // onSubmit keeps typed values when the server rejects a field.
    <form className={className} action={run} onSubmit={(e) => {
      e.preventDefault();
      if (ask && !window.confirm(ask)) return;
      const data = new FormData(e.currentTarget);
      startTransition(() => run(data));
    }}>
      {children}
      {state?.error && <p className="err" role="alert">{state.error}</p>}
      {state?.ok && <p className="ok" role="status">{state.ok}</p>}
      <button className={buttonClass} disabled={pending}>{pending ? 'Please wait…' : submit}</button>
    </form>
  );
}
