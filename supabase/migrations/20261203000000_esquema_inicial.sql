-- RicoPan · Esquema inicial con acceso cerrado por lista de miembros
--
-- Para autorizar a un usuario después de crearlo en Supabase Auth:
--   insert into public.miembros (user_id)
--   select id from auth.users where email = '...';

-- ====================================================================
-- 1. Lista de miembros y función privada de autorización
-- ====================================================================
create schema if not exists private;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table if not exists public.miembros (
  user_id uuid primary key references auth.users(id) on delete cascade,
  creado_en timestamptz not null default now()
);

create or replace function private.es_miembro()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.miembros
    where user_id = (select auth.uid())
  );
$$;

revoke execute on function private.es_miembro() from public, anon;
grant execute on function private.es_miembro() to authenticated;

-- ====================================================================
-- 2. Catálogo y configuración base
-- ====================================================================
create table if not exists public.vendedores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  created_at timestamptz not null default now(),
  draft jsonb,
  draft_saved_at timestamptz
);

create index if not exists idx_vendedores_draft_saved_at
  on public.vendedores(draft_saved_at)
  where draft is not null;

create table if not exists public.panes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  precio_unitario numeric(10,2) not null,
  imagen_base64 text,
  created_at timestamptz not null default now()
);

create table if not exists public.inventario_insumos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  stock numeric(10,2) not null default 0,
  unidad text not null,
  stock_minimo numeric(10,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.gastos (
  id uuid primary key default gen_random_uuid(),
  proveedor text not null,
  descripcion text,
  monto numeric(10,2) not null,
  fecha date not null default current_date,
  estado text not null default 'Pendiente' check (estado in ('Pendiente', 'Pagado')),
  created_at timestamptz not null default now()
);

create index if not exists idx_gastos_fecha
  on public.gastos(fecha desc);

-- ====================================================================
-- 3. Producción y ventas diarias
-- ====================================================================
create table if not exists public.produccion_diaria (
  id uuid primary key default gen_random_uuid(),
  pan_id uuid references public.panes(id) on delete cascade,
  cantidad int not null,
  fecha date not null default current_date
);

create index if not exists idx_produccion_diaria_pan
  on public.produccion_diaria(pan_id);

create index if not exists idx_produccion_diaria_fecha
  on public.produccion_diaria(fecha desc);

create table if not exists public.ventas_diarias (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references public.vendedores(id) on delete cascade,
  pan_id uuid not null references public.panes(id) on delete cascade,
  cantidad_despachada int not null default 0,
  cantidad_devuelta int not null default 0,
  fecha date not null default current_date,
  created_at timestamptz not null default now()
);

create index if not exists idx_ventas_diarias_vendedor
  on public.ventas_diarias(vendedor_id);

create index if not exists idx_ventas_diarias_pan
  on public.ventas_diarias(pan_id);

create index if not exists idx_ventas_diarias_created_at
  on public.ventas_diarias(created_at desc);

-- ====================================================================
-- 4. Entregas, planillas, abonos y deudas de vendedores
-- ====================================================================
create table if not exists public.vendedor_deliveries (
  id text primary key,
  vendedor_id uuid not null references public.vendedores(id) on delete cascade,
  fecha date not null,
  deliver_quantities jsonb not null default '{}'::jsonb,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_vendedor_deliveries_vendedor
  on public.vendedor_deliveries(vendedor_id, fecha);

create table if not exists public.vendedor_transactions (
  id text primary key,
  vendedor_id uuid not null references public.vendedores(id) on delete cascade,
  fecha date not null,
  entregas jsonb not null default '{}'::jsonb,
  devoluciones jsonb not null default '{}'::jsonb,
  total_neto numeric not null default 0,
  abono numeric not null default 0,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_vendedor_transactions_vendedor
  on public.vendedor_transactions(vendedor_id, fecha);

create table if not exists public.vendedor_abonos_deuda (
  id text primary key,
  vendedor_id uuid not null references public.vendedores(id) on delete cascade,
  monto numeric not null,
  tipo text not null check (tipo in ('abono', 'prestamo')),
  fecha date not null,
  nota text,
  timestamp timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_vendedor_abonos_deuda_vendedor
  on public.vendedor_abonos_deuda(vendedor_id, fecha);

create table if not exists public.vendedor_deudas (
  vendedor_id uuid primary key references public.vendedores(id) on delete cascade,
  saldo numeric not null default 0,
  updated_at timestamptz not null default now()
);

-- ====================================================================
-- 5. Ventas desde la Casa
-- ====================================================================
create table if not exists public.ventas_casa (
  id text primary key,
  fecha date not null,
  timestamp timestamptz not null default now(),
  tipo text not null check (tipo in ('vendedor', 'tienda')),
  unidades int not null default 0,
  total numeric not null default 0,
  items jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_ventas_casa_fecha
  on public.ventas_casa(fecha);

create index if not exists idx_ventas_casa_timestamp
  on public.ventas_casa(timestamp desc);

-- ====================================================================
-- 6. Row Level Security — solo usuarios autenticados en public.miembros
-- ====================================================================
alter table public.miembros enable row level security;
alter table public.vendedores enable row level security;
alter table public.panes enable row level security;
alter table public.inventario_insumos enable row level security;
alter table public.gastos enable row level security;
alter table public.produccion_diaria enable row level security;
alter table public.ventas_diarias enable row level security;
alter table public.vendedor_deliveries enable row level security;
alter table public.vendedor_transactions enable row level security;
alter table public.vendedor_abonos_deuda enable row level security;
alter table public.vendedor_deudas enable row level security;
alter table public.ventas_casa enable row level security;

drop policy if exists "Miembros ven su propio registro" on public.miembros;
create policy "Miembros ven su propio registro" on public.miembros
  for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Solo miembros autorizados" on public.vendedores;
create policy "Solo miembros autorizados" on public.vendedores
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.panes;
create policy "Solo miembros autorizados" on public.panes
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.inventario_insumos;
create policy "Solo miembros autorizados" on public.inventario_insumos
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.gastos;
create policy "Solo miembros autorizados" on public.gastos
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.produccion_diaria;
create policy "Solo miembros autorizados" on public.produccion_diaria
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.ventas_diarias;
create policy "Solo miembros autorizados" on public.ventas_diarias
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.vendedor_deliveries;
create policy "Solo miembros autorizados" on public.vendedor_deliveries
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.vendedor_transactions;
create policy "Solo miembros autorizados" on public.vendedor_transactions
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.vendedor_abonos_deuda;
create policy "Solo miembros autorizados" on public.vendedor_abonos_deuda
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.vendedor_deudas;
create policy "Solo miembros autorizados" on public.vendedor_deudas
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));

drop policy if exists "Solo miembros autorizados" on public.ventas_casa;
create policy "Solo miembros autorizados" on public.ventas_casa
  for all to authenticated
  using ((select private.es_miembro()))
  with check ((select private.es_miembro()));
