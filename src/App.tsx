/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, type ErrorInfo, type ReactNode, useState } from 'react';

export const NOMBRES_COMPETICIONES_CANONICOS = {
  TORNEO_APERTURA: 'Torneo Apertura',
  TORNEO_CLAUSURA: 'Torneo Clausura',
  LIGA_PROFESIONAL: 'Primera División',
  PRIMERA_NACIONAL: 'Primera Nacional',
  COPA_ARGENTINA: 'Copa Argentina',
  TROFEO_DE_CAMPEONES: 'Trofeo de Campeones',
  SUPERCOPA_ARGENTINA: 'Supercopa Argentina',
  SUPERCOPA_INTERNACIONAL: 'Supercopa Internacional',
  RECOPA_DE_CAMPEONES: 'Recopa de Campeones',
  COPA_LIBERTADORES: 'Copa Libertadores',
  COPA_SUDAMERICANA: 'Copa Sudamericana',
  RECOPA_SUDAMERICANA: 'Recopa Sudamericana',
  MUNDIAL_DE_CLUBES: 'Mundial de Clubes',
} as const;

export interface EstadioGestionConfig {
  tribunas: number;
  cesped: number;
  comercio: number;
  precio_entrada?: number;
  abonos_vendidos?: number;
  abonos_temp?: number;
  socios?: number;
  cesped_estado_pct?: number;
}

export interface RivalidadDinamica {
  a_id: string;
  b_id: string;
  a_nombre: string;
  b_nombre: string;
  nivel: number;
  motivos: string[];
  temporada_ultimo?: number;
}

export interface PromedioClubRegistro {
  club_id: string;
  pts: number;
  pj: number;
  promedio: number;
}

export const SPONSORS_PERSONALIZADOS = [
  { key: 'liga_de_reyes', nombre: 'Liga de Reyes', rubro: 'Torneos amateur', perfil: 'Inicial', rep_minima: 0 },
  { key: 'cercos_banroso', nombre: 'Cercos Banroso', rubro: 'Boyeros eléctricos', perfil: 'Seguro', rep_minima: 52 },
  { key: 'repairalot', nombre: 'Repairalot', rubro: 'Reparación de plomería y electricidad', perfil: 'Equilibrado', rep_minima: 62 },
  { key: 'lurati_consultora', nombre: 'Lurati Consultora', rubro: 'Inmobiliaria', perfil: 'Competitivo', rep_minima: 70 },
  { key: 'inkorpo_servicios', nombre: 'Inkorpo Servicios', rubro: 'Servicios corporativos', perfil: 'Élite', rep_minima: 78 },
] as const;

export interface SponsorOferta {
  id: string;
  nombre: string;
  rubro: string;
  perfil: string;
  rep_minima: number;
  nivel_label?: string;
  pago_por_partido: number;
  objetivo_tipo: string;
  objetivo_texto: string;
  objetivo_bono: number;
  temporada: number;
}

export interface PatrocinioClub {
  activo: SponsorOferta | null;
  ofertas: SponsorOferta[];
}

export interface PretemporadaEstadoSala {
  temporada: number;
  fase_pretemporada?: 'ELECCION' | 'EN_CURSO' | 'FINALIZADA';
  jornada_pre?: number;
  max_jornadas?: 5;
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

export interface ResumenInicioEvento {
  titulo?: string | null;
  texto?: string | null;
}

export interface ResumenInicioPartido {
  id?: string | null;
  competicion_nombre?: string | null;
  fase?: string | null;
  jornada?: number | null;
  local_nombre?: string | null;
  visitante_nombre?: string | null;
  rivalidad_etiqueta?: string | null;
}

export interface ResumenInicioFilaTabla {
  club_id?: string | null;
  nombre?: string | null;
  pj?: number | null;
  pts?: number | null;
}

export interface ResumenInicioEstadioVivo {
  nombre?: string | null;
  capacidad?: number | null;
  concurrencia?: number | null;
  ocupacion_pct?: number | null;
  recaudacion?: number | null;
  cesped_estado_pct?: number | null;
}

export interface ResumenInicioPretemporada {
  en_pretemporada?: boolean;
  fase_pretemporada?: 'ELECCION' | 'EN_CURSO' | 'FINALIZADA' | null;
  jornada_pre?: number | null;
  max_jornadas?: 5;
  puede_inscribirse?: boolean;
  titulo_copa?: string | null;
  cupos_disponibles?: number | null;
  inscriptos_humanos?: string[] | null;
  pendientes_eleccion?: string[] | null;
}

export interface ResumenInicioDatos {
  club_nombre?: string | null;
  proximo_partido?: ResumenInicioPartido | null;
  rivales?: string[] | null;
  tabla_resumida?: ResumenInicioFilaTabla[] | null;
  estadio_vivo?: ResumenInicioEstadioVivo | null;
  horario_pactado?: string | null;
  asistencia_sala?: { listos?: number | null; total?: number | null } | null;
  pretemporada?: ResumenInicioPretemporada | null;
  patrocinio?: PatrocinioClub | null;
  noticias?: ResumenInicioEvento[] | null;
  eventos?: ResumenInicioEvento[] | null;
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
  inicioDatos?: ResumenInicioDatos | null;
  onRecargarDatos?: () => void;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  onReload?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado al renderizar la pantalla.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary capturó un error de renderizado:', error, info);
  }

  handleRecargar = () => {
    this.setState({ hasError: false, errorMessage: '' });
    if (this.props.onReload) {
      this.props.onReload();
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-5 sm:p-6 rounded-2xl bg-rose-950/40 border border-rose-500/40 text-slate-100 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-rose-300">
            Error de renderizado en pantalla
          </p>
          <h2 className="text-lg font-bold text-white">
            No se pudo cargar esta vista con los datos actuales
          </h2>
          <p className="text-xs font-mono text-rose-200 bg-black/30 rounded-xl p-3 border border-rose-500/20 break-words">
            {this.state.errorMessage || 'Error desconocido'}
          </p>
          <button
            type="button"
            onClick={this.handleRecargar}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
          >
            Recargar datos
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export function PanelInicioSeguro({
  datos,
  usuarioEsAdminAprobado = false,
}: {
  datos?: ResumenInicioDatos | null;
  usuarioEsAdminAprobado?: boolean;
}) {
  const safe = datos || {};
  const proximo = safe?.proximo_partido || {};
  const rivales = Array.isArray(safe?.rivales) ? safe.rivales : [];
  const tabla = Array.isArray(safe?.tabla_resumida) ? safe.tabla_resumida : [];
  const estadio = safe?.estadio_vivo || {};
  const horarioPactado = safe?.horario_pactado || 'Sin horario fijo pactado';
  const asistencia = safe?.asistencia_sala || {};
  const pretemporada = safe?.pretemporada || null;
  const inscriptosPre = Array.isArray(pretemporada?.inscriptos_humanos) ? pretemporada.inscriptos_humanos : [];
  const pendientesPre = Array.isArray(pretemporada?.pendientes_eleccion) ? pretemporada.pendientes_eleccion : [];
  const sponsorActivo = safe?.patrocinio?.activo || null;
  const sponsorOfertas = Array.isArray(safe?.patrocinio?.ofertas) ? safe.patrocinio.ofertas : [];
  const noticias = Array.isArray(safe?.noticias) ? safe.noticias : [];
  const eventos = Array.isArray(safe?.eventos) ? safe.eventos : [];
  const boletin = [...noticias, ...eventos].filter(Boolean);

  return (
    <div className="space-y-4" data-admin-aprobado={usuarioEsAdminAprobado ? 'true' : 'false'}>
      {pretemporada?.en_pretemporada ? (
        <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 space-y-1.5">
          <p className="text-xs text-emerald-300 font-semibold">
            Pretemporada J{Math.min(5, Math.max(1, pretemporada?.jornada_pre ?? 1))}/5 ·{' '}
            {pretemporada?.puede_inscribirse ? 'Inscripción abierta (reemplaza CPU)' : 'En curso'}
          </p>
          <p className="text-sm font-bold text-white">{pretemporada?.titulo_copa || 'Elige tu Torneo de Pretemporada'}</p>
          {typeof pretemporada?.cupos_disponibles === 'number' ? (
            <p className="text-xs text-slate-300">Cupos disponibles en grupo: {pretemporada.cupos_disponibles}/4</p>
          ) : null}
          {inscriptosPre.length > 0 ? (
            <p className="text-xs text-sky-300">
              Clubes humanos en copa: {inscriptosPre.map((n) => n || 'Club').join(', ')}
            </p>
          ) : null}
          {pendientesPre.length > 0 ? (
            <p className="text-xs text-amber-300">
              Pendientes (auto-asignación básica en J1): {pendientesPre.map((n) => n || 'Club').join(', ')}
            </p>
          ) : null}
        </div>
      ) : null}

      <div className="p-4 rounded-2xl bg-[#141d2b] border border-white/10 space-y-2">
        <p className="text-xs text-emerald-400 font-semibold">{safe?.club_nombre || 'Por definir'}</p>
        <p className="text-xs text-slate-300">
          {sponsorActivo
            ? `Sponsor activo: ${sponsorActivo.nombre} (${sponsorActivo.rubro})`
            : `Sin sponsor firmado · ${sponsorOfertas.length || SPONSORS_PERSONALIZADOS.length} firmas disponibles`}
        </p>
        <p className="text-sm font-bold text-white">
          {proximo?.local_nombre || 'Por definir'} vs {proximo?.visitante_nombre || 'Por definir'}
        </p>
        <p className="text-xs text-slate-400">
          {proximo?.competicion_nombre || 'Por definir'} · {proximo?.fase || 'Por definir'} · Horario Pactado: {horarioPactado}
        </p>
        <p className="text-xs text-slate-300">
          Asistencia de Sala: {asistencia?.listos ?? 0}/{asistencia?.total ?? 0} listos
        </p>
        {proximo?.rivalidad_etiqueta ? (
          <p className="text-xs text-rose-300 font-semibold">{proximo.rivalidad_etiqueta}</p>
        ) : null}
        {rivales.length > 0 ? (
          <p className="text-xs text-slate-300">Rivales: {rivales.map((r) => r || 'Por definir').join(', ')}</p>
        ) : null}
      </div>

      {estadio?.nombre ? (
        <div className="p-4 rounded-2xl bg-[#141d2b] border border-white/10 text-xs text-slate-300">
          {estadio.nombre || 'Por definir'} · Cap. {estadio?.capacidad ?? 0} · Ocupación {estadio?.ocupacion_pct ?? 0}% · Césped {estadio?.cesped_estado_pct ?? 100}%
        </div>
      ) : null}

      {tabla.length > 0 ? (
        <div className="p-4 rounded-2xl bg-[#141d2b] border border-white/10 space-y-1 text-xs">
          {tabla.map((row, idx) => (
            <div key={row?.club_id || `fila-${idx}`} className="flex justify-between text-slate-200">
              <span>{row?.nombre || 'Por definir'}</span>
              <span>{row?.pts ?? 0} pts ({row?.pj ?? 0} PJ)</span>
            </div>
          ))}
        </div>
      ) : null}

      {boletin.length > 0 ? (
        <div className="p-4 rounded-2xl bg-[#141d2b] border border-white/10 space-y-1 text-xs text-slate-300">
          {boletin.map((item, idx) => (
            <p key={`ev-${idx}`}>
              <strong>{item?.titulo || 'Evento'}:</strong> {item?.texto || 'Por definir'}
            </p>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export default function App({ perfil, inicioDatos, onRecargarDatos }: AuthGateProps) {
  const [modo, setModo] = useState<'login' | 'signup'>('login');
  const [tab, setTab] = useState<'resumen' | 'plantilla' | 'mercado' | 'club' | 'competiciones'>('resumen');
  const usuarioEsAdminAprobado = Boolean(perfil?.es_admin ?? false);

  if (perfil && !perfil.aprobado) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b111a] text-slate-100 p-4">
        <div className="max-w-md w-full rounded-3xl bg-[#141d2b] border border-amber-500/30 p-6 text-center space-y-4">
          <h2 className="text-xl font-bold text-white">
            Tu cuenta está en espera de aprobación por el administrador
          </h2>
          <p className="text-xs text-slate-400">{perfil?.email || 'Por definir'}</p>
        </div>
      </div>
    );
  }

  return (
    <div data-auth-mode={modo} data-admin={usuarioEsAdminAprobado ? 'true' : 'false'} className="hidden">
      <header className="h-14 flex items-center justify-between px-4">
        <div className="font-bold text-white truncate">{inicioDatos?.club_nombre || 'FutCel'}</div>
        <nav className="hidden md:flex items-center gap-1">
          {(['resumen', 'plantilla', 'mercado', 'club', 'competiciones'] as const).map((t) => (
            <button key={t} type="button" onClick={() => setTab(t)}>
              {t}
            </button>
          ))}
        </nav>
      </header>
      <main>
        <ErrorBoundary onReload={onRecargarDatos}>
          {tab === 'resumen' ? (
            <PanelInicioSeguro datos={inicioDatos} usuarioEsAdminAprobado={usuarioEsAdminAprobado} />
          ) : null}
        </ErrorBoundary>
      </main>
      <button type="button" onClick={() => setModo(modo === 'login' ? 'signup' : 'login')}>
        FutCel Auth
      </button>
    </div>
  );
}
