import { z } from 'zod';
export const email = z.string().trim().toLowerCase().max(120).pipe(z.email('Enter a valid email.'));
export const phone = z.string().transform((s) => s.replace(/[\s-]/g, '').replace(/^(\+91|0)/, '')).pipe(z.string().regex(/^[6-9]\d{9}$/, 'Enter a 10-digit Indian mobile number.'));
const text = (label: string, min: number, max: number) => z.string().trim().min(min, `Enter ${label}.`).max(max);
export const address = z.object({
  name: text('your name', 2, 80), phone, email,
  address: text('your full address', 10, 300), city: text('your city', 2, 60), state: text('your state', 2, 60),
  pincode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Enter a 6-digit PIN code.'),
});
export const first = (e: z.ZodError) => e.issues[0].message;
export const STATES = ['Andaman and Nicobar Islands','Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chandigarh','Chhattisgarh','Dadra and Nagar Haveli and Daman and Diu','Delhi','Goa','Gujarat','Haryana','Himachal Pradesh','Jammu and Kashmir','Jharkhand','Karnataka','Kerala','Ladakh','Lakshadweep','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Puducherry','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal'];
