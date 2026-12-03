import { createClient } from '@supabase/supabase-js'
import { crearClienteLocal } from './lib/localSupabase'
import { crearSemilla } from './demo/semilla'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

if (Boolean(supabaseUrl) !== Boolean(supabaseAnonKey)) {
  throw new Error('Falta VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY en .env')
}

export const modoLocal = !supabaseUrl
export const supabase = modoLocal
  ? crearClienteLocal({ almacen: window.localStorage, semilla: crearSemilla })
  : createClient(supabaseUrl, supabaseAnonKey)
