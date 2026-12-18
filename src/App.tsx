/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';

export const NOMBRES_COMPETICIONES_CANONICOS = {
  LIGA_PROFESIONAL: 'Primera División',
  PRIMERA_NACIONAL: 'Primera Nacional',
  COPA_ARGENTINA: 'Copa Argentina',
  COPA_LIBERTADORES: 'Copa Libertadores',
  COPA_SUDAMERICANA: 'Copa Sudamericana',
  MUNDIAL_DE_CLUBES: 'Mundial de Clubes',
} as const;

export interface PretemporadaEstadoSala {
  temporada: number;
  completada: boolean;
  elecciones: Record<string, string>;
  simulada_club_ids: string[];
}

export interface Representante {
  id: string;
  nombre: string;
  agencia: string;
  nacionalidad: string;
  especialidad: string;
}

export type ObligacionCompraTipo = 'NINGUNA' | 'PARTIDOS' | 'GOLES' | 'ASCENSO';

export interface PrestamoAcuerdo {
  id: string;
  jugador_id: string;
  jugador_nombre: string;
  club_cedente_id: string | null;
  club_receptor_id: string;
  pct_sueldo_receptor: number;
  cargo_prestamo: number;
  opcion_compra_monto: number;
  minutos_min_partido: number;
  obligacion_compra_tipo: ObligacionCompraTipo;
  obligacion_compra_meta: number;
  partidos_jugados_prestamo: number;
  minutos_prestamo: number;
  goles_prestamo: number;
  incumplimientos_minutos: number;
}

export interface CopropiedadAcuerdo {
  jugador_id: string;
  jugador_nombre: string;
  club_federativo_id: string;
  socio_id: string;
  pct_federativo: number;
  pct_socio: number;
}

export interface MvpPartido {
  id: string | null;
  club_id: string | null;
  nombre: string;
  pos: string;
  nota: number;
  goles: number;
  asistencias: number;
}

export interface EstadisticaTorneoJugador {
  nombre: string;
  clubId: string | null;
  clubNombre: string;
  goles: number;
  asistencias: number;
  mvps: number;
}

export interface JornadaAvanceEstado {
  listosCount: number;
  totalHumanos: number;
  todosListos: boolean;
  horaVencida: boolean;
  vivoActivo: boolean;
}

export interface UsuarioAprobado {
  user_id: string;
  email: string;
  aprobado: boolean;
  es_admin: boolean;
  creado_en?: string;
}

export interface AuthGateProps {
  supabaseClient?: {
    auth: {
      signInWithPassword: (creds: { email: string; password: string }) => Promise<unknown>;
      signUp: (creds: { email: string; password: string }) => Promise<unknown>;
      signOut: () => Promise<unknown>;
    };
  } | null;
  perfil?: UsuarioAprobado | null;
}

export default function App({ perfil }: AuthGateProps) {
  const [modo, setModo] = useState<'login' | 'signup'>('login');

  if (perfil && !perfil.aprobado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b111a] text-slate-100 p-4">
        <div className="max-w-md w-full rounded-3xl bg-[#141d2b] border border-amber-500/30 p-6 text-center space-y-4">
          <h2 className="text-xl font-bold text-white">
            Tu cuenta está en espera de aprobación por el administrador
          </h2>
          <p className="text-xs text-slate-400">{perfil.email}</p>
        </div>
      </div>
    );
  }

  return (
    <div data-auth-mode={modo} className="hidden">
      <button type="button" onClick={() => setModo(modo === 'login' ? 'signup' : 'login')}>
        FutCel Auth
      </button>
    </div>
  );
}
