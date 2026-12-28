create table if not exists users(id serial primary key, name text not null, email text not null unique, phone text not null default '', password_hash text not null,
  role text not null default 'customer' check(role in('customer','admin')), blocked boolean not null default false,
  address text not null default '', city text not null default '', state text not null default '', pincode text not null default '', created_at timestamptz not null default now());
create table if not exists sessions(token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null);
create table if not exists attempts(key text not null, at timestamptz not null default now());
create index if not exists attempts_key on attempts(key, at);
create table if not exists categories(id serial primary key, slug text not null unique, name text not null, sort int not null default 0);
create table if not exists products(id serial primary key, slug text not null unique, name text not null, description text not null default '',
  price int check(price>0), sale_price int check(sale_price>0), stock int check(stock>=0), sizes text[] not null default '{Unstitched}', color text not null default '',
  group_key text, specs jsonb not null default '{}', active boolean not null default true, is_new boolean not null default false,
  is_bestseller boolean not null default false, is_featured boolean not null default false, created_at timestamptz not null default now());
create table if not exists product_categories(product_id int references products on delete cascade, category_id int references categories on delete cascade, primary key(product_id,category_id));
create table if not exists product_images(id serial primary key, product_id int not null references products on delete cascade, url text not null, alt text not null default '', sort int not null default 0);
create table if not exists uploads(id serial primary key, data bytea not null);
create table if not exists offers(id serial primary key, name text not null, percent int not null check(percent between 1 and 90), category_id int references categories on delete cascade,
  product_id int references products on delete cascade, starts_on date, ends_on date, active boolean not null default true);
create table if not exists orders(id serial primary key, token text not null unique, user_id int references users on delete set null, name text not null, phone text not null, email text not null,
  address text not null, city text not null, state text not null, pincode text not null, subtotal int not null, discount int not null, shipping int, total int not null,
  payment_method text not null check(payment_method in('cod','online')), payment_status text not null default 'pending', status text not null,
  rzp_order_id text unique, rzp_payment_id text, restocked boolean not null default false, note text not null default '', created_at timestamptz not null default now());
create table if not exists order_items(id serial primary key, order_id int not null references orders on delete cascade, product_id int references products on delete set null,
  name text not null, size text not null, qty int not null check(qty>0), mrp int not null, unit int not null);
create table if not exists order_events(id serial primary key, order_id int not null references orders on delete cascade, status text not null, at timestamptz not null default now());
create table if not exists messages(id serial primary key, name text not null, email text not null, phone text not null default '', body text not null, handled boolean not null default false, created_at timestamptz not null default now());
create table if not exists subscribers(email text primary key, created_at timestamptz not null default now());
create table if not exists testimonials(id serial primary key, name text not null, quote text not null, published boolean not null default false, created_at timestamptz not null default now());
create table if not exists settings(key text primary key, value text not null);
-- Supabase exposes the public schema over its REST API; row level security with no policies closes that door.
do $$ declare t text; begin
  foreach t in array array['users','sessions','attempts','categories','products','product_categories','product_images','uploads','offers','orders','order_items','order_events','messages','subscribers','testimonials','settings']
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;
