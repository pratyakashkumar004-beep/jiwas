import { STATES } from '@/lib/validate';
type V = Partial<Record<'name' | 'phone' | 'email' | 'address' | 'city' | 'state' | 'pincode', string>>;
export function AddressFields({ v = {}, email = true, required = true }: { v?: V; email?: boolean; required?: boolean }) {
  const f = (name: keyof V, label: string, extra: React.InputHTMLAttributes<HTMLInputElement>) =>
    <label><span className="lbl">{label}</span><input name={name} defaultValue={v[name]} required={required} className="field" {...extra} /></label>;
  return <div className="grid gap-3 md:grid-cols-2">
    {f('name', 'Full name', { autoComplete: 'name' })}{f('phone', 'Mobile number', { type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}
    {email && f('email', 'Email', { type: 'email', autoComplete: 'email' })}
    <label className="md:col-span-2"><span className="lbl">Full delivery address</span><textarea name="address" defaultValue={v.address} required={required} rows={3} className="field" autoComplete="street-address" /></label>
    {f('city', 'City', { autoComplete: 'address-level2' })}
    <label><span className="lbl">State</span><select name="state" defaultValue={v.state || ''} required={required} className="field" autoComplete="address-level1"><option value="">Select</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
    {f('pincode', 'PIN code', { inputMode: 'numeric', maxLength: 6, autoComplete: 'postal-code' })}
  </div>;
}
