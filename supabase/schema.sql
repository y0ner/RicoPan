-- RicoPan · Schema completo para sincronización con Supabase
--
-- INSTRUCCIONES:
--   1. Ir a https://supabase.com/dashboard → tu proyecto → SQL Editor
--   2. Pegar todo este archivo y ejecutar (idempotente)
--   3. Listo — los handlers del frontend subirán datos cuando haya red
--
-- Esta migration crea TODAS las tablas que el frontend usa:
--   • "Entregar y Recibir" → 4 tablas nuevas
--   • "Ventas desde la Casa" → 1 tabla nueva (ventas_casa)
-- Son idempotentes (CREATE TABLE IF NOT EXISTS + DROP POLICY IF EXISTS)
-- así que se pueden correr varias veces sin romper nada.

-- ====================================================================
-- 1. Entregas matutinas (lo que se le entrega al vendedor en la mañana)
-- ====================================================================
CREATE TABLE IF NOT EXISTS vendedor_deliveries (
  id text PRIMARY KEY,
  vendedor_id uuid NOT NULL REFERENCES vendedores(id) ON DELETE CASCADE,
  fecha date NOT NULL,
  deliver_quantities jsonb NOT NULL DEFAULT '{}'::jsonb,
  timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendedor_deliveries_vendedor
  ON vendedor_deliveries(vendedor_id, fecha);

-- ====================================================================
-- 2. Planillas / liquidaciones del día (lo que el vendedor devuelve)
-- ====================================================================
CREATE TABLE IF NOT EXISTS vendedor_transactions (
  id text PRIMARY KEY,
  vendedor_id uuid NOT NULL REFERENCES vendedores(id) ON DELETE CASCADE,
  fecha date NOT NULL,
  entregas jsonb NOT NULL DEFAULT '{}'::jsonb,
  devoluciones jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_neto numeric NOT NULL DEFAULT 0,
  abono numeric NOT NULL DEFAULT 0,
  timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendedor_transactions_vendedor
  ON vendedor_transactions(vendedor_id, fecha);

-- ====================================================================
-- 3. Abonos a deuda del vendedor (abonos directos y préstamos)
-- ====================================================================
CREATE TABLE IF NOT EXISTS vendedor_abonos_deuda (
  id text PRIMARY KEY,
  vendedor_id uuid NOT NULL REFERENCES vendedores(id) ON DELETE CASCADE,
  monto numeric NOT NULL,
  tipo text NOT NULL CHECK (tipo IN ('abono', 'prestamo')),
  fecha date NOT NULL,
  nota text,
  timestamp timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_vendedor_abonos_deuda_vendedor
  ON vendedor_abonos_deuda(vendedor_id, fecha);

-- ====================================================================
-- 4. Saldo de deuda acumulada por vendedor
-- ====================================================================
CREATE TABLE IF NOT EXISTS vendedor_deudas (
  vendedor_id uuid PRIMARY KEY REFERENCES vendedores(id) ON DELETE CASCADE,
  saldo numeric NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- ====================================================================
-- Row Level Security — usuarios autenticados pueden leer/escribir todo
-- (mismo patrón que el resto de tablas existentes en el proyecto)
-- ====================================================================
ALTER TABLE vendedor_deliveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendedor_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendedor_abonos_deuda ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendedor_deudas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can manage vendor deliveries" ON vendedor_deliveries;
CREATE POLICY "Authenticated users can manage vendor deliveries" ON vendedor_deliveries
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can manage vendor transactions" ON vendedor_transactions;
CREATE POLICY "Authenticated users can manage vendor transactions" ON vendedor_transactions
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can manage vendor abonos" ON vendedor_abonos_deuda;
CREATE POLICY "Authenticated users can manage vendor abonos" ON vendedor_abonos_deuda
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated users can manage vendor deudas" ON vendedor_deudas;
CREATE POLICY "Authenticated users can manage vendor deudas" ON vendedor_deudas
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ====================================================================
-- 5. Ventas desde la Casa (facturas de venta de panes del conteo diario)
-- ====================================================================
-- Antes estas ventas solo se guardaban en localStorage de cada dispositivo,
-- así que el reporte del negocio estaba incompleto. Ahora se sincronizan.
CREATE TABLE IF NOT EXISTS ventas_casa (
  id text PRIMARY KEY,
  fecha date NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now(),
  tipo text NOT NULL CHECK (tipo IN ('vendedor', 'tienda')),
  unidades int NOT NULL DEFAULT 0,
  total numeric NOT NULL DEFAULT 0,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ventas_casa_fecha ON ventas_casa(fecha);
CREATE INDEX IF NOT EXISTS idx_ventas_casa_timestamp ON ventas_casa(timestamp DESC);

ALTER TABLE ventas_casa ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can manage ventas_casa" ON ventas_casa;
CREATE POLICY "Authenticated users can manage ventas_casa" ON ventas_casa
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- ====================================================================
-- 6. Borrador cross-device (sync del form de Entregar/Recibir)
-- ====================================================================
-- Cuando el usuario está tipeando cantidades y le entra una llamada, el
-- form no se guarda como planilla terminada — se guarda como "borrador".
-- El borrador se persiste en localStorage Y en este campo jsonb del
-- vendedor, así si abre la app en otro device ve lo mismo que dejó.
--
-- Estructura del jsonb:
--   {
--     deliverDate: 'YYYY-MM-DD',
--     subTab: 'entregar' | 'recibir' | 'abonos',
--     deliverQuantities: { '1600': '5', ... },
--     returnQuantities: { '1600': '0', ... },
--     currentAbonoDia: '1000',
--     savedAt: '2026-07-22T14:30:00.000Z'
--   }
--
-- Resolución de conflictos: si dos devices editan a la vez, gana el
-- savedAt más reciente (LWW — Last Write Wins).
ALTER TABLE vendedores ADD COLUMN IF NOT EXISTS draft jsonb;
ALTER TABLE vendedores ADD COLUMN IF NOT EXISTS draft_saved_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_vendedores_draft_saved_at
  ON vendedores(draft_saved_at)
  WHERE draft IS NOT NULL;