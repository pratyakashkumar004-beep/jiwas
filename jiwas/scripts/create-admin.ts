import { pool } from '../lib/db';
import { hashPassword } from '../lib/password';
const [email, password] = process.argv.slice(2);
if (!email || !password || password.length < 10) { console.error('Usage: npm run create-admin -- you@example.com "password of 10+ characters"'); process.exit(1); }
await pool().query(`insert into users(name,email,password_hash,role) values('Admin',$1,$2,'admin') on conflict(email) do update set password_hash=$2, role='admin', blocked=false`, [email.toLowerCase(), hashPassword(password)]);
console.log('Admin ready:', email);
await pool().end();
