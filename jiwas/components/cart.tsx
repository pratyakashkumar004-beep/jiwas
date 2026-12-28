'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
export type Line = { id: number; size: string; qty: number };
type Ctx = { lines: Line[]; ready: boolean; count: number; add: (l: Line) => void; set: (id: number, size: string, qty: number) => void; clear: () => void };
const C = createContext<Ctx>(null!);
export const useCart = () => useContext(C);
const KEY = 'jiwas-cart';

function read(): Line[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((l) => Number.isInteger(l.id) && Number.isInteger(l.qty) && l.qty > 0 && typeof l.size === 'string') : [];
  } catch { return []; }
}
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    setLines(read()); setReady(true);
    const sync = () => setLines(read());
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const save = useCallback((fn: (l: Line[]) => Line[]) => setLines(() => {
    const next = fn(read());
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
    return next;
  }), []);
  const same = (a: Line, id: number, size: string) => a.id === id && a.size === size;
  const add = useCallback((n: Line) => save((ls) => ls.some((l) => same(l, n.id, n.size))
    ? ls.map((l) => same(l, n.id, n.size) ? { ...l, qty: Math.min(l.qty + n.qty, 20) } : l) : [...ls, n]), [save]);
  const set = useCallback((id: number, size: string, qty: number) => save((ls) => qty < 1
    ? ls.filter((l) => !same(l, id, size)) : ls.map((l) => same(l, id, size) ? { ...l, qty: Math.min(qty, 20) } : l)), [save]);
  const clear = useCallback(() => save(() => []), [save]);
  return <C.Provider value={{ lines, ready, count: lines.reduce((n, l) => n + l.qty, 0), add, set, clear }}>{children}</C.Provider>;
}
