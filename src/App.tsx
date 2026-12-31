/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, type ErrorInfo, type ReactNode, startTransition, useEffect, useMemo, useRef, useState } from 'react';

// ============================================================================
// CACHÉ EN MEMORIA A NIVEL DE MÓDULO PARA ARCHIVOS ESTÁTICOS
// ============================================================================
export interface CatalogoMundialData {
  paises?: string[];
  directores_tecnicos_por_pais?: Record<string, unknown>;
  clubes?: Array<Record<string, unknown>>;
}

export interface BaseDatosExternaData {
  competiciones?: Array<Record<string, unknown>>;
  clubes?: Array<Record<string, unknown>>;
  [key: string]: unknown;
}

let catalogoMundialModuloCache: CatalogoMundialData | null = null;
let catalogoMundialModuloPromise: Promise<CatalogoMundialData> | null = null;
let baseDatosModuloCache: BaseDatosExternaData | null = null;
let baseDatosModuloPromise: Promise<BaseDatosExternaData | null> | null = null;

export async function cargarCatalogoMundialCache(): Promise<CatalogoMundialData> {
  if (catalogoMundialModuloCache) return catalogoMundialModuloCache;
  if (catalogoMundialModuloPromise) return catalogoMundialModuloPromise;
  catalogoMundialModuloPromise = fetch('./catalogo_mundial.json')
    .then(async (res) => {
      if (!res.ok) throw new Error('No se pudo cargar catalogo_mundial.json');
      const data = (await res.json()) as CatalogoMundialData;
      catalogoMundialModuloCache = data;
      return data;
    })
    .catch((err) => {
      catalogoMundialModuloPromise = null;
      console.warn('Catálogo mundial no disponible:', err);
      return { paises: [], clubes: [] };
    });
  return catalogoMundialModuloPromise;
}

export async function cargarBaseDatosExternaCache(): Promise<BaseDatosExternaData | null> {
  if (baseDatosModuloCache) return baseDatosModuloCache;
  if (baseDatosModuloPromise) return baseDatosModuloPromise;
  baseDatosModuloPromise = fetch('./base_datos.json')
    .then(async (res) => {
      if (!res.ok) throw new Error('No se pudo cargar base_datos.json');
      const data = (await res.json()) as BaseDatosExternaData;
      baseDatosModuloCache = data;
      return data;
    })
    .catch((err) => {
      baseDatosModuloPromise = null;
      console.warn('Base de datos externa no disponible:', err);
      return null;
    });
  return baseDatosModuloPromise;
}

export const MERCADO_PAGE_SIZE = 25;

export const NOMBRES_COMPETICIONES_CANONICOS = {
  TORNEO_APERTURA: 'Torneo Apertura',
  TORNEO_CLAUSURA: 'Torneo Clausura',
  LIGA_PROFESIONAL: 'Primera División',
  PRIMERA_NACIONAL: 'Primera Nacional',
  PRIMERA_B_FEDERAL: 'Primera B / Federal',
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

export const COPAS_SPONSORS_OFICIALES = [
  'Copa Inkorpo Servicios',
  'Copa Repairalot',
  'Copa Lurati Consultora',
  'Copa Cercos Banroso',
  'Copa Liga de Reyes',
] as const;

export interface PretemporadaEstadoSala {
  temporada: number;
  fase_pretemporada?: 'ELECCION' | 'EN_CURSO' | 'FINALIZADA';
  jornada_pre?: number;
  max_jornadas?: number;
  formato?: string | null;
  es_mini_pretemporada?: boolean;
  sponsor_nombre?: string | null;
  sponsors?: string[] | null;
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
  id?: string | null;
  nombre: string;
  clubId: string | null;
  clubNombre: string;
  pos?: string | null;
  pj?: number;
  goles: number;
  asistencias: number;
  amarillas?: number;
  rojas?: number;
  sumaVal?: number;
  pjVal?: number;
  promedioValoracion?: number;
  puntajeMvp?: number;
  tarjetasPuntos?: number;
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
  libre_en_jornada?: boolean;
  descenso_zona_roja?: boolean;
}

export interface ResumenInicioEstadioVivo {
  nombre?: string | null;
  capacidad?: number | null;
  concurrencia?: number | null;
  ocupacion_pct?: number | null;
  recaudacion?: number | null;
  cesped_estado_pct?: number | null;
  es_estadio_neutral?: boolean;
  reparto_neutral_50_50?: boolean;
}

export const COPA_ARGENTINA_PREMIOS_2026 = {
  BASE_PRIMERA: 12_100_000,
  BASE_ASCENSO: 9_400_000,
  TREINTAIDOSAVOS: 18_200_000,
  DIECISEISAVOS: 39_900_000,
  OCTAVOS: 53_300_000,
  CUARTOS: 66_600_000,
  SEMIFINAL: 106_500_000,
  CAMPEON: 200_000_000,
} as const;

export const PRIMERA_NACIONAL_FORMATO_2026 = {
  zonas: 2,
  clubes_por_zona: 18,
  primer_ascenso: 'Final única 1.º Zona A vs 1.º Zona B (penales si empatan)',
  segundo_ascenso: 'Reducido 2.º a 9.º de cada zona (+ perdedor de la Final en ronda siguiente)',
  descensos_por_zona: 2,
  descensos_totales: 4,
} as const;

export interface ResumenInicioPretemporada {
  en_pretemporada?: boolean;
  fase_pretemporada?: 'ELECCION' | 'EN_CURSO' | 'FINALIZADA' | null;
  jornada_pre?: number | null;
  max_jornadas?: number;
  formato?: string | null;
  es_mini_pretemporada?: boolean;
  puede_inscribirse?: boolean;
  titulo_copa?: string | null;
  sponsor_nombre?: string | null;
  sponsors?: string[] | null;
  cupos_disponibles?: number | null;
  inscriptos_humanos?: string[] | null;
  pendientes_eleccion?: string[] | null;
}

export type PersonalidadClave =
  | 'LIDER_NATO'
  | 'PROFESIONAL'
  | 'COMPETITIVO'
  | 'TEMPERAMENTAL'
  | 'AMBICIOSO'
  | 'INDIVIDUALISTA';

export const MOVIMIENTOS_PREFERIDOS = [
  { clave: 'LLEGA_AREA_ATRAS', nombre: 'Llega al área desde atrás' },
  { clave: 'PASES_FILTRADOS', nombre: 'Intenta pases filtrados' },
  { clave: 'RECORTA_ADENTRO', nombre: 'Recorta hacia adentro' },
  { clave: 'DISPARA_LEJOS', nombre: 'Dispara desde lejos' },
  { clave: 'JUEGA_PRIMERA', nombre: 'Juega de primera' },
  { clave: 'EVITA_PIERNA_INHABIL', nombre: 'Evita la pierna inhábil' },
] as const;

export type PlantelSubtab =
  | 'equipo'
  | 'tactica'
  | 'entrenamiento'
  | 'parte_medico'
  | 'altas_cesiones'
  | 'informe_dt'
  | 'promesas';
export type CapaCompeticion = 'ACTIVA' | 'LIVIANA';

export const CUPOS_CONMEBOL_LIBERTADORES = [
  { pais: 'Brasil', directos: 5, previos: 1, total: 6 },
  { pais: 'Argentina', directos: 5, previos: 1, total: 6 },
  { pais: 'Uruguay', directos: 2, previos: 1, total: 3 },
  { pais: 'Colombia', directos: 2, previos: 1, total: 3 },
  { pais: 'Chile', directos: 2, previos: 1, total: 3 },
  { pais: 'Paraguay', directos: 2, previos: 1, total: 3 },
  { pais: 'Ecuador', directos: 2, previos: 1, total: 3 },
  { pais: 'Perú', directos: 1, previos: 1, total: 2 },
  { pais: 'Bolivia', directos: 1, previos: 1, total: 2 },
  { pais: 'Venezuela', directos: 1, previos: 0, total: 1 },
] as const;

export const CUPOS_CONMEBOL_SUDAMERICANA = CUPOS_CONMEBOL_LIBERTADORES;

export const CUPOS_MUNDIAL_CONFEDERACIONES = [
  { confederacion: 'UEFA', total: 12 },
  { confederacion: 'CONMEBOL', total: 6 },
  { confederacion: 'Concacaf', total: 4 },
  { confederacion: 'AFC', total: 4 },
  { confederacion: 'CAF', total: 4 },
  { confederacion: 'OFC', total: 1 },
  { confederacion: 'Anfitrión', total: 1 },
] as const;

export const PREMIOS_COPAS_INTERNACIONALES = {
  COPA_LIBERTADORES: { CLASIFICACION: 650000, OCTAVOS: 1100000, CUARTOS: 1800000, SEMIFINAL: 2400000, FINAL: 3500000, CAMPEON: 6500000 },
  COPA_SUDAMERICANA: { CLASIFICACION: 400000, OCTAVOS: 600000, CUARTOS: 950000, SEMIFINAL: 1350000, FINAL: 2000000, CAMPEON: 3800000 },
  MUNDIAL_DE_CLUBES: { CLASIFICACION: 1000000, OCTAVOS: 1500000, CUARTOS: 2500000, SEMIFINAL: 4000000, FINAL: 6000000, CAMPEON: 10000000 },
} as const;

export function evaluarCapaCompeticion(
  codigoComp: string,
  participantes: Array<{ es_humano?: boolean }> = []
): CapaCompeticion {
  const cod = String(codigoComp || '').trim().toUpperCase();
  if (cod === 'TORNEO_APERTURA' || cod === 'TORNEO_CLAUSURA' || cod === 'LIGA_PROFESIONAL') {
    return 'ACTIVA';
  }
  return participantes.some((p) => Boolean(p?.es_humano)) ? 'ACTIVA' : 'LIVIANA';
}

export interface LigaMundoFila {
  codigo: string;
  nombre: string;
  ciudad?: string;
  pais?: string;
  division: 'PRIMERA' | 'SEGUNDA';
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
}

export interface LigaMundoPaisResumen {
  codigo: string;
  nombre: string;
  nombre_segunda?: string;
  pais: string;
  campeon_nombre: string;
  campeon_segunda_nombre?: string;
  tabla_primera: LigaMundoFila[];
  tabla_segunda: LigaMundoFila[];
}

export function generarTablaLigaMundoExacta(
  filasBase: Array<{ codigo: string; nombre: string; ciudad?: string; pais?: string; division?: string; pj?: number; pg?: number; pe?: number; gf?: number; gc?: number }>
): LigaMundoFila[] {
  return filasBase
    .map((r) => {
      const pj = Math.max(0, Math.round(Number(r.pj ?? 30)));
      const pg = Math.max(0, Math.min(pj, Math.round(Number(r.pg ?? 0))));
      const pe = Math.max(0, Math.min(pj - pg, Math.round(Number(r.pe ?? 0))));
      const pp = pj - pg - pe;
      const gf = Math.max(0, Math.round(Number(r.gf ?? pg * 2 + pe)));
      const gc = Math.max(0, Math.round(Number(r.gc ?? pp * 2 + pe)));
      return {
        codigo: r.codigo,
        nombre: r.nombre,
        ciudad: r.ciudad,
        pais: r.pais,
        division: String(r.division || 'PRIMERA').toUpperCase() === 'SEGUNDA' ? 'SEGUNDA' as const : 'PRIMERA' as const,
        pj,
        pg,
        pe,
        pp,
        gf,
        gc,
        dg: gf - gc,
        pts: pg * 3 + pe,
      };
    })
    .sort((a, b) => b.pts - a.pts || b.dg - a.dg || b.gf - a.gf);
}

export interface TorneoReservaFila {
  club_id: string;
  nombre: string;
  es_humano?: boolean;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
}

export interface TorneoReservaEstado {
  temporada: number;
  modo: CapaCompeticion;
  actualizado_receso: string;
  divisiones: {
    PRIMERA: TorneoReservaFila[];
    PRIMERA_NACIONAL: TorneoReservaFila[];
    PRIMERA_B_FEDERAL: TorneoReservaFila[];
  };
}

export interface InformeDtSubirItem {
  id: string;
  nombre: string;
  posicion: 'POR' | 'DEF' | 'MED' | 'DEL';
  edad: number;
  media: number;
  objetivo: 'Convocado' | 'Titular';
  comentario: string;
}

export interface InformeDtSalirItem {
  id: string;
  nombre: string;
  posicion: 'POR' | 'DEF' | 'MED' | 'DEL';
  edad: number;
  media: number;
  recomendacion: 'Venta' | 'Cesión' | 'No renovar';
  comentario: string;
}

export interface InformeDtResumen {
  receso: string;
  para_subir: InformeDtSubirItem[];
  para_salir: InformeDtSalirItem[];
}

export function calcularInformeDT(
  jugadores: JugadorPlantelResumen[],
  receso = 'Actual'
): InformeDtResumen {
  const paraSubir: InformeDtSubirItem[] = jugadores
    .filter((j) => j.grupo_plantel === 'RESERVA' || (Number(j.edad || 99) <= 21 && !j.titular))
    .map((j) => {
      const pot = Number((j.atributos as Record<string, unknown> | null)?.potencial ?? j.media);
      const prog = Math.max(0, pot - j.media);
      const xpRes = Number((j.atributos as Record<string, unknown> | null)?.xp_reserva ?? 0);
      const objetivo: 'Convocado' | 'Titular' = j.media >= 70 ? 'Titular' : 'Convocado';
      return {
        id: j.id,
        nombre: j.nombre,
        posicion: j.posicion,
        edad: j.edad,
        media: j.media,
        objetivo,
        comentario: `Proyección +${prog} POT${xpRes > 0 ? ` · ${xpRes} XP en Reserva` : ''}. Listo para ${objetivo}.`,
      };
    })
    .slice(0, 6);

  const paraSalir: InformeDtSalirItem[] = jugadores
    .map((j): InformeDtSalirItem | null => {
      const sal = Number(j.salario || 0);
      const aniosC = Number((j.atributos as Record<string, unknown> | null)?.anios_contrato ?? 2);
      const sinCont = !j.titular && j.grupo_plantel === 'RESERVA';
      const ciclo = j.edad >= 31 && j.media <= 73;
      const corto = aniosC <= 1;
      const salAlto = sal > 0 && j.media > 0 && sal / j.media >= 2800;
      if (!sinCont && !ciclo && !corto && !salAlto) return null;
      const razones: string[] = [];
      if (sinCont) razones.push('sin continuidad');
      if (salAlto) razones.push('sueldo alto para su media');
      if (ciclo) razones.push('ciclo cumplido');
      if (corto) razones.push('contrato corto');
      const recomendacion: 'Venta' | 'Cesión' | 'No renovar' =
        corto && j.edad >= 30 ? 'No renovar' : j.edad <= 23 && sinCont ? 'Cesión' : 'Venta';
      return {
        id: j.id,
        nombre: j.nombre,
        posicion: j.posicion,
        edad: j.edad,
        media: j.media,
        recomendacion,
        comentario: `${razones.slice(0, 2).join(', ')}. Recomendación: ${recomendacion}.`,
      };
    })
    .filter((x): x is InformeDtSalirItem => x !== null)
    .slice(0, 6);

  return { receso, para_subir: paraSubir, para_salir: paraSalir };
}

export type GrupoPlantel = 'TITULAR' | 'CONVOCADO' | 'RESERVA';
export type GrupoPlantelAtributo = 'TITULAR' | 'SUPLENTE' | 'RESERVA';
export type CondicionCambioDT = 'SIEMPRE' | 'GANANDO' | 'EMPATANDO' | 'PERDIENDO';
export type CriterioSaleCambioDT = 'JUGADOR' | 'CANSADO' | 'POR' | 'DEF' | 'MED' | 'DEL';
export interface ReglaCambioDT {
  minuto: number;
  sale_jugador_id?: string | null;
  criterio_sale?: CriterioSaleCambioDT | null;
  entra_jugador_id?: string | null;
  condicion: CondicionCambioDT;
}
export interface PlanCambiosDTConfig {
  estilo?: 'CONSERVADOR' | 'AGRESIVO' | 'CUIDAR_TITULARES';
  max_cambios: 3 | 4 | 5;
  max_ventanas: 1 | 2 | 3;
  extra_alargue?: boolean;
  reglas: ReglaCambioDT[];
}

export function grupoPlantelAAtributo(g: GrupoPlantel): GrupoPlantelAtributo {
  return g === 'TITULAR' ? 'TITULAR' : g === 'CONVOCADO' ? 'SUPLENTE' : 'RESERVA';
}

export function normalizarPlanCambiosDtTs(raw: unknown): PlanCambiosDTConfig {
  const estilosValidos = ['CONSERVADOR', 'AGRESIVO', 'CUIDAR_TITULARES'] as const;
  const condValidas: CondicionCambioDT[] = ['SIEMPRE', 'GANANDO', 'EMPATANDO', 'PERDIENDO'];
  const critValidos: CriterioSaleCambioDT[] = ['JUGADOR', 'CANSADO', 'POR', 'DEF', 'MED', 'DEL'];
  if (typeof raw === 'string') {
    const e = estilosValidos.includes(raw.toUpperCase() as typeof estilosValidos[number])
      ? (raw.toUpperCase() as typeof estilosValidos[number])
      : 'CONSERVADOR';
    return { estilo: e, max_cambios: 5, max_ventanas: 3, extra_alargue: true, reglas: [] };
  }
  let obj: Record<string, unknown> = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    obj = raw as Record<string, unknown>;
  }
  const estRaw = String(obj.estilo || obj.plan || 'CONSERVADOR').toUpperCase();
  const estilo = estilosValidos.includes(estRaw as typeof estilosValidos[number])
    ? (estRaw as typeof estilosValidos[number])
    : 'CONSERVADOR';
  const mcRaw = Math.round(Number(obj.max_cambios ?? 5));
  const max_cambios = (mcRaw >= 3 && mcRaw <= 5 ? mcRaw : 5) as 3 | 4 | 5;
  const mvRaw = Math.round(Number(obj.max_ventanas ?? 3));
  const max_ventanas = (mvRaw >= 1 && mvRaw <= 3 ? mvRaw : 3) as 1 | 2 | 3;
  const extra_alargue = obj.extra_alargue !== false;
  const reglasRaw = Array.isArray(obj.reglas) ? obj.reglas : [];
  const reglas: ReglaCambioDT[] = reglasRaw
    .slice(0, 5)
    .filter((r) => r && typeof r === 'object')
    .map((r) => {
      const rr = r as Record<string, unknown>;
      const minuto = Math.max(1, Math.min(90, Math.round(Number(rr.minuto || 60))));
      const condRaw = String(rr.condicion || 'SIEMPRE').toUpperCase() as CondicionCambioDT;
      const condicion: CondicionCambioDT = condValidas.includes(condRaw) ? condRaw : 'SIEMPRE';
      const saleId = rr.sale_jugador_id ? String(rr.sale_jugador_id) : '';
      const critRaw = String(rr.criterio_sale || (saleId ? 'JUGADOR' : 'CANSADO')).toUpperCase() as CriterioSaleCambioDT;
      const criterio_sale: CriterioSaleCambioDT = critValidos.includes(critRaw) ? critRaw : (saleId ? 'JUGADOR' : 'CANSADO');
      const entra_jugador_id = rr.entra_jugador_id ? String(rr.entra_jugador_id) : '';
      return {
        minuto,
        sale_jugador_id: criterio_sale === 'JUGADOR' ? saleId : '',
        criterio_sale,
        entra_jugador_id,
        condicion,
      };
    });
  return { estilo, max_cambios, max_ventanas, extra_alargue, reglas };
}

/** Ajuste incremental protegido de reputacion (30–95) solo al cierre de temporada / títulos / ascensos / descensos. */
export function ajustarReputacionIncrementalClubTs(
  club: { reputacion?: number | null } | null | undefined,
  opts: { fueCampeon?: boolean; ascendio?: boolean; descendio?: boolean; pctPuntos?: number | null } = {}
): number {
  const repRaw = Number(club?.reputacion);
  const base = Number.isFinite(repRaw) && repRaw > 0 ? repRaw : 55;
  let delta = 0;
  if (opts.fueCampeon) delta += 4;
  if (opts.ascendio) delta += 3;
  if (opts.descendio) delta -= 3;
  if (opts.pctPuntos !== null && opts.pctPuntos !== undefined && Number.isFinite(Number(opts.pctPuntos))) {
    if (Number(opts.pctPuntos) >= 0.65) delta += 1;
    else if (Number(opts.pctPuntos) < 0.3) delta -= 1;
  }
  return Math.max(30, Math.min(95, Math.round(base + delta)));
}

export type PlantelFiltroGrupo = 'TODOS' | GrupoPlantel;
export const CUPO_TITULARES_MAX = 11;
export const CUPO_CONVOCADOS_BANCO = 9;
export type PlantelListaFiltroPos = 'TODOS' | 'POR' | 'DEF' | 'MED' | 'DEL';
export type PlantelListaFiltroEdad = 'TODAS' | 'SUB20' | 'PRIME' | 'VET';
export type PlantelListaOrden =
  | 'default'
  | 'media_desc'
  | 'media_asc'
  | 'edad_asc'
  | 'edad_desc'
  | 'salario_desc'
  | 'salario_asc'
  | 'valor_desc'
  | 'valor_asc';

export interface CopropiedadJugadorInfo {
  club_federativo_id?: string | null;
  club_federativo_nombre?: string | null;
  socio_id?: string | null;
  socio_nombre?: string | null;
  pct_federativo?: number | null;
  pct_socio?: number | null;
  club_a?: string | null;
  club_b?: string | null;
  pct_club_a?: number | null;
  pct_club_b?: number | null;
}

export interface TraspasoPendienteResumen {
  id?: string;
  jugador_id?: string;
  jugador_nombre?: string;
  nombre_deseado?: string;
  nombre?: string;
  posicion?: 'POR' | 'DEF' | 'MED' | 'DEL';
  edad?: number;
  media?: number;
  club_origen_id?: string | null;
  club_origen_nombre?: string | null;
  club_vendedor_id?: string | null;
  club_destino_id?: string | null;
  club_comprador_id?: string | null;
  fecha_llegada?: string | null;
  temporada_llegada?: number | null;
  jornada_llegada?: number | null;
  es_mitad_temporada?: boolean;
  es_precontrato?: boolean;
  pago_procesado?: boolean;
  ejecutado?: boolean;
  tipo?: string | null;
  ventana_objetivo?: string | null;
  ventana_llegada?: string | null;
  momento_llegada?: string | null;
  etiqueta_ventana?: string | null;
  monto_total?: number;
  monto?: number;
  porcentaje_adquirido?: number;
  pct_pase?: number | null;
  porcentaje?: number | null;
  condiciones_publicacion?: Record<string, unknown> | null;
  afecto_clubes?: Record<string, number> | null;
  cat_jugador?: {
    id?: string;
    nombre?: string;
    posicion?: 'POR' | 'DEF' | 'MED' | 'DEL';
    edad?: number;
    media?: number;
    club_codigo?: string;
    valor?: number;
  } | null;
}

export interface PrestamoSalienteResumen {
  id: string;
  jugador_id: string;
  jugador_nombre: string;
  club_receptor_nombre: string;
  retorno_fecha: string;
  clausula_repesca?: boolean;
  opcion_compra_monto?: number;
  obligacion_compra_tipo?: string;
  resumen_cesion?: ResumenCesionJugador | null;
  xp_prestamo_acumulada?: number;
  dias_residencia_extranjera?: number;
}

export interface SancionCompeticionInfo {
  suspensiones: number;
  motivo: string;
  amarillas: number;
  reincidente_roja: boolean;
}

export function obtenerSancionPorCompTs(
  j: { atributos?: Record<string, unknown> | null } | null | undefined,
  compId?: string | null
): SancionCompeticionInfo {
  const vacio: SancionCompeticionInfo = { suspensiones: 0, motivo: '', amarillas: 0, reincidente_roja: false };
  const map = j?.atributos?.sanciones_por_comp;
  if (!map || typeof map !== 'object') return vacio;
  const rec = map as Record<string, Record<string, unknown>>;
  if (compId && rec[compId] && typeof rec[compId] === 'object') {
    const r = rec[compId];
    return {
      suspensiones: Math.max(0, Math.round(Number(r.suspensiones || 0))),
      motivo: String(r.motivo || ''),
      amarillas: Math.max(0, Math.round(Number(r.amarillas || 0))),
      reincidente_roja: Boolean(r.reincidente_roja),
    };
  }
  let mejor = vacio;
  for (const r of Object.values(rec)) {
    if (!r || typeof r !== 'object') continue;
    const n = Math.max(0, Math.round(Number(r.suspensiones || 0)));
    if (n > mejor.suspensiones) {
      mejor = {
        suspensiones: n,
        motivo: String(r.motivo || 'Sanción AFA'),
        amarillas: Math.max(0, Math.round(Number(r.amarillas || 0))),
        reincidente_roja: Boolean(r.reincidente_roja),
      };
    }
  }
  return mejor;
}

export function resolverTemaColoresClubTs(
  coloresRaw: unknown,
  fallbackPrimario = '#10b981'
): { primario: string; secundario: string } {
  const aRgb = (hex: string) => {
    const s = String(hex || '').trim().replace('#', '');
    if (!/^[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(s)) return null;
    const f = s.length === 3 ? s.split('').map((c) => c + c).join('') : s;
    const n = parseInt(f, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  };
  const lum = (rgb: { r: number; g: number; b: number } | null) => {
    if (!rgb) return 0;
    const ch = [rgb.r, rgb.g, rgb.b].map((v) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const contraste = (a: string, b: string) => {
    const l1 = lum(aRgb(a));
    const l2 = lum(aRgb(b));
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const colObj = coloresRaw && typeof coloresRaw === 'object' ? (coloresRaw as Record<string, unknown>) : {};
  const cam = colObj.camiseta && typeof colObj.camiseta === 'object' ? (colObj.camiseta as Record<string, unknown>) : {};
  const rawP = String(cam.primario || colObj.primario || '');
  const rawS = String(cam.secundario || colObj.secundario || '');
  return {
    primario: aRgb(rawP) && contraste(rawP, '#0b111a') >= 3.0 ? rawP : fallbackPrimario,
    secundario: aRgb(rawS) && contraste(rawS, '#0b111a') >= 2.6 ? rawS : '#e2e8f0',
  };
}

export interface JugadorPlantelResumen {
  id: string;
  nombre: string;
  posicion: 'POR' | 'DEF' | 'MED' | 'DEL';
  edad: number;
  media: number;
  dorsal?: number | null;
  salario?: number;
  valor?: number;
  titular?: boolean;
  grupo_plantel?: GrupoPlantel | null;
  orden_banco?: number | null;
  club_id?: string | null;
  club_nombre?: string | null;
  club_origen?: string | null;
  club_dueno_id?: string | null;
  cedido_desde?: string | null;
  porcentaje_pase?: number | null;
  copropiedad?: CopropiedadJugadorInfo | null;
  condiciones_publicacion?: Partial<CondicionesPublicacion> | null;
  resumen_cesion?: ResumenCesionJugador | null;
  xp_prestamo_acumulada?: number | null;
  dias_residencia_extranjera?: number | null;
  anios_contrato?: number | null;
  contrato_vence_en?: string | null;
  afecto_clubes?: Record<string, number> | null;
  vinculos_jugadores?: Record<string, number> | null;
  retiro_pospuesto_hasta?: string | null;
  riesgo_recaida_fechas?: number | null;
  rol_prometido?: RolPrometidoContrato | null;
  incentivos_contrato?: IncentivosContrato | null;
  incumplimientos_rol_seguidos?: number | null;
  atributos?: Record<string, unknown> | null;
  historial_carrera?: Array<[number, string, number, number, number]> | null;
  _permitirLimpiarCesionCoprop?: boolean;
}

const CLAVES_JSON_BLINDADAS = [
  'atributos',
  'resumen_cesion',
  'copropiedad',
  'condiciones_publicacion',
] as const;

const CLAVES_CESION_COPROP_BLINDADAS = [
  'club_origen',
  'club_dueno_id',
  'cedido_desde',
  'porcentaje_pase',
  'copropiedad',
  'condiciones_publicacion',
  'resumen_cesion',
  'xp_prestamo_acumulada',
  'grupo_plantel',
] as const;

/** Normaliza campos de cesión/copropiedad/grupo sin eliminar claves previas. */
export function normalizarJugadorBlindado<T extends Record<string, unknown>>(raw: T): T & JugadorPlantelResumen {
  const attrs = raw?.atributos && typeof raw.atributos === 'object' ? (raw.atributos as Record<string, unknown>) : {};
  const copRaw = (raw.copropiedad ?? attrs.copropiedad ?? null) as CopropiedadJugadorInfo | null;
  const pctRaw = raw.porcentaje_pase ?? attrs.porcentaje_pase ?? copRaw?.pct_federativo ?? copRaw?.pct_club_a ?? null;
  const pctNum = pctRaw !== null && pctRaw !== undefined && Number.isFinite(Number(pctRaw))
    ? Math.max(0, Math.min(100, Math.round(Number(pctRaw))))
    : null;
  // Prioridad estricta a jugador.atributos.grupo_plantel (TITULAR | SUPLENTE | RESERVA)
  const gAtrRaw = String(attrs.grupo_plantel ?? '').toUpperCase();
  const gRaw = gAtrRaw || String(raw.grupo_plantel ?? '').toUpperCase();
  const grupoPlantel: GrupoPlantel | null =
    gRaw === 'TITULAR'
      ? 'TITULAR'
      : gRaw === 'SUPLENTE' || gRaw === 'CONVOCADO'
      ? 'CONVOCADO'
      : gRaw === 'RESERVA'
      ? 'RESERVA'
      : raw.titular
      ? 'TITULAR'
      : null;
  const ordenRaw = raw.orden_banco ?? attrs.orden_banco ?? null;
  const ordenBanco =
    ordenRaw !== null && ordenRaw !== undefined && Number.isFinite(Number(ordenRaw))
      ? Math.max(1, Math.round(Number(ordenRaw)))
      : null;
  return {
    ...raw,
    club_origen: (raw.club_origen ?? attrs.club_origen ?? raw.cedido_desde ?? null) as string | null,
    club_dueno_id: (raw.club_dueno_id ?? attrs.club_dueno_id ?? raw.club_origen ?? null) as string | null,
    cedido_desde: (raw.cedido_desde ?? attrs.cedido_desde ?? null) as string | null,
    porcentaje_pase: pctNum,
    copropiedad: copRaw && typeof copRaw === 'object' ? { ...copRaw } : null,
    condiciones_publicacion:
      raw.condiciones_publicacion && typeof raw.condiciones_publicacion === 'object'
        ? { ...(raw.condiciones_publicacion as Record<string, unknown>) }
        : attrs.condiciones_publicacion && typeof attrs.condiciones_publicacion === 'object'
        ? { ...(attrs.condiciones_publicacion as Record<string, unknown>) }
        : null,
    resumen_cesion:
      raw.resumen_cesion && typeof raw.resumen_cesion === 'object'
        ? { ...(raw.resumen_cesion as Record<string, unknown>) }
        : attrs.resumen_cesion && typeof attrs.resumen_cesion === 'object'
        ? { ...(attrs.resumen_cesion as Record<string, unknown>) }
        : null,
    xp_prestamo_acumulada: Math.max(0, Number(raw.xp_prestamo_acumulada ?? attrs.xp_prestamo_acumulada ?? 0)),
    grupo_plantel: grupoPlantel,
    orden_banco: ordenBanco,
    dorsal: (() => {
      const d = Number(raw.dorsal ?? attrs.dorsal ?? 0);
      return Number.isFinite(d) && d >= 1 && d <= 99 ? Math.round(d) : null;
    })(),
  } as T & JugadorPlantelResumen;
}

/** Fusiona actualizaciones de jugadores preservando objetos JSON y campos de cesión/copropiedad. */
export function fusionarUpdateJugadorSeguro<T extends Record<string, unknown>>(
  actual: T | null | undefined,
  cambiosRaw: Partial<T> & { _permitirLimpiarCesionCoprop?: boolean }
): Partial<T> {
  const permitirLimpiar = Boolean(cambiosRaw._permitirLimpiarCesionCoprop);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(cambiosRaw)) {
    if (k === '_permitirLimpiarCesionCoprop') continue;
    out[k] = v;
  }
  if (!actual) return out as Partial<T>;

  for (const kJson of CLAVES_JSON_BLINDADAS) {
    const prevVal = actual[kJson];
    if (prevVal && typeof prevVal === 'object' && !Array.isArray(prevVal) && Object.keys(prevVal as object).length > 0) {
      if (!Object.prototype.hasOwnProperty.call(out, kJson)) continue;
      const nextVal = out[kJson];
      if (nextVal && typeof nextVal === 'object' && !Array.isArray(nextVal)) {
        out[kJson] =
          Object.keys(nextVal as object).length === 0 && !permitirLimpiar
            ? { ...(prevVal as Record<string, unknown>) }
            : { ...(prevVal as Record<string, unknown>), ...(nextVal as Record<string, unknown>) };
      } else if ((nextVal === null || nextVal === undefined) && !permitirLimpiar) {
        out[kJson] = { ...(prevVal as Record<string, unknown>) };
      }
    }
  }

  if (!permitirLimpiar) {
    for (const kProt of CLAVES_CESION_COPROP_BLINDADAS) {
      const prevVal = actual[kProt];
      if (prevVal === null || prevVal === undefined || prevVal === '') continue;
      if (!Object.prototype.hasOwnProperty.call(out, kProt)) continue;
      const nextVal = out[kProt];
      const vacio =
        nextVal === null ||
        nextVal === undefined ||
        nextVal === '' ||
        (typeof nextVal === 'object' && !Array.isArray(nextVal) && Object.keys(nextVal as object).length === 0);
      if (vacio) {
        out[kProt] = typeof prevVal === 'object' ? { ...(prevVal as Record<string, unknown>) } : prevVal;
      }
    }
  }
  return out as Partial<T>;
}

export interface DetalleCabeceraCesion {
  enPrestamo: boolean;
  lineaClubs: string | null;
  clausulaLinea: string | null;
  clubActualNombre: string;
  clubDuenoNombre: string;
}

/** Detecta préstamos desde campos nuevos o previos y arma las líneas de cabecera de ficha. */
export function obtenerDetalleCabeceraCesion(j: {
  club_id?: string | null;
  club_nombre?: string | null;
  club_origen?: string | null;
  club_dueno_id?: string | null;
  cedido_desde?: string | null;
  condiciones_publicacion?: Partial<CondicionesPublicacion> & {
    club_origen?: string | null;
    club_dueno_id?: string | null;
    club_cedente_id?: string | null;
  } | null;
  resumen_cesion?: ResumenCesionJugador & {
    club_origen_nombre?: string | null;
    opcion_compra_monto?: number;
    obligacion_compra_tipo?: string;
    obligacion_compra_meta?: number;
    clausula_repesca?: boolean;
  } | null;
  atributos?: Record<string, unknown> | null;
}): DetalleCabeceraCesion {
  const attrs = j.atributos && typeof j.atributos === 'object' ? j.atributos : {};
  const condPub = (j.condiciones_publicacion ?? attrs.condiciones_publicacion ?? null) as Record<string, unknown> | null;
  const resCes = (j.resumen_cesion ?? attrs.resumen_cesion ?? null) as Record<string, unknown> | null;
  const clubIdStr = String(j.club_id || '');
  const duenoRef =
    j.cedido_desde ||
    (attrs.cedido_desde as string | null) ||
    j.club_origen ||
    (attrs.club_origen as string | null) ||
    j.club_dueno_id ||
    (attrs.club_dueno_id as string | null) ||
    (condPub?.club_origen as string | null) ||
    (condPub?.club_dueno_id as string | null) ||
    (condPub?.club_cedente_id as string | null) ||
    (resCes?.club_origen_nombre as string | null) ||
    (resCes?.club_origen_id as string | null) ||
    null;
  const condEsPrestamo =
    String(condPub?.tipo_operacion || '').toUpperCase() === 'PRESTAMO' ||
    Number(condPub?.opcion_compra_monto || 0) > 0 ||
    String(condPub?.obligacion_compra_tipo || 'NINGUNA').toUpperCase() !== 'NINGUNA';
  const enPrestamo = Boolean(
    (duenoRef && String(duenoRef) !== clubIdStr) ||
    (condEsPrestamo && Boolean(duenoRef))
  );
  const clubActualNombre = String(j.club_nombre || resCes?.club_destino_nombre || j.club_id || 'Club Actual');
  const clubDuenoNombre = String(duenoRef || 'Club Dueño');
  if (!enPrestamo) {
    return { enPrestamo: false, lineaClubs: null, clausulaLinea: null, clubActualNombre, clubDuenoNombre };
  }

  const opcionMonto = Number(condPub?.opcion_compra_monto ?? resCes?.opcion_compra_monto ?? 0);
  const obligTipo = String(condPub?.obligacion_compra_tipo ?? resCes?.obligacion_compra_tipo ?? 'NINGUNA').toUpperCase();
  const obligMeta = Number(condPub?.obligacion_compra_meta ?? resCes?.obligacion_compra_meta ?? 0);
  const pjAct = Math.max(0, Math.round(Number(resCes?.pj ?? 0)));
  const golesAct = Math.max(0, Math.round(Number(resCes?.goles ?? 0)));
  const repesca = Boolean(condPub?.clausula_repesca || resCes?.clausula_repesca);

  const fmtM = (n: number) => (n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${Math.round(n).toLocaleString('es-AR')}`);
  const metaTxt =
    obligTipo === 'PARTIDOS' && obligMeta > 0
      ? ` al llegar a ${obligMeta} PJ (actual: ${pjAct}/${obligMeta} PJ)`
      : obligTipo === 'GOLES' && obligMeta > 0
      ? ` al llegar a ${obligMeta} goles (actual: ${golesAct}/${obligMeta} goles)`
      : obligTipo === 'ASCENSO'
      ? ' si asciende a 1ª División'
      : '';
  const partes: string[] = [];
  if (obligTipo !== 'NINGUNA' && opcionMonto > 0) {
    partes.push(`Obligación de compra: ${fmtM(opcionMonto)}${metaTxt}`);
  } else if (opcionMonto > 0) {
    partes.push(`Opción de compra: ${fmtM(opcionMonto)}${metaTxt}`);
  } else if (obligTipo !== 'NINGUNA') {
    partes.push(`Obligación de compra${metaTxt}`);
  } else {
    partes.push('Préstamo sin opción de compra');
  }
  if (repesca) partes.push('Cláusula de repesca activa');

  return {
    enPrestamo: true,
    lineaClubs: `Jugando en ${clubActualNombre} · Cedido desde ${clubDuenoNombre}`,
    clausulaLinea: partes.join(' · '),
    clubActualNombre,
    clubDuenoNombre,
  };
}

/** Obtiene las insignias visibles de cesión y copropiedad para cualquier jugador. */
export function obtenerInsigniasCesionCoprop(j: {
  cedido_desde?: string | null;
  club_origen?: string | null;
  club_id?: string | null;
  club_nombre?: string | null;
  porcentaje_pase?: number | null;
  copropiedad?: CopropiedadJugadorInfo | null;
}): { cesionTexto: string | null; copropiedadTexto: string | null } {
  const origen =
    j.cedido_desde ||
    (j.club_origen && j.club_origen !== j.club_id ? j.club_origen : null);
  const cesionTexto = origen ? `Cedido desde ${origen}` : null;

  const cop = j.copropiedad;
  let pctA: number | null = null;
  let pctB: number | null = null;
  let clubA = j.club_nombre || 'Club A';
  let clubB = j.club_origen || 'Socio';
  if (cop && typeof cop === 'object') {
    pctA = Number(cop.pct_federativo ?? cop.pct_club_a ?? j.porcentaje_pase ?? 0);
    pctB = Number(cop.pct_socio ?? cop.pct_club_b ?? (pctA > 0 && pctA < 100 ? 100 - pctA : 0));
    clubA = cop.club_federativo_nombre || cop.club_a || cop.club_federativo_id || clubA;
    clubB = cop.socio_nombre || cop.club_b || cop.socio_id || clubB;
  } else if (j.porcentaje_pase !== null && j.porcentaje_pase !== undefined && Number.isFinite(Number(j.porcentaje_pase))) {
    pctA = Number(j.porcentaje_pase);
    pctB = 100 - pctA;
  }
  const copropiedadTexto =
    pctA !== null && Number.isFinite(pctA) && pctA >= 1 && pctA <= 99
      ? `Copropiedad: ${Math.round(pctA)}% ${clubA} / ${Math.max(1, 100 - Math.round(pctA))}% ${clubB}`
      : null;

  return { cesionTexto, copropiedadTexto };
}

export type BloqueSemanalDTClave =
  | 'EQUILIBRADO'
  | 'POSICIONAL_ATAQUE'
  | 'SOLIDEZ_DEFENSIVA'
  | 'FISICO_PRESION'
  | 'PELOTA_PARADA'
  | 'COHESION_MENTAL';

export type MapaCalorFiltro = 'AMBOS' | 'TU_EQUIPO' | 'RIVAL';

export interface MapaCalorVivo {
  minuto: number;
  filtro: MapaCalorFiltro;
  banda_dominante: 'Izquierdo' | 'Centro' | 'Derecho' | 'Parejo';
  pesos: number[][];
  chances: number[][];
  goles_zona: number[][];
  xg_local: number;
  xg_visitante: number;
}

export interface ResumenXgPartido {
  xg_local: number;
  xg_visitante: number;
  tiros_claros_local: number;
  tiros_claros_vis: number;
  tiros_forzados_local: number;
  tiros_forzados_vis: number;
}

export interface CondicionesPublicacion {
  tipo_operacion: 'VENTA' | 'PRESTAMO';
  precio_solicitado: number;
  pct_sueldo_receptor: number;
  minutos_min_partido?: number;
  opcion_compra_monto: number;
  obligacion_compra_tipo: 'NINGUNA' | 'PARTIDOS' | 'GOLES';
  obligacion_compra_meta: number;
  copropiedad_pct: number;
  copropiedad_modo: 'VENDER_PCT' | 'RETENER_PCT';
  clausula_repesca: boolean;
  clausula_recompra_monto: number;
}

export interface AcuerdoAfiliado {
  id: string;
  tipo: 'FILIAL' | 'MECENAS';
  club_id: string;
  club_nombre: string;
  pais: string;
  liga: string;
  reputacion: number;
  es_extranjero: boolean;
  cuota_anual: number;
  amistoso_anual_rec: number;
  permite_cesiones: boolean;
  primera_opcion_compra: boolean;
  comparte_ojeo: boolean;
  mejora_entrenamiento: boolean;
  temporada_inicio: number;
  ultimo_pago_temp?: number;
}

export interface AfiliadosClubEstructura {
  filiales: AcuerdoAfiliado[];
  mecenas: AcuerdoAfiliado[];
}

export interface ResumenAfiliadosClub {
  temporadas_en_cargo: number;
  desbloqueo_sugerencia_manual: boolean;
  acuerdos: AcuerdoAfiliado[];
}

export interface PublicacionMercadoItem {
  id: string;
  jugador_id: string;
  jugador_nombre: string;
  club_id: string;
  club_nombre: string;
  posicion: string;
  edad: number;
  media: number;
  personalidad: PersonalidadClave;
  modo: 'VENTA' | 'PRESTAMO';
  publicado_mercado?: 'VENTA' | 'PRESTAMO' | null;
  precio_solicitado: number;
  condiciones_publicacion?: CondicionesPublicacion | null;
  jornada_publicado: number;
  sin_interesados_cpu?: boolean;
  ultimo_cpu?: string | null;
  interesados_humanos?: Array<{
    club_id: string;
    club_nombre: string;
    monto?: number | null;
    condiciones?: Partial<CondicionesPublicacion> | null;
  }>;
}

export type AccionCorreoVestuarioDT = 'SATISFECHO' | 'ANIMAR' | 'EXIGIR_MAS' | 'CHARLA_PRIVADA';

export interface CorreoVestuarioDT {
  id: string;
  fecha_jornada: number;
  dt_nombre: string;
  dt_estilo: string;
  jugador_id: string;
  jugador_nombre: string;
  jugador_personalidad: PersonalidadClave;
  asunto: string;
  mensaje: string;
  sugerencia: AccionCorreoVestuarioDT;
  respondido: boolean;
  respuesta?: string | null;
  efecto_resumen?: string | null;
}

export type LesionGravedad = 'LEVE' | 'MODERADA' | 'GRAVE';

export interface ParteMedicoJugador {
  jugador_id: string;
  nombre: string;
  riesgo: 'BAJO' | 'MODERADO' | 'ALTO';
  score: number;
  forma: number;
  carga_minutos_recientes: number;
  historial_lesiones_count: number;
  recomendacion: string;
  gravedad?: LesionGravedad | null;
  dias_virtuales?: number | null;
  riesgo_recaida_fechas?: number | null;
}

export const DURACIONES_CONTRATO_PASOS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5] as const;

export function formatearDuracionContrato(anios: number): string {
  const n = Math.max(1, Math.min(5, Math.round(Number(anios || 1) * 2) / 2));
  const ent = Math.floor(n);
  const media = Math.abs(n - ent - 0.5) < 0.01;
  const base = ent === 1 ? '1 año' : `${ent} años`;
  return media ? `${base} y 1/2` : base;
}

export function calcularFechaVenceContratoISO(anios: number, fechaBaseISO = '2026-04-15'): string {
  const m = String(fechaBaseISO || '2026-04-15').match(/^(\d{4})-(\d{2})-(\d{2})/);
  const base = m
    ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
    : new Date(Date.UTC(2026, 3, 15));
  const dias = Math.round(Math.max(0.5, Math.min(5, Number(anios || 1))) * 365);
  base.setUTCDate(base.getUTCDate() + dias);
  return base.toISOString().slice(0, 10);
}

export function diasRestantesContratoVirtual(
  jugador: { contrato_vence_en?: string | null; anios_contrato?: number | null; atributos?: Record<string, unknown> | null },
  fechaVirtualISO = '2026-04-15'
): number {
  const venceRaw =
    jugador?.contrato_vence_en ||
    (typeof jugador?.atributos?.contrato_vence_en === 'string' ? jugador.atributos.contrato_vence_en : null);
  if (venceRaw && /^\d{4}-\d{2}-\d{2}/.test(venceRaw)) {
    const a = new Date(`${fechaVirtualISO.slice(0, 10)}T00:00:00Z`).getTime();
    const b = new Date(`${venceRaw.slice(0, 10)}T00:00:00Z`).getTime();
    if (Number.isFinite(a) && Number.isFinite(b)) {
      return Math.max(0, Math.round((b - a) / 86_400_000));
    }
  }
  const anios = Number(jugador?.atributos?.anios_contrato_exacto ?? jugador?.anios_contrato ?? 2);
  return Math.max(0, Math.round(anios * 365));
}

export function filtrarPayloadJugadorReal<T extends Record<string, unknown>>(
  cambiosRaw: T,
  filaOriginal?: Record<string, unknown> | null,
  columnasReales?: Iterable<string> | null
): Partial<T> {
  const realesSet = columnasReales ? new Set(columnasReales) : null;
  const filaSet = filaOriginal && typeof filaOriginal === 'object' ? new Set(Object.keys(filaOriginal)) : null;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(cambiosRaw || {})) {
    if (k === '_salaScope' || k === '_permitirLimpiarCesionCoprop' || v === undefined) continue;
    if (k === 'atributos') {
      const enReales = Boolean(realesSet && realesSet.size > 0 && realesSet.has('atributos'));
      const enFila = Boolean(filaSet && filaSet.has('atributos'));
      if (!enReales && !enFila) continue;
    }
    if (realesSet && realesSet.size > 0 && !realesSet.has(k)) continue;
    if (!realesSet && filaSet && k !== 'id' && !filaSet.has(k)) continue;
    out[k] = v;
  }
  return out as Partial<T>;
}

export function obtenerInfoVencimientoContrato(
  jugador: { contrato_vence_en?: string | null; anios_contrato?: number | null; atributos?: Record<string, unknown> | null },
  fechaVirtualISO = '2026-04-15'
): { fechaVenceIso: string; fechaLabel: string; dias: number; restanteTxt: string; enUltimos6Meses: boolean } {
  const baseIso = /^\d{4}-\d{2}-\d{2}/.test(String(fechaVirtualISO || '')) ? String(fechaVirtualISO).slice(0, 10) : '2026-04-15';
  const rawVence =
    jugador?.contrato_vence_en ||
    (typeof jugador?.atributos?.contrato_vence_en === 'string' ? jugador.atributos.contrato_vence_en : null);
  const aniosNum = Math.max(0, Number(jugador?.atributos?.anios_contrato_exacto ?? jugador?.anios_contrato ?? 2));
  const fechaVenceIso = rawVence && /^\d{4}-\d{2}-\d{2}/.test(rawVence)
    ? rawVence.slice(0, 10)
    : calcularFechaVenceContratoISO(aniosNum, baseIso);
  const m = fechaVenceIso.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const fechaLabel = m ? `${m[3]}/${m[2]}/${m[1]}` : fechaVenceIso;
  const dias = diasRestantesContratoVirtual({ ...jugador, contrato_vence_en: fechaVenceIso }, baseIso);
  const aniosRest = Math.floor(dias / 365);
  const mesesRest = Math.floor((dias % 365) / 30);
  let restanteTxt = '';
  if (dias <= 0) {
    restanteTxt = 'Vencido';
  } else if (aniosRest > 0 && mesesRest > 0) {
    restanteTxt = `${aniosRest} ${aniosRest === 1 ? 'año' : 'años'} y ${mesesRest} ${mesesRest === 1 ? 'mes' : 'meses'}`;
  } else if (aniosRest > 0) {
    restanteTxt = `${aniosRest} ${aniosRest === 1 ? 'año' : 'años'}`;
  } else if (mesesRest > 0) {
    restanteTxt = `${mesesRest} ${mesesRest === 1 ? 'mes' : 'meses'}`;
  } else {
    restanteTxt = `${dias} ${dias === 1 ? 'día' : 'días'}`;
  }
  return { fechaVenceIso, fechaLabel, dias, restanteTxt, enUltimos6Meses: dias <= 180 };
}

export function detectarAvalExCompanero(
  objetivo: { id?: string; club_id?: string | null; club_origen?: string | null; vinculos_jugadores?: Record<string, number> | null; atributos?: Record<string, unknown> | null },
  plantelActual: Array<{ id: string; nombre: string; club_origen?: string | null; vinculos_jugadores?: Record<string, number> | null; atributos?: Record<string, unknown> | null }>
): { jugador_id: string; nombre: string; vinculo: number; bonoPredisposicion: number } | null {
  const vincObj = (objetivo?.vinculos_jugadores ?? objetivo?.atributos?.vinculos_jugadores ?? {}) as Record<string, number>;
  let mejor: { jugador_id: string; nombre: string; vinculo: number; bonoPredisposicion: number } | null = null;
  for (const comp of plantelActual) {
    if (!comp?.id || comp.id === objetivo?.id) continue;
    const vincComp = (comp?.vinculos_jugadores ?? comp?.atributos?.vinculos_jugadores ?? {}) as Record<string, number>;
    const v = Math.max(Number(vincObj[comp.id] ?? 0), Number(vincComp[String(objetivo?.id || '')] ?? 0));
    if (v >= 40 && (!mejor || v > mejor.vinculo)) {
      mejor = { jugador_id: comp.id, nombre: comp.nombre, vinculo: v, bonoPredisposicion: Math.round(8 + (v - 40) * 0.25) };
    }
  }
  return mejor;
}

export function evaluarRiesgoRetiroJugador(
  jugador: {
    edad: number;
    club_id?: string | null;
    afecto_clubes?: Record<string, number> | null;
    retiro_pospuesto_hasta?: string | null;
    atributos?: Record<string, unknown> | null;
  },
  lesionesGravesPrevias = 0,
  fechaVirtualISO = '2026-04-15'
): { evaluaRetiro: boolean; aviso6Meses: boolean; motivo: string; afectoClub: number; puedeSeguirUnAnio: boolean } {
  const afectos = (jugador.afecto_clubes ?? jugador.atributos?.afecto_clubes ?? {}) as Record<string, number>;
  const afectoClub = Number(jugador.club_id ? (afectos[jugador.club_id] ?? 0) : 0);
  const posp = jugador.retiro_pospuesto_hasta || (typeof jugador.atributos?.retiro_pospuesto_hasta === 'string' ? jugador.atributos.retiro_pospuesto_hasta : null);
  if (posp && /^\d{4}-\d{2}-\d{2}/.test(posp)) {
    const d = Math.round((new Date(`${posp.slice(0, 10)}T00:00:00Z`).getTime() - new Date(`${fechaVirtualISO.slice(0, 10)}T00:00:00Z`).getTime()) / 86_400_000);
    if (d > 90) {
      return { evaluaRetiro: false, aviso6Meses: false, motivo: `Retiro pospuesto hasta ${posp}`, afectoClub, puedeSeguirUnAnio: afectoClub >= 30 };
    }
  }
  const porEdad = Number(jugador.edad || 0) >= 35;
  const porLesiones = Number(jugador.edad || 0) >= 30 && lesionesGravesPrevias >= 2;
  if (!porEdad && !porLesiones) {
    return { evaluaRetiro: false, aviso6Meses: false, motivo: '', afectoClub, puedeSeguirUnAnio: afectoClub >= 30 };
  }
  return {
    evaluaRetiro: true,
    aviso6Meses: true,
    motivo: porEdad ? `${jugador.edad} años (evaluación natural de fin de carrera)` : `${lesionesGravesPrevias} lesiones graves acumuladas`,
    afectoClub,
    puedeSeguirUnAnio: afectoClub >= 30,
  };
}

export function generarDetalleLesionJugador(
  opts: { fatiga?: number; cargaMinutos?: number; cespedPct?: number; edad?: number; recaida?: boolean; rnd?: number } = {}
): { gravedad: LesionGravedad; dias_virtuales: number; fechas: number; tipo: string } {
  const fatiga = Number(opts.fatiga ?? 10);
  const carga = Number(opts.cargaMinutos ?? 0);
  const cesped = Number(opts.cespedPct ?? 85);
  const edad = Number(opts.edad ?? 25);
  const recaida = Boolean(opts.recaida);
  const r = typeof opts.rnd === 'number' ? Math.max(0, Math.min(0.9999, opts.rnd)) : Math.random();
  const sesgoGrave =
    (fatiga >= 30 ? 0.08 : 0) +
    (carga >= 270 ? 0.06 : 0) +
    (cesped < 65 ? 0.07 : 0) +
    (edad >= 31 ? 0.05 : 0) +
    (recaida ? 0.14 : 0);
  const pGrave = Math.min(0.45, 0.14 + sesgoGrave);
  const pMod = Math.min(0.78, 0.48 + sesgoGrave * 0.5);
  if (r < pGrave) {
    const dias = 35 + Math.floor(r * 1000) % 56;
    return { gravedad: 'GRAVE', dias_virtuales: Math.min(90, Math.max(35, dias)), fechas: Math.max(5, Math.round(dias / 7)), tipo: 'Rotura muscular / ligamentaria' };
  }
  if (r < pMod) {
    const dias = 12 + Math.floor(r * 1000) % 17;
    return { gravedad: 'MODERADA', dias_virtuales: Math.min(28, Math.max(12, dias)), fechas: Math.max(2, Math.round(dias / 7)), tipo: 'Desgarro grado I' };
  }
  const dias = 4 + Math.floor(r * 1000) % 7;
  return { gravedad: 'LEVE', dias_virtuales: Math.min(10, Math.max(4, dias)), fechas: Math.max(1, Math.round(dias / 7)), tipo: 'Sobrecarga muscular' };
}

export function calcularCostoSeguroMedicoClub(nominaTotal: number): number {
  return Math.max(25_000, Math.round(Math.max(0, Number(nominaTotal || 0)) * 0.015));
}

export function calcularCostoAcelerarRecuperacion(
  diasVirtualesRestantes: number,
  salarioJugador: number,
  seguroMedicoActivo = false
): { costoBase: number; costoFinal: number; descuentoSeguro: number; diasReducidos: number; diasRestantes: number } {
  const dias = Math.max(1, Math.round(Number(diasVirtualesRestantes || 7)));
  const diasReducidos = Math.max(1, Math.floor(dias * 0.35));
  const diasRestantes = Math.max(1, dias - diasReducidos);
  const costoBase = Math.max(35_000, Math.round((Math.max(15_000, Number(salarioJugador || 30_000)) * 0.8 + diasReducidos * 9_500) / 5_000) * 5_000);
  const descuentoSeguro = seguroMedicoActivo ? Math.round(costoBase * 0.5) : 0;
  return { costoBase, costoFinal: costoBase - descuentoSeguro, descuentoSeguro, diasReducidos, diasRestantes };
}

export type RolPrometidoContrato = 'TITULAR_INDISCUTIBLE' | 'ROTACION' | 'RECAMBIO' | 'RESERVA';
export type ClausulaDescensoTipo = 'NINGUNA' | 'REBAJA_SALARIAL' | 'SALIDA_LIBRE';

export interface IncentivosContrato {
  bono_gol_valla?: number;
  bono_gol_etiqueta?: string;
  premio_titulo_ascenso?: number;
  premio_titulo_etiqueta?: string;
  premio_internacional?: number;
  clausula_descenso?: ClausulaDescensoTipo;
}

export interface ProyectoDeportivoClub {
  enPrimera: boolean;
  posicion: number;
  totalEquipos: number;
  pj: number;
  pts: number;
  distLider: number;
  distAscenso: number;
  distDescenso: number;
  rachaPuntos: number;
  peleandoArriba: boolean;
  peleandoAscenso: boolean;
  peleandoTitulo: boolean;
  peleandoDescenso: boolean;
  disputaCopaInternacional: boolean;
  mediaCategoria: number;
  puntajeProyecto: number;
  detalleProyecto: string;
}

export const ROLES_PROMETIDOS_CONTRATO: Array<{ clave: RolPrometidoContrato; label: string; orden: number }> = [
  { clave: 'TITULAR_INDISCUTIBLE', label: 'Titular indiscutible', orden: 4 },
  { clave: 'ROTACION', label: 'Rotación', orden: 3 },
  { clave: 'RECAMBIO', label: 'Recambio', orden: 2 },
  { clave: 'RESERVA', label: 'Reserva', orden: 1 },
];

export const RESPUESTAS_NEGOCIACION_CHAT: Record<string, readonly string[]> = {
  ROL_RECHAZA: [
    '«Con mi nivel actual no puedo aceptar un lugar en {rol_ofrecido}; en mi puesto estoy para {rol_ideal}».',
    '«Mi representante fue claro: vengo a competir por {rol_ideal}, no a quedar relegado a {rol_ofrecido}».',
    '«Agradezco el interés de {club}, pero aceptar {rol_ofrecido} sería un retroceso para mi carrera».',
    '«Mirando el plantel en mi posición ({media_tit} el titular), {rol_ofrecido} me queda demasiado chico».',
  ],
  ROL_CONTRAOFERTA: [
    '«Puedo sentarme a negociar, aunque preferiría un compromiso de {rol_ideal} en lugar de {rol_ofrecido}».',
    '«No me cierro a firmar con {club}, pero necesito que suban el rol prometido al menos a {rol_ideal}».',
    '«Si ajustan el rol a {rol_ideal} para pelear el puesto de verdad, cerramos los números rápido».',
    '«El proyecto me interesa; solo pido no arrancar tan atrás: {rol_ideal} me deja más tranquilo».',
  ],
  ROL_ACEPTA: [
    '«El rol de {rol_ofrecido} se ajusta perfecto a lo que busco hoy en {club}».',
    '«Me gusta cómo me piensan usar: {rol_ofrecido} es un lugar justo para mi momento».',
    '«Con la competencia interna del puesto, ser {rol_ofrecido} me motiva mucho para sumar».',
    '«Estamos totalmente de acuerdo con el rol de {rol_ofrecido}; es un plan lógico».',
  ],
  INCENTIVO_FALTANTE: [
    '«Falta incluir {faltante}: por mi perfil y objetivos, ese punto es condición indispensable para firmar».',
    '«No podemos avanzar sin {faltante}. Mi agente lo marcó como requisito excluyente».',
    '«Todo muy bien con la charla, pero si no agregan {faltante} nos vemos obligados a frenar el acuerdo».',
    '«Para asumir este desafío exijo sí o sí {faltante} dentro del contrato privado».',
  ],
  INCENTIVO_OK: [
    '«Los incentivos privados que sumaron cubren exactamente lo que pretendía mi entorno».',
    '«Valoro que {club} haya incluido las cláusulas por objetivos; así da gusto negociar».',
    '«Con esos premios pactados me siento respaldado para rendir al máximo».',
    '«La estructura de bonos y cláusulas cumple con lo que necesitaba firmar».',
  ],
  PROYECTO_ASCENSO_SEDUCE: [
    '«Aunque {club} juegue en el ascenso, ver que pelean arriba ({detalle_proyecto}) me convence muchísimo más que pelear abajo».',
    '«Me entusiasma el momento de {club}: {detalle_proyecto}. Quiero ser parte de ese salto de categoría».',
    '«Hoy prefiero un vestuario con hambre de subir ({detalle_proyecto}) antes que sufrir toda la campaña por no bajar».',
    '«La tabla y la racha hablan solas: {detalle_proyecto}. Compro el proyecto de ascenso».',
  ],
  PROYECTO_TITULO_SEDUCE: [
    '«Pelear arriba en {club} ({detalle_proyecto}) pesa muchísimo en mi decisión final».',
    '«Vengo siguiendo la campaña y {detalle_proyecto}; quiero disputar cosas importantes acá».',
    '«El presente deportivo seduce: {detalle_proyecto}. Es la vidriera que estoy buscando».',
    '«Saber que el club compite en la zona alta ({detalle_proyecto}) inclina la balanza a favor».',
  ],
  PROYECTO_BAJO_RECHAZA: [
    '«La verdad, ver a {club} comprometido abajo ({detalle_proyecto}) me frena bastante para dar el paso».',
    '«Mi prioridad deportiva es no quedar atrapado peleando la permanencia ({detalle_proyecto})».',
    '«Respeto a la institución, pero hoy necesito un proyecto más firme que {detalle_proyecto}».',
    '«La racha y la tabla no ayudan ({detalle_proyecto}); salvo un esfuerzo enorme, prefiero esperar otra propuesta».',
  ],
  AFECTO_CLUB_POSITIVO: [
    '«Con {club} tengo un cariño especial ({afecto}) y eso siempre juega a favor a la hora de poner la firma».',
    '«Me tira el sentimiento por esta camiseta ({afecto}); estoy más que predispuesto a llegar a un acuerdo».',
    '«No todo es plata: mi vínculo con {club} ({afecto}) hace que escuche esta oferta con otros ojos».',
    '«La historia que tengo acá ({afecto}) pesa mucho; quiero seguir sumando capítulos juntos».',
  ],
  AFECTO_CLUB_NEGATIVO: [
    '«Todavía pesan cosas del pasado con {club} ({afecto}), así que voy a ser mucho más exigente».',
    '«Mi relación con el club viene fría ({afecto}) y eso complica bastante mi predisposición».',
    '«Con los antecedentes que hubo ({afecto}), cuesta dar el sí sin garantías muy claras».',
    '«No guardo el mejor recuerdo ({afecto}), por eso necesito señales deportivas y contractuales concretas».',
  ],
  AVAL_EX_COMPANERO: [
    '«Hablé con {companero} y me dio las mejores referencias del grupo; eso suma un montón».',
    '«Saber que está {companero} en el plantel me facilita muchísimo la adaptación y me acerca a firmar».',
    '«El aval de {companero} fue clave en la charla con mi representante: quiero volver a compartir cancha».',
    '«Que {companero} me recomiende el vestuario de {club} me genera mucha confianza para aceptar».',
  ],
};

export function elegirRespuestaNegociacionVariada(
  categoria: string,
  seedTexto = '',
  vars: Record<string, string | number> = {}
): string {
  const lista = RESPUESTAS_NEGOCIACION_CHAT[categoria];
  if (!lista || lista.length === 0) return '';
  let h = 0;
  const s = String(seedTexto || categoria);
  for (let i = 0; i < s.length; i += 1) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  const tpl = lista[Math.abs(h) % lista.length];
  return tpl.replace(/\{([a-z0-9_]+)\}/gi, (_, k: string) => (vars[k] !== undefined ? String(vars[k]) : ''));
}

export function evaluarProyectoDeportivoClub(params: {
  enPrimera: boolean;
  posicion: number;
  totalEquipos: number;
  pj: number;
  pts: number;
  ptsLider: number;
  ptsCorteAscenso?: number;
  ptsCorteDescenso?: number;
  rachaUltimos5?: Array<'G' | 'E' | 'P'>;
  disputaCopaInternacional?: boolean;
  mediaCategoria?: number;
}): ProyectoDeportivoClub {
  const totalEquipos = Math.max(2, params.totalEquipos);
  const distLider = Math.max(0, params.ptsLider - params.pts);
  const distAscenso = params.enPrimera ? 0 : Math.max(0, (params.ptsCorteAscenso ?? params.pts) - params.pts);
  const distDescenso = params.pts - (params.ptsCorteDescenso ?? 0);
  const rachaArr = params.rachaUltimos5 || [];
  const rachaPuntos = rachaArr.reduce((s, r) => s + (r === 'G' ? 3 : r === 'E' ? 1 : 0), 0);
  const peleaTitulo = params.pj >= 3 && params.posicion <= 4 && distLider <= 6;
  const peleaAscenso = !params.enPrimera && (params.pj >= 3 ? params.posicion <= 5 || distAscenso <= 5 : true);
  const peleandoDescenso = params.pj >= 3 && (params.posicion >= totalEquipos - 3 || distDescenso <= 2);
  let puntaje = 0;
  if (peleaTitulo && params.enPrimera) puntaje += 18;
  else if (peleaAscenso) puntaje += 16;
  if (params.pj >= 3) {
    if (params.posicion <= 3) puntaje += 6;
    else if (params.posicion <= 6) puntaje += 3;
    else if (peleandoDescenso) puntaje -= 16;
    else if (params.posicion >= totalEquipos - 5) puntaje -= 8;
  }
  if (rachaArr.length >= 3) {
    const prom = rachaPuntos / rachaArr.length;
    if (prom >= 2.1) puntaje += 7;
    else if (prom >= 1.5) puntaje += 3;
    else if (prom <= 0.7) puntaje -= 7;
  }
  if (params.disputaCopaInternacional) puntaje += 8;
  if (params.enPrimera && !peleandoDescenso) puntaje += 4;
  puntaje = Math.max(-25, Math.min(30, Math.round(puntaje)));
  const detalleProyecto = `${params.posicion}°/${totalEquipos}${!params.enPrimera ? (distAscenso === 0 ? ' · en zona de ascenso' : ` · a ${distAscenso} pts del ascenso`) : peleandoDescenso ? ` · comprometido abajo (${distDescenso} pts)` : ` · a ${distLider} pts del líder`}`;
  return {
    enPrimera: params.enPrimera,
    posicion: params.posicion,
    totalEquipos,
    pj: params.pj,
    pts: params.pts,
    distLider,
    distAscenso,
    distDescenso,
    rachaPuntos,
    peleandoArriba: peleaTitulo || peleaAscenso,
    peleandoAscenso: peleaAscenso,
    peleandoTitulo: peleaTitulo,
    peleandoDescenso,
    disputaCopaInternacional: Boolean(params.disputaCopaInternacional),
    mediaCategoria: params.mediaCategoria ?? (params.enPrimera ? 68 : 63),
    puntajeProyecto: puntaje,
    detalleProyecto,
  };
}

export function evaluarRolPrometidoEnClub(
  jugador: { id?: string; posicion: 'POR' | 'DEF' | 'MED' | 'DEL'; media: number; edad: number },
  plantelMismoPuesto: Array<{ id?: string; media: number }>,
  rolPrometido: RolPrometidoContrato,
  afectoClub = 0
): { ok: boolean; veredicto: 'ACEPTA' | 'CONTRAOFERTA' | 'RECHAZA'; rolIdeal: RolPrometidoContrato; scoreDelta: number; mediaTitularPuesto: number } {
  const ord = plantelMismoPuesto.filter((x) => x.id !== jugador.id).sort((a, b) => b.media - a.media);
  const mediaTit = ord[0]?.media ?? Math.max(58, jugador.media - 2);
  const mediaSup = ord[1]?.media ?? Math.max(54, mediaTit - 4);
  const rolIdeal: RolPrometidoContrato =
    jugador.media >= mediaTit - 1
      ? 'TITULAR_INDISCUTIBLE'
      : jugador.media >= mediaTit - 5 || (jugador.media >= mediaSup && jugador.edad <= 29)
      ? 'ROTACION'
      : jugador.edad <= 22 || jugador.media >= mediaTit - 10
      ? 'RECAMBIO'
      : 'RESERVA';
  const mapOrd: Record<RolPrometidoContrato, number> = { TITULAR_INDISCUTIBLE: 4, ROTACION: 3, RECAMBIO: 2, RESERVA: 1 };
  const diff = mapOrd[rolPrometido] - mapOrd[rolIdeal];
  if (rolIdeal === 'TITULAR_INDISCUTIBLE' && rolPrometido === 'RESERVA') {
    return { ok: false, veredicto: 'RECHAZA', rolIdeal, scoreDelta: -45, mediaTitularPuesto: mediaTit };
  }
  if (diff <= -2) {
    return jugador.edad >= 33 && afectoClub >= 30 && rolPrometido !== 'RESERVA'
      ? { ok: true, veredicto: 'CONTRAOFERTA', rolIdeal, scoreDelta: -12, mediaTitularPuesto: mediaTit }
      : { ok: false, veredicto: 'RECHAZA', rolIdeal, scoreDelta: -32, mediaTitularPuesto: mediaTit };
  }
  if (diff === -1) {
    return { ok: true, veredicto: 'CONTRAOFERTA', rolIdeal, scoreDelta: -14, mediaTitularPuesto: mediaTit };
  }
  return { ok: true, veredicto: 'ACEPTA', rolIdeal, scoreDelta: diff === 0 ? 8 : 12, mediaTitularPuesto: mediaTit };
}

export function obtenerExigenciasIncentivosContrato(params: {
  posicion: 'POR' | 'DEF' | 'MED' | 'DEL';
  personalidad: PersonalidadClave;
  media: number;
  mediaPromedioPlantel: number;
  proyecto: ProyectoDeportivoClub;
  origenEsSuperior?: boolean;
}) {
  const esAtacanteOArquero = params.posicion === 'DEL' || params.posicion === 'POR';
  const esAmbOComp = params.personalidad === 'AMBICIOSO' || params.personalidad === 'COMPETITIVO';
  const esGanador = params.personalidad === 'LIDER_NATO' || esAmbOComp || params.media >= 74;
  return {
    exigeBonoGolValla: esAtacanteOArquero && esAmbOComp && (params.media >= params.mediaPromedioPlantel + 2 || params.media >= 74),
    etiquetaBonoGolValla: params.posicion === 'POR' ? 'Bono por valla invicta' : 'Bono por gol',
    exigePremioTituloAscenso: esGanador || params.proyecto.peleandoArriba,
    exigePremioInternacional: params.proyecto.disputaCopaInternacional,
    exigeClausulaDescenso: params.media >= params.proyecto.mediaCategoria + 4 || Boolean(params.origenEsSuperior),
  };
}

export interface OpinionAficionDesglose {
  total: number;
  etiqueta: string;
  bonus_presencia_semana?: number;
  rubros: Array<{
    clave: 'estilo' | 'entradas' | 'idolos' | 'clasicos' | 'juveniles' | 'presencia';
    titulo: string;
    puntaje: number;
    detalle: string;
  }>;
}

export type LlamadoDTSector = 'CERRAR_IZQ' | 'CERRAR_DER' | 'POBLAR_MEDIO';
export type LlamadoDTPlan = 'PRESION_ALTA' | 'CONTRAATAQUE' | 'POSESION_CORTA';
export type LlamadoDTTono = 'MOTIVAR' | 'CALMAR' | 'PEDIR_LLEGADA';

export interface LlamadoDTRegistro {
  min: number;
  ventana: 1 | 2;
  sector: LlamadoDTSector;
  plan: LlamadoDTPlan;
  tono: LlamadoDTTono;
  cambio?: { sale: string; entra: string; sale_id?: string; entra_id?: string } | null;
  resumen_corto: string;
  texto?: string;
}

export interface PresenciaDiariaEstado {
  ultima_fecha_ar?: string | null;
  semana_ar: string;
  presente_hoy?: boolean;
  dias_semana: number;
  bonus_confianza_semana: number;
  bonus_aficion_semana: number;
  total_dias: number;
  ultimo_ingreso_en?: string | null;
}

export interface PrimeraBFederalEstado {
  temporada: number;
  modo: 'LIVIANA' | 'ACTIVA';
  campeon_nombre?: string | null;
  ascensos?: string[];
  descensos?: string[];
  tabla?: Array<{
    club_id?: string;
    nombre: string;
    ciudad?: string;
    pj: number;
    pg: number;
    pe: number;
    pp: number;
    gf: number;
    gc: number;
    puntos: number;
  }>;
  top_goleadores?: Array<{ nombre: string; club_nombre: string; goles: number }>;
  top_asistencias?: Array<{ nombre: string; club_nombre: string; asistencias: number }>;
}

export interface ResumenCesionJugador {
  destino_tipo: 'EQUIVALENTE' | 'PRIMERA_B_FEDERAL' | 'EXTRANJERA_SUPERIOR' | 'EXTRANJERA_FLEXIBLE';
  club_destino_nombre?: string | null;
  club_origen_id?: string | null;
  pj: number;
  minutos: number;
  goles: number;
  asistencias: number;
  nota_media: number;
  multiplicador_ultimo?: number;
  factor_confianza?: number;
  liga_chica?: boolean;
}

export interface CierreCompeticionResumenHumano {
  club_id: string;
  club_nombre: string;
  puesto: number;
  instancia: string;
  pj: number;
  pg: number;
  pe: number;
  pp: number;
  gf: number;
  gc: number;
  xg_total: number;
  goleador_club: string;
  premio_cobrado: number;
  delta_socios: number;
  delta_moral: number;
  tono: 'CAMPEON' | 'ASCENSO' | 'SUPERADO' | 'EQUILIBRADO' | 'CARGADA';
  mensaje: string;
}

export interface CierreCompeticionActa {
  id_cierre: string;
  competicion_id: string;
  competicion_nombre: string;
  temporada: number;
  campeon_id: string | null;
  campeon_nombre: string;
  subcampeon_id: string | null;
  subcampeon_nombre: string;
  mvp?: MvpPartido | null;
  resumen_humanos: CierreCompeticionResumenHumano[];
  creado_en: string;
}

export interface CierreDueloActa {
  id_cierre: string;
  partido_id: string;
  competicion_id?: string | null;
  competicion_nombre: string;
  temporada: number;
  jornada: number;
  fase: string;
  local_id: string;
  local_nombre: string;
  local_colores?: unknown;
  local_escudo?: string | null;
  visitante_id: string;
  visitante_nombre: string;
  visitante_colores?: unknown;
  visitante_escudo?: string | null;
  goles_local: number;
  goles_visitante: number;
  penales_local?: number | null;
  penales_visitante?: number | null;
  xg_local: number;
  xg_visitante: number;
  mvp?: MvpPartido | null;
  es_clasico: boolean;
  rivalidad_etiqueta?: string;
  ganador_id?: string | null;
  llamados_dt?: Record<string, LlamadoDTRegistro[]> | null;
  frase_ganador: string;
  frase_perdedor: string;
  frase_empate: string;
  creado_en: string;
}

export interface PresenciaUsuarioSala {
  club_id: string;
  club_nombre: string;
  online: boolean;
  listo: boolean;
  modo_auto?: boolean;
  sin_partido_hoy?: boolean;
}

export interface CalendarioHibridoEstado {
  dia_semana_idx: number;
  fecha_virtual_iso: string;
  semana_virtual: number;
  intervalo_min: number;
  proximo_tick_en: string;
  pausado_inactividad?: boolean;
  horas_inactividad_max?: number;
  ultima_actividad_humana?: string;
  en_pausa_nocturna?: boolean;
  redistribuido?: boolean;
  redistribuido_en_dia?: string | null;
  tipo_dia?: 'COPA' | 'LIGA' | 'ENTRENO';
  jornada_dia?: number | null;
  partidos_hoy_count?: number;
  etapa_actual?: string | null;
  ultima_liga_semana?: number;
  ultima_liga_jornada?: number;
  dia_objetivo_liga?: DiaObjetivoLiga;
  dia_objetivo_liga_idx?: 5 | 6;
}

export interface TransmisionVivoConfig {
  id?: string;
  activa: boolean;
  es_pretemporada: boolean;
  es_mini_pretemporada?: boolean;
  max_jornadas?: number;
  sponsor_nombre?: string | null;
  temporada: number;
  jornada: number;
  minuto?: number;
  minuto_inicial?: number;
  inicio_ms: number;
  iniciada_en_ms?: number;
  duracion_ms: number;
  partido_ids?: string[];
  marcadores?: Array<{
    id: string;
    local_id?: string | null;
    visitante_id?: string | null;
    local_nombre?: string | null;
    visitante_nombre?: string | null;
    goles_local?: number;
    goles_visitante?: number;
    jugado?: boolean;
    es_humano?: boolean;
  }>;
  pretemporada_partidos?: Array<{ id: string }>;
}

export interface CompromisoCalendarioUnificado {
  id: string;
  fecha_virtual: string;
  hora_real_ar: string;
  tipo: 'COPA' | 'LIGA' | 'PRETEMPORADA';
  comp_nombre: string;
  jornada: number;
  rival_nombre: string;
  condicion: string;
  estado: 'PENDIENTE' | 'EN_VIVO' | 'FINAL';
  marcador?: string | null;
}

export interface ResumenInicioDatos {
  club_id?: string | null;
  club_nombre?: string | null;
  sala_codigo?: string | null;
  club_escudo_url?: string | null;
  club_escudo_base64?: string | null;
  club_colores?: unknown;
  temporada_actual?: number | null;
  jornada_actual?: number | null;
  proximo_jornada?: number | null;
  jornada_corte_tabla?: number | null;
  proximo_partido?: ResumenInicioPartido | null;
  rivales?: string[] | null;
  tabla_resumida?: ResumenInicioFilaTabla[] | null;
  estadio_vivo?: ResumenInicioEstadioVivo | null;
  xg_ultimo_partido?: ResumenXgPartido | null;
  horario_pactado?: string | null;
  calendario?: CalendarioHibridoEstado | null;
  mi_calendario?: CompromisoCalendarioUnificado[] | null;
  presencia_diaria?: PresenciaDiariaEstado | null;
  vivo_actual?: TransmisionVivoConfig | null;
  transmision_vivo?: TransmisionVivoConfig | null;
  avanzando_lock_hasta?: string | null;
  asistencia_sala?: { listos?: number | null; total?: number | null } | null;
  presencia_usuarios?: PresenciaUsuarioSala[] | null;
  cierres_competiciones?: CierreCompeticionActa[] | null;
  cierres_duelos?: CierreDueloActa[] | null;
  afiliados_cupos?: { filiales_max: 3; mecenas_max: 2 } | null;
  pretemporada?: ResumenInicioPretemporada | null;
  patrocinio?: PatrocinioClub | null;
  correos_vestuario?: CorreoVestuarioDT[] | null;
  opinion_aficion?: OpinionAficionDesglose | null;
  publicados_mercado?: PublicacionMercadoItem[] | null;
  parte_medico_riesgo?: ParteMedicoJugador[] | null;
  afiliados?: AfiliadosClubEstructura | null;
  primera_b_federal_estado?: PrimeraBFederalEstado | null;
  resumen_cesion?: ResumenCesionJugador | null;
  bloque_semanal_dt?: BloqueSemanalDTClave | null;
  mapa_calor_vivo?: MapaCalorVivo | null;
  temporadas_en_cargo?: number | null;
  dias_residencia_extranjera?: number | null;
  doble_nacionalidad?: boolean | null;
  promedios_tabla?: PromedioClubRegistro[] | null;
  estadisticas_torneo?: EstadisticaTorneoJugador[] | null;
  partidos?: Array<Record<string, unknown>> | null;
  jugadores?: Array<Record<string, unknown>> | null;
  participantes?: Array<Record<string, unknown>> | null;
  clubes?: Array<Record<string, unknown>> | null;
  plantel_lista?: JugadorPlantelResumen[] | null;
  traspasos_pendientes?: TraspasoPendienteResumen[] | null;
  prestamos_salientes?: PrestamoSalienteResumen[] | null;
  pujas_lista?: Array<{
    id: string;
    jugador_id?: string | null;
    jugador_nombre?: string | null;
    club_origen_id?: string | null;
    club_ofertante_id?: string | null;
    monto_oferta?: number | null;
    contraoferta_monto?: number | null;
    estado?: string | null;
    tipo_objetivo?: string | null;
    mensaje?: string | null;
  }> | null;
  mercado_lista?: Array<{
    id: string;
    nombre: string;
    club_nombre?: string;
    pais?: string;
    posicion: 'POR' | 'DEF' | 'MED' | 'DEL';
    edad: number;
    media: number;
    valor?: number;
    club_id?: string | null;
    club_origen?: string | null;
    cedido_desde?: string | null;
    porcentaje_pase?: number | null;
    copropiedad?: CopropiedadJugadorInfo | null;
  }> | null;
  noticias?: ResumenInicioEvento[] | null;
  eventos?: ResumenInicioEvento[] | null;
  tactica?: string | null;
  dt_plan_cambios?: PlanCambiosDTConfig | string | null;
  simulando_fecha?: boolean | null;
  simulando_progreso?: {
    actual: number;
    total: number;
    resultados?: Array<{ local: string; gl: number; gv: number; visitante: string }>;
  } | null;
  config_competiciones?: {
    alineacion_sectores?: Record<string, Record<string, string>>;
    [key: string]: unknown;
  } | null;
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
  onGuardarAlineacionSectores?: (clubId: string, mapa: Record<string, string>) => void | Promise<void>;
  onGuardarGrupoJugador?: (
    cambios: Array<{ id: string; titular: boolean; grupo_plantel: GrupoPlantelAtributo; orden_banco: number | null }>
  ) => void | Promise<void>;
  onGuardarPlanCambiosDt?: (plan: PlanCambiosDTConfig) => void | Promise<void>;
}

export type LineaTacticaNombre = 'Arco' | 'Defensa' | 'Mediocampo' | 'Enganche / Extremos' | 'Ataque';

export interface SectorTacticoDef {
  slot: string;
  label: string;
  linea: LineaTacticaNombre;
  pos: 'POR' | 'DEF' | 'MED' | 'DEL';
  x: number;
  y: number;
}

export interface AfinidadSectorResultado {
  clave: 'NATURAL' | 'ADAPTADO' | 'FUERA';
  label: 'Natural' | 'Adaptado' | 'Fuera de puesto';
  penalizacion: number;
  badgeCls: string;
  dotColor: string;
}

export const ORDEN_LINEAS_TACTICA: LineaTacticaNombre[] = [
  'Arco',
  'Defensa',
  'Mediocampo',
  'Enganche / Extremos',
  'Ataque',
];

export const FORMACIONES_SECTORES: Record<string, SectorTacticoDef[]> = {
  '4-4-2': [
    { slot: 'ARQ', label: 'ARQ', linea: 'Arco', pos: 'POR', x: 50, y: 90 },
    { slot: 'LI', label: 'LI', linea: 'Defensa', pos: 'DEF', x: 16, y: 72 },
    { slot: 'DFC_IZQ', label: 'DFC Izq', linea: 'Defensa', pos: 'DEF', x: 38, y: 74 },
    { slot: 'DFC_DER', label: 'DFC Der', linea: 'Defensa', pos: 'DEF', x: 62, y: 74 },
    { slot: 'LD', label: 'LD', linea: 'Defensa', pos: 'DEF', x: 84, y: 72 },
    { slot: 'MI', label: 'MI', linea: 'Mediocampo', pos: 'MED', x: 16, y: 46 },
    { slot: 'MC_IZQ', label: 'MC Izq', linea: 'Mediocampo', pos: 'MED', x: 39, y: 50 },
    { slot: 'MC_DER', label: 'MC Der', linea: 'Mediocampo', pos: 'MED', x: 61, y: 50 },
    { slot: 'MD', label: 'MD', linea: 'Mediocampo', pos: 'MED', x: 84, y: 46 },
    { slot: 'DC_IZQ', label: 'DC Izq', linea: 'Ataque', pos: 'DEL', x: 37, y: 20 },
    { slot: 'DC_DER', label: 'DC Der', linea: 'Ataque', pos: 'DEL', x: 63, y: 20 },
  ],
  '4-3-3': [
    { slot: 'ARQ', label: 'ARQ', linea: 'Arco', pos: 'POR', x: 50, y: 90 },
    { slot: 'LI', label: 'LI', linea: 'Defensa', pos: 'DEF', x: 16, y: 72 },
    { slot: 'DFC_IZQ', label: 'DFC Izq', linea: 'Defensa', pos: 'DEF', x: 38, y: 74 },
    { slot: 'DFC_DER', label: 'DFC Der', linea: 'Defensa', pos: 'DEF', x: 62, y: 74 },
    { slot: 'LD', label: 'LD', linea: 'Defensa', pos: 'DEF', x: 84, y: 72 },
    { slot: 'MC_IZQ', label: 'MC Izq', linea: 'Mediocampo', pos: 'MED', x: 26, y: 49 },
    { slot: 'MCD', label: 'MCD', linea: 'Mediocampo', pos: 'MED', x: 50, y: 53 },
    { slot: 'MC_DER', label: 'MC Der', linea: 'Mediocampo', pos: 'MED', x: 74, y: 49 },
    { slot: 'EI', label: 'EI', linea: 'Enganche / Extremos', pos: 'DEL', x: 20, y: 22 },
    { slot: 'ED', label: 'ED', linea: 'Enganche / Extremos', pos: 'DEL', x: 80, y: 22 },
    { slot: 'DC', label: 'DC', linea: 'Ataque', pos: 'DEL', x: 50, y: 17 },
  ],
  '4-2-3-1': [
    { slot: 'ARQ', label: 'ARQ', linea: 'Arco', pos: 'POR', x: 50, y: 90 },
    { slot: 'LI', label: 'LI', linea: 'Defensa', pos: 'DEF', x: 16, y: 73 },
    { slot: 'DFC_IZQ', label: 'DFC Izq', linea: 'Defensa', pos: 'DEF', x: 38, y: 75 },
    { slot: 'DFC_DER', label: 'DFC Der', linea: 'Defensa', pos: 'DEF', x: 62, y: 75 },
    { slot: 'LD', label: 'LD', linea: 'Defensa', pos: 'DEF', x: 84, y: 73 },
    { slot: 'MCD_IZQ', label: 'MCD Izq', linea: 'Mediocampo', pos: 'MED', x: 36, y: 55 },
    { slot: 'MCD_DER', label: 'MCD Der', linea: 'Mediocampo', pos: 'MED', x: 64, y: 55 },
    { slot: 'EI', label: 'EI', linea: 'Enganche / Extremos', pos: 'MED', x: 20, y: 36 },
    { slot: 'MCO', label: 'MCO', linea: 'Enganche / Extremos', pos: 'MED', x: 50, y: 36 },
    { slot: 'ED', label: 'ED', linea: 'Enganche / Extremos', pos: 'MED', x: 80, y: 36 },
    { slot: 'DC', label: 'DC', linea: 'Ataque', pos: 'DEL', x: 50, y: 16 },
  ],
  '3-5-2': [
    { slot: 'ARQ', label: 'ARQ', linea: 'Arco', pos: 'POR', x: 50, y: 90 },
    { slot: 'DFC_IZQ', label: 'DFC Izq', linea: 'Defensa', pos: 'DEF', x: 26, y: 74 },
    { slot: 'DFC', label: 'DFC Cen', linea: 'Defensa', pos: 'DEF', x: 50, y: 75 },
    { slot: 'DFC_DER', label: 'DFC Der', linea: 'Defensa', pos: 'DEF', x: 74, y: 74 },
    { slot: 'MI', label: 'MI', linea: 'Mediocampo', pos: 'MED', x: 13, y: 46 },
    { slot: 'MC_IZQ', label: 'MC Izq', linea: 'Mediocampo', pos: 'MED', x: 34, y: 53 },
    { slot: 'MC_DER', label: 'MC Der', linea: 'Mediocampo', pos: 'MED', x: 66, y: 53 },
    { slot: 'MD', label: 'MD', linea: 'Mediocampo', pos: 'MED', x: 87, y: 46 },
    { slot: 'MCO', label: 'MCO', linea: 'Enganche / Extremos', pos: 'MED', x: 50, y: 42 },
    { slot: 'DC_IZQ', label: 'DC Izq', linea: 'Ataque', pos: 'DEL', x: 37, y: 19 },
    { slot: 'DC_DER', label: 'DC Der', linea: 'Ataque', pos: 'DEL', x: 63, y: 19 },
  ],
  '5-3-2': [
    { slot: 'ARQ', label: 'ARQ', linea: 'Arco', pos: 'POR', x: 50, y: 90 },
    { slot: 'LI', label: 'LI', linea: 'Defensa', pos: 'DEF', x: 12, y: 69 },
    { slot: 'DFC_IZQ', label: 'DFC Izq', linea: 'Defensa', pos: 'DEF', x: 31, y: 75 },
    { slot: 'DFC', label: 'DFC Cen', linea: 'Defensa', pos: 'DEF', x: 50, y: 76 },
    { slot: 'DFC_DER', label: 'DFC Der', linea: 'Defensa', pos: 'DEF', x: 69, y: 75 },
    { slot: 'LD', label: 'LD', linea: 'Defensa', pos: 'DEF', x: 88, y: 69 },
    { slot: 'MC_IZQ', label: 'MC Izq', linea: 'Mediocampo', pos: 'MED', x: 28, y: 48 },
    { slot: 'MCD', label: 'MCD', linea: 'Mediocampo', pos: 'MED', x: 50, y: 51 },
    { slot: 'MC_DER', label: 'MC Der', linea: 'Mediocampo', pos: 'MED', x: 72, y: 48 },
    { slot: 'DC_IZQ', label: 'DC Izq', linea: 'Ataque', pos: 'DEL', x: 37, y: 20 },
    { slot: 'DC_DER', label: 'DC Der', linea: 'Ataque', pos: 'DEL', x: 63, y: 20 },
  ],
};

export function obtenerSectoresFormacion(formKey?: string | null): SectorTacticoDef[] {
  const base = FORMACIONES_SECTORES[formKey || '4-4-2'] || FORMACIONES_SECTORES['4-4-2'];
  return base.slice().sort((a, b) => ORDEN_LINEAS_TACTICA.indexOf(a.linea) - ORDEN_LINEAS_TACTICA.indexOf(b.linea));
}

export function evaluarAfinidadSector(
  jugador: { posicion?: string | null } | null | undefined,
  sector: SectorTacticoDef | null | undefined
): AfinidadSectorResultado {
  if (!jugador || !sector) {
    return {
      clave: 'NATURAL',
      label: 'Natural',
      penalizacion: 0,
      badgeCls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
      dotColor: '#34d399',
    };
  }
  const posJug = String(jugador.posicion || '').toUpperCase();
  const posSec = String(sector.pos || '').toUpperCase();
  const slotId = String(sector.slot || '').toUpperCase();
  if (posSec === 'POR' || posJug === 'POR') {
    if (posSec === posJug) {
      return {
        clave: 'NATURAL',
        label: 'Natural',
        penalizacion: 0,
        badgeCls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
        dotColor: '#34d399',
      };
    }
    return {
      clave: 'FUERA',
      label: 'Fuera de puesto',
      penalizacion: posSec === 'POR' ? 6.5 : 6.0,
      badgeCls: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
      dotColor: '#f87171',
    };
  }
  if (posJug === posSec) {
    return {
      clave: 'NATURAL',
      label: 'Natural',
      penalizacion: 0,
      badgeCls: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
      dotColor: '#34d399',
    };
  }
  const esExtremoOEnganche = slotId === 'EI' || slotId === 'ED' || slotId === 'MCO';
  const parMedDel = (posJug === 'MED' && posSec === 'DEL') || (posJug === 'DEL' && posSec === 'MED');
  if (esExtremoOEnganche && parMedDel) {
    return {
      clave: 'ADAPTADO',
      label: 'Adaptado',
      penalizacion: 0.5,
      badgeCls: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
      dotColor: '#38bdf8',
    };
  }
  const ordenLinea: Record<string, number> = { DEF: 1, MED: 2, DEL: 3 };
  const dist = Math.abs((ordenLinea[posJug] || 2) - (ordenLinea[posSec] || 2));
  if (dist === 1) {
    return {
      clave: 'ADAPTADO',
      label: 'Adaptado',
      penalizacion: 1.4,
      badgeCls: 'border-sky-500/35 bg-sky-500/15 text-sky-300',
      dotColor: '#38bdf8',
    };
  }
  return {
    clave: 'FUERA',
    label: 'Fuera de puesto',
    penalizacion: 3.4,
    badgeCls: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    dotColor: '#f87171',
  };
}

export function resolverAsignacionSectoresTitulares<T extends { id: string; posicion?: string | null }>(
  titulares: T[],
  formKey?: string | null,
  mapaGuardado: Record<string, string> = {}
): {
  sectores: SectorTacticoDef[];
  porSlot: Record<string, T>;
  porJugador: Record<string, string>;
  mapaNormalizado: Record<string, string>;
} {
  const sectores = obtenerSectoresFormacion(formKey);
  const validSlots = new Set(sectores.map((s) => s.slot));
  const titLista = Array.isArray(titulares) ? titulares.slice(0, 11) : [];
  const porSlot: Record<string, T> = {};
  const porJugador: Record<string, string> = {};
  const usados = new Set<string>();

  for (const j of titLista) {
    const slotGuardado = mapaGuardado && mapaGuardado[j.id] ? String(mapaGuardado[j.id]) : '';
    if (slotGuardado && validSlots.has(slotGuardado) && !porSlot[slotGuardado]) {
      porSlot[slotGuardado] = j;
      porJugador[j.id] = slotGuardado;
      usados.add(j.id);
    }
  }
  const libres = titLista.filter((j) => !usados.has(j.id));
  for (const sec of sectores) {
    if (porSlot[sec.slot]) continue;
    const idxMatch = libres.findIndex((j) => j.posicion === sec.pos);
    if (idxMatch !== -1) {
      const jug = libres.splice(idxMatch, 1)[0];
      porSlot[sec.slot] = jug;
      porJugador[jug.id] = sec.slot;
      usados.add(jug.id);
    }
  }
  for (const sec of sectores) {
    if (porSlot[sec.slot]) continue;
    if (libres.length === 0) break;
    const jug = libres.shift()!;
    porSlot[sec.slot] = jug;
    porJugador[jug.id] = sec.slot;
    usados.add(jug.id);
  }
  const mapaNormalizado: Record<string, string> = {};
  for (const j of titLista) {
    if (porJugador[j.id]) mapaNormalizado[j.id] = porJugador[j.id];
  }
  return { sectores, porSlot, porJugador, mapaNormalizado };
}

interface ErrorBoundaryProps {
  children: ReactNode;
  onReload?: () => void;
  fallbackTitle?: string;
  buttonLabel?: string;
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
            {this.props.fallbackTitle || 'No se pudo cargar esta vista con los datos actuales'}
          </h2>
          <p className="text-xs font-mono text-rose-200 bg-black/30 rounded-xl p-3 border border-rose-500/20 break-words">
            {this.state.errorMessage || 'Error desconocido'}
          </p>
          <button
            type="button"
            onClick={this.handleRecargar}
            className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
          >
            {this.props.buttonLabel || 'Recargar datos'}
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

export function crearClaveIdempotenciaOferta(
  clubOferenteId: string,
  jugadorId: string,
  tipoOperacion: string,
  jornadaActual: number
): string {
  return `${String(clubOferenteId || 'club')}_${String(jugadorId || 'jug')}_${String(tipoOperacion || 'OFERTA').toUpperCase()}_${Number(jornadaActual || 1)}`;
}

export interface SupabaseUpdateQueryResult {
  data?: Record<string, unknown> | null;
  error?: { message?: string; code?: string } | null;
}

export interface PartidoVivoItem {
  id: string | number;
  local_id?: string | number | null;
  visitante_id?: string | number | null;
  local_nombre?: string | null;
  visitante_nombre?: string | null;
  local?: string | null;
  visitante?: string | null;
  local_es_humano?: boolean;
  visitante_es_humano?: boolean;
}

export interface VivoEnPantallaEstado {
  id: string;
  activa: boolean;
  es_pretemporada: boolean;
  temporada: number;
  jornada: number;
  minuto: number;
  inicio_ms: number;
  iniciada_en_ms: number;
  duracion_ms: number;
  partido_ids: string[];
  partidos: PartidoVivoItem[];
  indiceActivo: number;
  cerradoPorUsuario: boolean;
}

export function seleccionarIndicePartidoVivo(
  partidos: PartidoVivoItem[],
  miClubId?: string | number | null,
  miClubNombre?: string | null,
  clubesHumanosIds?: Set<string>,
  clubesHumanosNombres?: Set<string>
): number {
  const lista = Array.isArray(partidos) ? partidos.filter(Boolean) : [];
  if (lista.length === 0) return 0;
  const miIdStr = miClubId !== null && miClubId !== undefined ? String(miClubId) : '';
  const miNom = String(miClubNombre || '').trim().toLowerCase();

  // 1. Coincidencia normalizada por ID (String)
  if (miIdStr) {
    const byId = lista.findIndex(
      (m) => String(m?.local_id ?? '') === miIdStr || String(m?.visitante_id ?? '') === miIdStr
    );
    if (byId >= 0) return byId;
  }

  // 2. Fallback por nombre normalizado del club
  if (miNom) {
    const byName = lista.findIndex(
      (m) =>
        String(m?.local_nombre || m?.local || '').trim().toLowerCase() === miNom ||
        String(m?.visitante_nombre || m?.visitante || '').trim().toLowerCase() === miNom
    );
    if (byName >= 0) return byName;
  }

  // 3. Fallback si quedó libre o no jugó (ej. Copa): priorizar cruce entre clubes humanos
  const byHumanClash = lista.findIndex((m) => {
    const locNom = String(m?.local_nombre || m?.local || '').trim().toLowerCase();
    const visNom = String(m?.visitante_nombre || m?.visitante || '').trim().toLowerCase();
    const locH =
      Boolean(m?.local_es_humano) ||
      Boolean(clubesHumanosIds?.has(String(m?.local_id ?? ''))) ||
      Boolean(clubesHumanosNombres?.has(locNom));
    const visH =
      Boolean(m?.visitante_es_humano) ||
      Boolean(clubesHumanosIds?.has(String(m?.visitante_id ?? ''))) ||
      Boolean(clubesHumanosNombres?.has(visNom));
    return locH && visH;
  });
  if (byHumanClash >= 0) return byHumanClash;

  // 4. Fallback obligatorio: partido principal de la fecha
  return 0;
}

export const SALAS_LOCK_TTL_MS = 20000;
export const SALAS_RETRY_COOLDOWN_MS = 10000;
export const MAX_ULTIMOS_EVENTOS_CFG = 25;
export const MAX_IDEMPOTENCIA_OFERTAS_CFG = 40;
export const MAX_LESIONES_POR_JUGADOR_CFG = 3;

export function esLockAvanceExpirado(lockIso?: string | null, ahoraMs = Date.now()): boolean {
  if (!lockIso) return false;
  const ts = Date.parse(lockIso);
  if (!Number.isFinite(ts)) return true;
  if (ahoraMs >= ts) return true;
  return ts - ahoraMs > SALAS_LOCK_TTL_MS;
}

export function esErrorTimeoutO500Salas(err: unknown): boolean {
  if (!err) return false;
  const rec = typeof err === 'object' ? (err as Record<string, unknown>) : {};
  const status = Number(rec.status ?? rec.statusCode ?? 0);
  const code = String(rec.code ?? '').toUpperCase();
  const msg = String(rec.message ?? rec.details ?? err ?? '').toLowerCase();
  return (
    status >= 500 ||
    code === '57014' ||
    code === '500' ||
    msg.includes('timeout') ||
    msg.includes('57014') ||
    msg.includes('internal server error') ||
    msg.includes('statement timeout') ||
    msg.includes('failed to fetch')
  );
}

export function construirTransmisionVivoLiviana(
  tvRaw: unknown,
  clubesHumanosIds?: ReadonlySet<string> | string[] | null
): TransmisionVivoConfig | null {
  if (!tvRaw || typeof tvRaw !== 'object') return null;
  const tv = tvRaw as Record<string, unknown>;
  const humSet =
    clubesHumanosIds instanceof Set
      ? clubesHumanosIds
      : Array.isArray(clubesHumanosIds)
      ? new Set(clubesHumanosIds.map(String))
      : null;

  const esHumano = (p: Record<string, unknown>): boolean => {
    if (p.es_humano === true || p.es_humano_local === true || p.es_humano_visitante === true) return true;
    if (!humSet || humSet.size === 0) return true;
    const loc = String(p.local_id ?? p.club_local_id ?? '');
    const vis = String(p.visitante_id ?? p.club_visitante_id ?? '');
    return (Boolean(loc) && humSet.has(loc)) || (Boolean(vis) && humSet.has(vis));
  };

  const listaRaw = Array.isArray(tv.pretemporada_partidos)
    ? tv.pretemporada_partidos
    : Array.isArray(tv.partidos)
    ? tv.partidos
    : Array.isArray(tv.marcadores)
    ? tv.marcadores
    : [];

  const marcadores = listaRaw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object') && esHumano(item as Record<string, unknown>))
    .slice(0, 12)
    .map((p) => ({
      id: String(p.id ?? ''),
      local_id: (p.local_id ?? p.club_local_id ?? null) as string | null,
      visitante_id: (p.visitante_id ?? p.club_visitante_id ?? null) as string | null,
      local_nombre: (p.local_nombre ?? null) as string | null,
      visitante_nombre: (p.visitante_nombre ?? null) as string | null,
      goles_local: Number(p.goles_local ?? 0),
      goles_visitante: Number(p.goles_visitante ?? 0),
      jugado: Boolean(p.jugado),
      es_humano: true,
    }));

  const partidoIds =
    marcadores.length > 0
      ? marcadores.map((m) => m.id).filter(Boolean)
      : Array.isArray(tv.partido_ids)
      ? tv.partido_ids.map(String).filter(Boolean).slice(0, 12)
      : [];

  const out: TransmisionVivoConfig = {
    id: String(tv.id ?? ''),
    activa: tv.activa !== false,
    es_pretemporada: Boolean(tv.es_pretemporada),
    ...(tv.es_mini_pretemporada ? { es_mini_pretemporada: true } : {}),
    temporada: Number(tv.temporada ?? 1),
    jornada: Number(tv.jornada ?? 1),
    ...(tv.sponsor_nombre ? { sponsor_nombre: String(tv.sponsor_nombre).slice(0, 60) } : {}),
    minuto: Number(tv.minuto ?? tv.minuto_inicial ?? 0),
    minuto_inicial: Number(tv.minuto_inicial ?? 0),
    inicio_ms: Number(tv.inicio_ms ?? tv.iniciada_en_ms ?? 0),
    iniciada_en_ms: Number(tv.iniciada_en_ms ?? tv.inicio_ms ?? 0),
    duracion_ms: Math.max(0, Number(tv.duracion_ms ?? 90000)),
    partido_ids: partidoIds,
    marcadores,
  };
  if (out.es_pretemporada && marcadores.length > 0) {
    out.pretemporada_partidos = marcadores;
  }
  return out;
}

export type TuplaRecordHistorico = [string, number];
export type TuplaHistorialPrimera = [string, number, number, number];
export type TuplaHistorialCarrera = [number, string, number, number, number];

export interface PodioArgentinoCompacto {
  temporada: number;
  competicion: string;
  campeon: string;
  subcampeon: string;
  tercero: string;
  goleador: string;
  mvp: string;
}

export interface RecordCortoSalonFama {
  valor: number;
  detalle: string;
}

export interface PalmaresCompeticionEntrada {
  temporada: number;
  campeon_nombre: string;
  campeon_escudo: string;
  subcampeon_nombre: string;
  subcampeon_escudo: string;
}

export interface SalonFamaCompacto {
  version: 2;
  podios_argentinos: PodioArgentinoCompacto[];
  por_competicion?: Record<string, PalmaresCompeticionEntrada[]>;
  historial_puntos_primera: Record<string, TuplaHistorialPrimera[]>;
  records_historicos: {
    goles: TuplaRecordHistorico[];
    asistencias: TuplaRecordHistorico[];
    presencias: TuplaRecordHistorico[];
  };
  records_competicion: {
    max_goles_partido: RecordCortoSalonFama | null;
    max_goleada: RecordCortoSalonFama | null;
    max_puntos_temp: RecordCortoSalonFama | null;
    max_goleador_temp: RecordCortoSalonFama | null;
  };
}

export function normalizarPorCompeticionSalonFamaTs(
  rawPorComp: unknown
): Record<string, PalmaresCompeticionEntrada[]> {
  const out: Record<string, PalmaresCompeticionEntrada[]> = {};
  if (!rawPorComp || typeof rawPorComp !== 'object') return out;
  for (const [compIdRaw, arr] of Object.entries(rawPorComp as Record<string, unknown>)) {
    const compId = String(compIdRaw || '').trim();
    if (!compId || !Array.isArray(arr)) continue;
    const porTemp = new Map<number, PalmaresCompeticionEntrada>();
    for (const item of arr) {
      if (!item || typeof item !== 'object') continue;
      const e = item as Record<string, unknown>;
      const temporada = Math.max(1, Math.round(Number(e.temporada || 0)));
      const campeon_nombre = String(e.campeon_nombre || e.campeon || '').trim();
      const subcampeon_nombre = String(e.subcampeon_nombre || e.subcampeon || '').trim();
      if (!temporada || (!campeon_nombre && !subcampeon_nombre)) continue;
      const limpiarEscudo = (v: unknown): string => {
        const s = String(v || '').trim();
        return s && !s.startsWith('data:') ? s.slice(0, 320) : '';
      };
      porTemp.set(temporada, {
        temporada,
        campeon_nombre,
        campeon_escudo: limpiarEscudo(e.campeon_escudo),
        subcampeon_nombre,
        subcampeon_escudo: limpiarEscudo(e.subcampeon_escudo),
      });
    }
    if (porTemp.size > 0) {
      out[compId] = Array.from(porTemp.values()).sort((a, b) => b.temporada - a.temporada);
    }
  }
  return out;
}

const MAX_RECORDS_HISTORICOS_TOP = 10;
const MAX_PODIOS_ARGENTINOS_SF = 120;

export function compactarTop10TuplasRecord(lista: unknown): TuplaRecordHistorico[] {
  const mapa = new Map<string, TuplaRecordHistorico>();
  if (Array.isArray(lista)) {
    for (const item of lista) {
      let nombre = '';
      let valor = 0;
      if (Array.isArray(item)) {
        nombre = String(item[0] ?? '').trim();
        valor = Math.max(0, Number(item[1] ?? 0));
      } else if (item && typeof item === 'object') {
        const o = item as Record<string, unknown>;
        nombre = String(o.nombre ?? o.jugador ?? '').trim();
        valor = Math.max(0, Number(o.valor ?? o.goles ?? o.asistencias ?? o.presencias ?? o.partidos ?? 0));
      }
      if (!nombre || !Number.isFinite(valor) || valor <= 0) continue;
      const k = nombre.toLowerCase();
      const prev = mapa.get(k);
      if (!prev || valor > prev[1]) {
        mapa.set(k, [nombre.slice(0, 60), Math.round(valor)]);
      }
    }
  }
  return Array.from(mapa.values())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, MAX_RECORDS_HISTORICOS_TOP);
}

export function normalizarPodioArgentino(raw: unknown): PodioArgentinoCompacto | null {
  if (!raw || typeof raw !== 'object') return null;
  const o = raw as Record<string, unknown>;
  const temporada = Number(o.temporada ?? 0);
  const competicion = String(o.competicion ?? o.comp ?? '').trim().slice(0, 64);
  if (!temporada || !competicion) return null;
  let goleador = '';
  if (o.goleador && typeof o.goleador === 'object') {
    const g = o.goleador as Record<string, unknown>;
    const gNom = String(g.nombre ?? '').trim();
    const gCnt = Number(g.goles ?? g.valor ?? 0);
    goleador = gNom ? (gCnt > 0 ? `${gNom} (${gCnt})` : gNom) : '';
  } else {
    goleador = String(o.goleador ?? '').trim().slice(0, 72);
  }
  let mvp = '';
  if (o.mvp && typeof o.mvp === 'object') {
    mvp = String((o.mvp as Record<string, unknown>).nombre ?? '').trim().slice(0, 64);
  } else {
    mvp = String(o.mvp ?? '').trim().slice(0, 64);
  }
  return {
    temporada,
    competicion,
    campeon: String(o.campeon ?? o.club ?? '').trim().slice(0, 64),
    subcampeon: String(o.subcampeon ?? '').trim().slice(0, 64),
    tercero: String(o.tercero ?? '').trim().slice(0, 64),
    goleador,
    mvp,
  };
}

export function deduplicarPodiosArgentinos(lista: unknown[]): PodioArgentinoCompacto[] {
  const porClave = new Map<string, PodioArgentinoCompacto>();
  for (const raw of lista) {
    const p = normalizarPodioArgentino(raw);
    if (!p) continue;
    const clave = `${p.temporada}::${p.competicion.toLowerCase()}`;
    const prev = porClave.get(clave);
    if (!prev) {
      porClave.set(clave, p);
    } else {
      porClave.set(clave, {
        temporada: p.temporada,
        competicion: p.competicion,
        campeon: p.campeon || prev.campeon,
        subcampeon: p.subcampeon || prev.subcampeon,
        tercero: p.tercero || prev.tercero,
        goleador: p.goleador || prev.goleador,
        mvp: p.mvp || prev.mvp,
      });
    }
  }
  return Array.from(porClave.values())
    .sort((a, b) => b.temporada - a.temporada || a.competicion.localeCompare(b.competicion))
    .slice(0, MAX_PODIOS_ARGENTINOS_SF);
}

export function normalizarTuplasHistorialPrimera(rawMap: unknown): Record<string, TuplaHistorialPrimera[]> {
  const out: Record<string, TuplaHistorialPrimera[]> = {};
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return out;
  for (const [tempKey, arr] of Object.entries(rawMap as Record<string, unknown>)) {
    const tempNum = Number(tempKey);
    if (!Number.isFinite(tempNum) || tempNum <= 0 || !Array.isArray(arr)) continue;
    const porClub = new Map<string, TuplaHistorialPrimera>();
    for (const row of arr) {
      let nom = '';
      let pts = 0;
      let pj = 0;
      let dg = 0;
      if (Array.isArray(row)) {
        nom = String(row[0] ?? '').trim();
        pts = Number(row[1] ?? 0);
        pj = Number(row[2] ?? 0);
        dg = Number(row[3] ?? 0);
      } else if (row && typeof row === 'object') {
        const o = row as Record<string, unknown>;
        nom = String(o.nombre ?? o.club_nombre ?? o.club ?? '').trim();
        pts = Number(o.pts ?? o.puntos ?? 0);
        pj = Number(o.pj ?? 0);
        dg = Number(o.dg ?? (Number(o.gf ?? 0) - Number(o.gc ?? 0)));
      }
      if (!nom) continue;
      porClub.set(nom.toLowerCase(), [
        nom.slice(0, 56),
        Math.round(Number.isFinite(pts) ? pts : 0),
        Math.max(0, Math.round(Number.isFinite(pj) ? pj : 0)),
        Math.round(Number.isFinite(dg) ? dg : 0),
      ]);
    }
    if (porClub.size > 0) {
      out[String(Math.round(tempNum))] = Array.from(porClub.values()).sort(
        (a, b) => b[1] - a[1] || b[3] - a[3] || a[0].localeCompare(b[0])
      );
    }
  }
  return out;
}

export function calcularAcumuladoHistorialPrimera(
  histMap: unknown
): Array<{ nombre: string; pts: number; pj: number; dg: number; temporadas: number }> {
  const norm = normalizarTuplasHistorialPrimera(histMap);
  const acum = new Map<string, { nombre: string; pts: number; pj: number; dg: number; temporadas: number }>();
  for (const filas of Object.values(norm)) {
    for (const [nom, pts, pj, dg] of filas) {
      const k = nom.toLowerCase();
      const prev = acum.get(k) || { nombre: nom, pts: 0, pj: 0, dg: 0, temporadas: 0 };
      prev.pts += Number(pts || 0);
      prev.pj += Number(pj || 0);
      prev.dg += Number(dg || 0);
      prev.temporadas += 1;
      acum.set(k, prev);
    }
  }
  return Array.from(acum.values()).sort((a, b) => b.pts - a.pts || b.dg - a.dg || a.nombre.localeCompare(b.nombre));
}

export function normalizarYMigrarSalonFamaCompacto(rawSf: unknown): SalonFamaCompacto {
  const raw = rawSf && typeof rawSf === 'object' ? (rawSf as Record<string, unknown>) : {};
  const podiosSeed: unknown[] = Array.isArray(raw.podios_argentinos) ? [...raw.podios_argentinos] : [];
  const rawRec =
    raw.records_competicion && typeof raw.records_competicion === 'object'
      ? (raw.records_competicion as Record<string, unknown>)
      : {};
  if (Array.isArray(rawRec.campeones_historicos)) {
    for (const ch of rawRec.campeones_historicos) {
      if (!ch || typeof ch !== 'object') continue;
      const c = ch as Record<string, unknown>;
      podiosSeed.push({
        temporada: c.temporada,
        competicion: c.competicion,
        campeon: c.campeon ?? c.club ?? '',
        subcampeon: c.subcampeon ?? '',
        tercero: c.tercero ?? '',
        goleador: c.goleador ?? '',
        mvp: c.mvp ?? '',
      });
    }
  }
  if (Array.isArray(rawRec.mvps_historicos)) {
    for (const mv of rawRec.mvps_historicos) {
      if (!mv || typeof mv !== 'object') continue;
      const m = mv as Record<string, unknown>;
      podiosSeed.push({
        temporada: m.temporada,
        competicion: m.competicion,
        campeon: '',
        subcampeon: '',
        tercero: '',
        goleador: '',
        mvp: m.nombre ?? m.mvp ?? '',
      });
    }
  }

  const rawRecHist =
    raw.records_historicos && typeof raw.records_historicos === 'object'
      ? (raw.records_historicos as Record<string, unknown>)
      : {};
  const golesSeed: unknown[] = Array.isArray(rawRecHist.goles) ? [...rawRecHist.goles] : [];
  const asistSeed: unknown[] = Array.isArray(rawRecHist.asistencias) ? [...rawRecHist.asistencias] : [];
  const presSeed: unknown[] = Array.isArray(rawRecHist.presencias) ? [...rawRecHist.presencias] : [];
  if (raw.leyendas_club && typeof raw.leyendas_club === 'object') {
    const jugAcum = new Map<string, { nombre: string; g: number; a: number; p: number }>();
    for (const clubData of Object.values(raw.leyendas_club as Record<string, unknown>)) {
      if (!clubData || typeof clubData !== 'object') continue;
      const js = (clubData as Record<string, unknown>).jugadores;
      if (!js || typeof js !== 'object') continue;
      for (const [k, jRaw] of Object.entries(js as Record<string, unknown>)) {
        if (!jRaw || typeof jRaw !== 'object') continue;
        const jObj = jRaw as Record<string, unknown>;
        const nombre = String(jObj.nombre ?? '').trim();
        if (!nombre) continue;
        const key = String(jObj.id ?? nombre.toLowerCase() ?? k);
        const prev = jugAcum.get(key) || { nombre, g: 0, a: 0, p: 0 };
        prev.g += Math.max(0, Number(jObj.goles ?? 0));
        prev.a += Math.max(0, Number(jObj.asistencias ?? 0));
        prev.p += Math.max(0, Number(jObj.partidos ?? 0));
        jugAcum.set(key, prev);
      }
    }
    for (const acc of jugAcum.values()) {
      if (acc.g > 0) golesSeed.push([acc.nombre, acc.g]);
      if (acc.a > 0) asistSeed.push([acc.nombre, acc.a]);
      if (acc.p > 0) presSeed.push([acc.nombre, acc.p]);
    }
  }

  const limpiarRec = (rec: unknown): RecordCortoSalonFama | null => {
    if (!rec || typeof rec !== 'object') return null;
    const r = rec as Record<string, unknown>;
    const val = Number(r.valor ?? r.goles ?? r.puntos ?? r.dif ?? 0);
    const det = String(r.detalle ?? r.partido ?? r.club ?? r.jugador ?? '').trim().slice(0, 120);
    if (!det && !val) return null;
    return { valor: Number.isFinite(val) ? val : 0, detalle: det };
  };

  return {
    version: 2,
    podios_argentinos: deduplicarPodiosArgentinos(podiosSeed),
    por_competicion: normalizarPorCompeticionSalonFamaTs(raw.por_competicion),
    historial_puntos_primera: normalizarTuplasHistorialPrimera(raw.historial_puntos_primera),
    records_historicos: {
      goles: compactarTop10TuplasRecord(golesSeed),
      asistencias: compactarTop10TuplasRecord(asistSeed),
      presencias: compactarTop10TuplasRecord(presSeed),
    },
    records_competicion: {
      max_goles_partido: limpiarRec(rawRec.max_goles_partido),
      max_goleada: limpiarRec(rawRec.max_goleada),
      max_puntos_temp: limpiarRec(rawRec.max_puntos_temp),
      max_goleador_temp: limpiarRec(rawRec.max_goleador_temp),
    },
  };
}

function compactarPartidoCortoTs(pRaw: unknown): Record<string, unknown> | null {
  if (!pRaw || typeof pRaw !== 'object') return null;
  const p = pRaw as Record<string, unknown>;
  const out: Record<string, unknown> = {
    id: String(p.id ?? ''),
    ...(p.jornada != null ? { jornada: Number(p.jornada) } : {}),
    ...(p.fase ? { fase: String(p.fase).slice(0, 24) } : {}),
    ...(p.grupo ? { grupo: String(p.grupo).slice(0, 8) } : {}),
    local_id: p.local_id ?? p.club_local_id ?? null,
    visitante_id: p.visitante_id ?? p.club_visitante_id ?? null,
    local_nombre: String(p.local_nombre ?? p.local ?? '').slice(0, 48),
    visitante_nombre: String(p.visitante_nombre ?? p.visitante ?? '').slice(0, 48),
    goles_local: Number(p.goles_local ?? 0),
    goles_visitante: Number(p.goles_visitante ?? 0),
    jugado: Boolean(p.jugado),
  };
  if (p.penales_local != null) out.penales_local = Number(p.penales_local);
  if (p.penales_visitante != null) out.penales_visitante = Number(p.penales_visitante);
  if (p.marcador != null) out.marcador = String(p.marcador).slice(0, 20);
  return out;
}

export function compactarPretemporadaTorneos(rawMap: unknown): Record<string, Record<string, unknown>> {
  if (!rawMap || typeof rawMap !== 'object' || Array.isArray(rawMap)) return {};
  const limpiarTorneo = (tRaw: unknown): Record<string, unknown> | null => {
    if (!tRaw || typeof tRaw !== 'object') return null;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(tRaw as Record<string, unknown>)) {
      if (
        k === 'cronica' ||
        k === 'relatos' ||
        k === 'eventos' ||
        k === 'estadisticas_detalle' ||
        k === 'mapa_calor' ||
        k === 'planteles' ||
        k === 'jugadores'
      ) {
        continue;
      }
      if (k === 'partidos' && Array.isArray(v)) {
        out.partidos = v.map(compactarPartidoCortoTs).filter(Boolean);
      } else if (k === 'equipos' && Array.isArray(v)) {
        out.equipos = v.map((eqRaw) => {
          if (!eqRaw || typeof eqRaw !== 'object') return eqRaw;
          const eq = eqRaw as Record<string, unknown>;
          return {
            id: eq.id ?? null,
            nombre: String(eq.nombre ?? '').slice(0, 48),
            ...(eq.pais ? { pais: String(eq.pais).slice(0, 24) } : {}),
            ...(eq.es_humano != null ? { es_humano: Boolean(eq.es_humano) } : {}),
            ...(eq.grupo ? { grupo: String(eq.grupo).slice(0, 8) } : {}),
            ...(eq.pj != null ? { pj: Number(eq.pj) } : {}),
            ...(eq.pg != null ? { pg: Number(eq.pg) } : {}),
            ...(eq.pe != null ? { pe: Number(eq.pe) } : {}),
            ...(eq.pp != null ? { pp: Number(eq.pp) } : {}),
            ...(eq.gf != null ? { gf: Number(eq.gf) } : {}),
            ...(eq.gc != null ? { gc: Number(eq.gc) } : {}),
            ...(eq.pts != null ? { pts: Number(eq.pts) } : {}),
          };
        });
      } else if (k === 'llave' && v && typeof v === 'object') {
        const llaveLimpia: Record<string, unknown> = {};
        for (const [lk, lv] of Object.entries(v as Record<string, unknown>)) {
          if (lk === 'cronica' || lk === 'relatos') continue;
          llaveLimpia[lk] = Array.isArray(lv)
            ? lv.map((it) => (it && typeof it === 'object' ? compactarPartidoCortoTs(it) || it : it))
            : lv;
        }
        out.llave = llaveLimpia;
      } else {
        out[k] = v;
      }
    }
    return out;
  };
  const outMap: Record<string, Record<string, unknown>> = {};
  for (const [tempKey, mapaTemp] of Object.entries(rawMap as Record<string, unknown>)) {
    if (!mapaTemp || typeof mapaTemp !== 'object') continue;
    const tClean: Record<string, unknown> = {};
    for (const [tid, tObj] of Object.entries(mapaTemp as Record<string, unknown>)) {
      const c = limpiarTorneo(tObj);
      if (c) tClean[tid] = c;
    }
    outMap[tempKey] = tClean;
  }
  return outMap;
}

export function compactarUltimaFechaFifa(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const out: Record<string, unknown> = {
    temporada: Number(r.temporada ?? 1),
    jornada: Number(r.jornada ?? 1),
    ...(r.fecha ? { fecha: String(r.fecha).slice(0, 32) } : {}),
    totalConvocados: Number(r.totalConvocados ?? 0),
  };
  if (r.porClub && typeof r.porClub === 'object' && !Array.isArray(r.porClub)) {
    const porClubLimpio: Record<string, number> = {};
    for (const [cid, val] of Object.entries(r.porClub as Record<string, unknown>)) {
      if (typeof val === 'number') {
        porClubLimpio[cid] = Math.max(0, Math.round(val));
      } else if (Array.isArray(val)) {
        porClubLimpio[cid] = val.length;
      } else if (val && typeof val === 'object') {
        const vo = val as Record<string, unknown>;
        const cant = Number(vo.cantidad ?? vo.total ?? (Array.isArray(vo.jugadores) ? vo.jugadores.length : 0));
        if (cant > 0) porClubLimpio[cid] = Math.round(cant);
      }
    }
    out.porClub = porClubLimpio;
  }
  if (Array.isArray(r.marcadores)) {
    out.marcadores = r.marcadores.map(compactarPartidoCortoTs).filter(Boolean).slice(0, 24);
  } else if (Array.isArray(r.partidos)) {
    out.marcadores = r.partidos.map(compactarPartidoCortoTs).filter(Boolean).slice(0, 24);
  }
  return out;
}

export function normalizarHistorialCarreraJugador(j: Partial<JugadorPlantelResumen> | null | undefined): TuplaHistorialCarrera[] {
  const atr = j?.atributos && typeof j.atributos === 'object' ? (j.atributos as Record<string, unknown>) : null;
  const raw = Array.isArray(j?.historial_carrera)
    ? j.historial_carrera
    : Array.isArray(atr?.historial_carrera)
    ? (atr.historial_carrera as unknown[])
    : [];
  const porTemp = new Map<number, TuplaHistorialCarrera>();
  for (const row of raw) {
    if (Array.isArray(row)) {
      const temp = Number(row[0] ?? 0);
      if (!temp) continue;
      porTemp.set(temp, [
        temp,
        String(row[1] ?? 'Libre').trim().slice(0, 48),
        Math.max(0, Math.round(Number(row[2] ?? 0))),
        Math.max(0, Math.round(Number(row[3] ?? 0))),
        Math.max(0, Math.round(Number(row[4] ?? 0))),
      ]);
    } else if (row && typeof row === 'object') {
      const o = row as Record<string, unknown>;
      const temp = Number(o.temporada ?? o.temp ?? 0);
      if (!temp) continue;
      porTemp.set(temp, [
        temp,
        String(o.club ?? o.club_nombre ?? 'Libre').trim().slice(0, 48),
        Math.max(0, Math.round(Number(o.pj ?? o.partidos ?? 0))),
        Math.max(0, Math.round(Number(o.goles ?? o.g ?? 0))),
        Math.max(0, Math.round(Number(o.asistencias ?? o.asist ?? o.a ?? 0))),
      ]);
    }
  }
  return Array.from(porTemp.values()).sort((a, b) => a[0] - b[0]);
}

export function calcularTotalCarreraJugador(
  filas: TuplaHistorialCarrera[]
): { pj: number; goles: number; asistencias: number } {
  return filas.reduce(
    (acc, r) => ({
      pj: acc.pj + Number(r[2] || 0),
      goles: acc.goles + Number(r[3] || 0),
      asistencias: acc.asistencias + Number(r[4] || 0),
    }),
    { pj: 0, goles: 0, asistencias: 0 }
  );
}

export function compactarConfigCompeticiones(
  cfgRaw?: Record<string, unknown> | null,
  temporadaActual = 1,
  clubesHumanosIds?: ReadonlySet<string> | string[] | null
): Record<string, unknown> {
  if (!cfgRaw || typeof cfgRaw !== 'object') return {};
  const cfg: Record<string, unknown> = { ...cfgRaw };
  const tempAct = Number(temporadaActual || 1);

  if (Array.isArray(cfg.ultimos_eventos)) {
    cfg.ultimos_eventos = cfg.ultimos_eventos.slice(0, MAX_ULTIMOS_EVENTOS_CFG);
  }
  if (cfg.idempotencia_ofertas && typeof cfg.idempotencia_ofertas === 'object' && !Array.isArray(cfg.idempotencia_ofertas)) {
    const entries = Object.entries(cfg.idempotencia_ofertas as Record<string, unknown>);
    if (entries.length > MAX_IDEMPOTENCIA_OFERTAS_CFG) {
      cfg.idempotencia_ofertas = Object.fromEntries(entries.slice(-MAX_IDEMPOTENCIA_OFERTAS_CFG));
    }
  }
  if (
    cfg.historial_lesiones_jugadores &&
    typeof cfg.historial_lesiones_jugadores === 'object' &&
    !Array.isArray(cfg.historial_lesiones_jugadores)
  ) {
    const limpio: Record<string, unknown[]> = {};
    for (const [jid, lista] of Object.entries(cfg.historial_lesiones_jugadores as Record<string, unknown>)) {
      if (Array.isArray(lista) && lista.length > 0) {
        limpio[jid] = lista.slice(-MAX_LESIONES_POR_JUGADOR_CFG);
      }
    }
    cfg.historial_lesiones_jugadores = limpio;
  }
  if (Array.isArray(cfg.cierres_duelos)) {
    cfg.cierres_duelos = cfg.cierres_duelos
      .filter((d) => {
        if (!d || typeof d !== 'object') return false;
        const t = (d as Record<string, unknown>).temporada;
        return t == null || Number(t) === tempAct;
      })
      .slice(-40);
  }
  if (cfg.vivo_actual && typeof cfg.vivo_actual === 'object') {
    cfg.vivo_actual = construirTransmisionVivoLiviana(cfg.vivo_actual, clubesHumanosIds);
  }
  if (cfg.transmision_vivo && typeof cfg.transmision_vivo === 'object') {
    cfg.transmision_vivo = construirTransmisionVivoLiviana(cfg.transmision_vivo, clubesHumanosIds);
  }
  if (cfg.salon_fama && typeof cfg.salon_fama === 'object') {
    cfg.salon_fama = normalizarYMigrarSalonFamaCompacto(cfg.salon_fama);
  }
  if (cfg.pretemporada_torneos && typeof cfg.pretemporada_torneos === 'object') {
    cfg.pretemporada_torneos = compactarPretemporadaTorneos(cfg.pretemporada_torneos);
  }
  if (cfg.mini_pretemporada_torneos && typeof cfg.mini_pretemporada_torneos === 'object') {
    cfg.mini_pretemporada_torneos = compactarPretemporadaTorneos(cfg.mini_pretemporada_torneos);
  }
  if (cfg.ultima_fecha_fifa && typeof cfg.ultima_fecha_fifa === 'object') {
    cfg.ultima_fecha_fifa = compactarUltimaFechaFifa(cfg.ultima_fecha_fifa);
  }
  return cfg;
}

export const AUTO_REFRESH_MIN_INTERVAL_MS = 60000;
export const SALAS_SELECT_COMPLETO =
  'id,codigo,nombre,fase_estado,temporada_actual,jornada_actual,created_at,config_competiciones';
export const CLUBES_SELECT_MIN =
  'id,sala_id,nombre,liga_id,pais,es_humano,manager_token,user_id,manager_nombre,presupuesto,tactica,estilo_juego,entrenador,directiva_presidente,estadio,estadio_config,apodo_hinchada,patrocinio,opinion_aficion,listo_siguiente_jornada,reputacion,colores,color_primario,color_secundario,color_camiseta,camiseta_color_primario,camiseta_color_secundario,escudo_url,escudo_base64,codigo_externo,ciudad';
export const JUGADORES_SELECT_MIN =
  'id,sala_id,club_id,nombre,posicion,edad,media,potencial,valor,salario,anios_contrato,clausula_rescision,titular,en_mercado,retirado,dorsal,minutos_temporada,atributos,goles_temporada,asistencias_temporada,amarillas_temporada,rojas_temporada,goles,asistencias,amarillas,rojas,tarjetas_amarillas,tarjetas_rojas';
export const PARTIDOS_SELECT_MIN =
  'id,sala_id,competicion_id,temporada,jornada,fase,grupo,local_id,visitante_id,goles_local,goles_visitante,penales_local,penales_visitante,jugado,fecha_programada,resumen_estadisticas';

interface EntradaResumenNormalizada {
  key: string;
  nombre: string;
  clubId: string | null;
  goles: number;
  asistencias: number;
  amarillas: number;
  rojas: number;
  sumaVal: number;
  pjVal: number;
  pj: number;
  mvps: number;
}

export function obtenerEntradasResumenPartidoTs(resumen: unknown): Array<[string, unknown]> {
  if (!resumen || typeof resumen !== 'object') return [];
  if (Array.isArray(resumen)) {
    const out: Array<[string, unknown]> = [];
    for (const item of resumen) {
      if (Array.isArray(item) && item.length >= 2) {
        const kArr = String(item[0] ?? '');
        if (kArr === '_inc' || kArr === '_neutral') continue;
        out.push([kArr, item[1]]);
      } else if (item && typeof item === 'object') {
        const obj = item as Record<string, unknown>;
        out.push([String(obj.jugador_id ?? obj.jugadorId ?? obj.id ?? obj.nombre ?? ''), obj]);
      }
    }
    return out;
  }
  return Object.entries(resumen as Record<string, unknown>).filter(([k]) => k !== '_inc' && k !== '_neutral');
}

export function reconstruirCronicaDesdeIncTs(
  resumen: unknown,
  localId?: string,
  visitanteId?: string
): EventoCronicaPartido[] {
  if (!resumen || typeof resumen !== 'object' || Array.isArray(resumen)) return [];
  const rawInc = (resumen as Record<string, unknown>)._inc;
  if (!Array.isArray(rawInc) || rawInc.length === 0) return [];
  const out: EventoCronicaPartido[] = [];
  const locStr = String(localId ?? '');
  const visStr = String(visitanteId ?? '');
  for (const t of rawInc) {
    if (!Array.isArray(t) || t.length < 5) continue;
    const min = Math.max(0, Number(t[0] ?? 0));
    const tipoC = String(t[1] ?? '').toUpperCase();
    const clubId = String(t[2] ?? '');
    const jugNom = String(t[4] ?? 'Jugador');
    const det = t[5] != null ? String(t[5]) : '';
    const lado: 'L' | 'V' = clubId && visStr && clubId === visStr ? 'V' : clubId && locStr && clubId === locStr ? 'L' : 'L';
    if (tipoC === 'G') {
      const esPen = det.toLowerCase() === 'pen.';
      out.push({
        tipo: 'GOL',
        min,
        lado,
        jugador: jugNom,
        asistencia: esPen || !det ? undefined : det,
        ...(esPen ? { sub: 'PENAL' } : {}),
      });
    } else if (tipoC === 'TA') {
      out.push({ tipo: 'TARJETA', tarjeta: 'AMARILLA', min, lado, jugador: jugNom });
    } else if (tipoC === 'DA') {
      out.push({
        tipo: 'TARJETA',
        tarjeta: 'ROJA',
        sub: 'DOBLE_AMARILLA',
        min,
        lado,
        jugador: jugNom,
        motivo: '2ª amarilla (doble amonestación)',
      });
    } else if (tipoC === 'TR') {
      const fNum = Number(det);
      const fechasOk = Number.isFinite(fNum) && fNum >= 1 ? Math.round(fNum) : 0;
      out.push({
        tipo: 'TARJETA',
        tarjeta: 'ROJA',
        sub: 'ROJA_DIRECTA',
        min,
        lado,
        jugador: jugNom,
        motivo: fechasOk ? `Roja directa (${fechasOk} fecha${fechasOk > 1 ? 's' : ''})` : 'Roja directa',
      });
    } else if (tipoC === 'LES') {
      out.push({ tipo: 'LESION', min, lado, jugador: jugNom, motivo: det || 'Lesión en partido' });
    }
  }
  out.sort((a, b) => Number(a.min ?? 0) - Number(b.min ?? 0));
  return out;
}

export function parsearEntradaResumenPartidoTs(jugadorKey: string, fila: unknown): EntradaResumenNormalizada | null {
  if (fila == null) return null;
  if (Array.isArray(fila)) {
    const g = Number(fila[0] ?? 0);
    const a = Number(fila[1] ?? 0);
    const am = Number(fila[2] ?? 0);
    const ro = Number(fila[3] ?? 0);
    const val = Number(fila[4] ?? 0);
    const pjRaw = fila[5];
    const pjNum = pjRaw !== undefined && pjRaw !== null && pjRaw !== '' ? Number(pjRaw) : 1;
    const pjSafe = Number.isFinite(pjNum) && pjNum > 0 ? pjNum : 1;
    const nombre = fila[6] != null ? String(fila[6]).trim() : '';
    const clubId = fila[7] != null && fila[7] !== '' ? String(fila[7]) : null;
    const pjVal = val > 0 ? (pjRaw !== undefined && pjRaw !== null && Number(pjRaw) > 0 ? Number(pjRaw) : 1) : 0;
    const sumaVal = val > 0 ? (pjVal > 1 && val <= 10 ? val * pjVal : val) : 0;
    return {
      key: jugadorKey != null ? String(jugadorKey) : '',
      nombre,
      clubId,
      goles: Number.isFinite(g) ? g : 0,
      asistencias: Number.isFinite(a) ? a : 0,
      amarillas: Number.isFinite(am) ? am : 0,
      rojas: Number.isFinite(ro) ? ro : 0,
      sumaVal: Number.isFinite(sumaVal) ? sumaVal : 0,
      pjVal: Number.isFinite(pjVal) ? pjVal : 0,
      pj: pjSafe,
      mvps: 0,
    };
  }
  if (typeof fila === 'object') {
    const o = fila as Record<string, unknown>;
    const g = Number(o.goles ?? o.g ?? 0);
    const a = Number(o.asistencias ?? o.asist ?? o.a ?? 0);
    const am = Number(o.amarillas ?? o.tarjetas_amarillas ?? o.am ?? 0);
    const ro = Number(o.rojas ?? o.tarjetas_rojas ?? o.ro ?? 0);
    const pjRaw = o.pj ?? o.pj_val ?? o.pjVal ?? o.notasCount ?? o.notas_count;
    const pjNum = pjRaw !== undefined && pjRaw !== null && pjRaw !== '' ? Number(pjRaw) : 1;
    const pjSafe = Number.isFinite(pjNum) && pjNum > 0 ? pjNum : 1;
    const sumaRaw = o.suma_val ?? o.sumaVal ?? o.sumaNotas ?? o.suma_notas;
    const valRaw = o.valoracion ?? o.nota ?? o.promedio ?? o.promedioNota ?? o.avgNota;
    let pjVal = 0;
    let sumaVal = 0;
    if (sumaRaw !== undefined && sumaRaw !== null && Number(sumaRaw) > 0) {
      sumaVal = Number(sumaRaw);
      pjVal = pjRaw !== undefined && pjRaw !== null && Number(pjRaw) > 0 ? Number(pjRaw) : 1;
    } else if (valRaw !== undefined && valRaw !== null && Number(valRaw) > 0) {
      const v = Number(valRaw);
      pjVal = pjRaw !== undefined && pjRaw !== null && Number(pjRaw) > 0 ? Number(pjRaw) : 1;
      sumaVal = pjVal > 1 && v <= 10 ? v * pjVal : v;
    }
    const nombre = o.nombre ?? o.jugador ?? o.name ?? '';
    const clubId = o.club_id ?? o.clubId ?? null;
    const mvps = Number(o.mvps ?? o.mvp ?? 0);
    return {
      key: String(o.id ?? o.jugador_id ?? o.jugadorId ?? jugadorKey ?? ''),
      nombre: nombre != null ? String(nombre).trim() : '',
      clubId: clubId != null && clubId !== '' ? String(clubId) : null,
      goles: Number.isFinite(g) ? g : 0,
      asistencias: Number.isFinite(a) ? a : 0,
      amarillas: Number.isFinite(am) ? am : 0,
      rojas: Number.isFinite(ro) ? ro : 0,
      sumaVal: Number.isFinite(sumaVal) ? sumaVal : 0,
      pjVal: Number.isFinite(pjVal) ? pjVal : 0,
      pj: pjSafe,
      mvps: Number.isFinite(mvps) ? mvps : 0,
    };
  }
  return null;
}

export function enriquecerEstadisticaTorneoTs(r: EstadisticaTorneoJugador): EstadisticaTorneoJugador {
  const goles = Number(r.goles || 0);
  const asistencias = Number(r.asistencias || 0);
  const amarillas = Number(r.amarillas || 0);
  const rojas = Number(r.rojas || 0);
  const pjVal = Number(r.pjVal || 0);
  const sumaVal = Number(r.sumaVal || 0);
  const promBase = Number(r.promedioValoracion || 0);
  const promedioValoracion =
    pjVal > 0 ? Math.round((sumaVal / pjVal) * 100) / 100 : Math.round(promBase * 100) / 100;
  const puntajeMvp = Math.round(((goles * 3) + (asistencias * 2) + promedioValoracion) * 100) / 100;
  const pj = Math.max(Number(r.pj || 0), pjVal);
  return {
    ...r,
    pj,
    goles,
    asistencias,
    amarillas,
    rojas,
    sumaVal,
    pjVal,
    promedioValoracion,
    puntajeMvp,
    tarjetasPuntos: amarillas + rojas * 3,
    mvps: Number(r.mvps || 0),
  };
}

export function calcularEstadisticasCompeticionTs(params: {
  compId: string | null | undefined;
  temporada: number;
  partidos?: Array<Record<string, unknown>> | null;
  jugadores?: Array<Record<string, unknown>> | null;
  participantes?: Array<Record<string, unknown>> | null;
  clubes?: Array<Record<string, unknown>> | null;
  configCompeticiones?: Record<string, unknown> | null;
  estadisticasPrecalculadas?: EstadisticaTorneoJugador[] | null;
}): { rows: EstadisticaTorneoJugador[]; partidosConResumen: number } {
  const { compId, temporada, partidos, jugadores, participantes, clubes, configCompeticiones, estadisticasPrecalculadas } = params;
  const compStr = compId != null ? String(compId).trim() : '';
  const jugList = Array.isArray(jugadores) ? jugadores : [];
  const clubList = Array.isArray(clubes) ? clubes : [];
  const partList = Array.isArray(partidos) ? partidos : [];
  const inscrList = Array.isArray(participantes) ? participantes : [];

  const jugPorId = new Map<string, Record<string, unknown>>();
  for (const j of jugList) {
    if (j && j.id != null) jugPorId.set(String(j.id), j);
  }
  const clubPorId = new Map<string, Record<string, unknown>>();
  for (const c of clubList) {
    if (c && c.id != null) clubPorId.set(String(c.id), c);
  }

  const partidosComp = compStr
    ? partList.filter((p) => {
        if (!p || !p.jugado) return false;
        const pComp = String(p.competicion_id ?? '').trim();
        const pTemp = Number(p.temporada ?? temporada);
        return pComp === compStr && pTemp === Number(temporada);
      })
    : [];

  const jugMap = new Map<string, {
    id: string | null;
    nombre: string;
    clubId: string | null;
    clubNombre: string;
    pos: string;
    pj: number;
    goles: number;
    asistencias: number;
    amarillas: number;
    rojas: number;
    sumaVal: number;
    pjVal: number;
    mvps: number;
  }>();

  const obtenerRow = (id: unknown, nombre: unknown, clubId: unknown, pos: unknown = 'MED') => {
    const idStr = id != null && id !== '' ? String(id) : '';
    const jugReal = idStr ? jugPorId.get(idStr) : undefined;
    const nombreFinal = String(jugReal?.nombre ?? nombre ?? '').trim();
    const clubIdFinal = jugReal?.club_id != null
      ? String(jugReal.club_id)
      : (clubId != null && clubId !== '' ? String(clubId) : null);
    const clave = jugReal?.id != null
      ? String(jugReal.id)
      : (idStr || `${clubIdFinal || ''}|${nombreFinal.toLowerCase()}`);
    if (!clave || !nombreFinal) return null;
    if (!jugMap.has(clave)) {
      const clubObj = clubIdFinal ? clubPorId.get(clubIdFinal) : undefined;
      jugMap.set(clave, {
        id: jugReal?.id != null ? String(jugReal.id) : (idStr || null),
        nombre: nombreFinal,
        clubId: clubIdFinal,
        clubNombre: clubObj?.nombre != null ? String(clubObj.nombre) : '',
        pos: String(jugReal?.posicion ?? pos ?? 'MED'),
        pj: 0,
        goles: 0,
        asistencias: 0,
        amarillas: 0,
        rojas: 0,
        sumaVal: 0,
        pjVal: 0,
        mvps: 0,
      });
    }
    return jugMap.get(clave)!;
  };

  let algunPartidoConResumen = false;
  let partidosConResumen = 0;

  for (const m of partidosComp) {
    const entradas = obtenerEntradasResumenPartidoTs(m.resumen_estadisticas);
    if (entradas.length > 0) {
      algunPartidoConResumen = true;
      partidosConResumen += 1;
      for (const [kRes, fila] of entradas) {
        const pRes = parsearEntradaResumenPartidoTs(kRes, fila);
        if (!pRes) continue;
        const jObj = pRes.key ? jugPorId.get(pRes.key) : undefined;
        const r = obtenerRow(
          jObj?.id ?? pRes.key,
          jObj?.nombre ?? (pRes.nombre || pRes.key),
          jObj?.club_id ?? pRes.clubId ?? m.local_id,
          jObj?.posicion ?? 'MED'
        );
        if (!r) continue;
        r.pj += pRes.pj > 0 ? pRes.pj : 1;
        r.goles += pRes.goles;
        r.asistencias += pRes.asistencias;
        r.amarillas += pRes.amarillas;
        r.rojas += pRes.rojas;
        r.mvps += pRes.mvps;
        if (pRes.pjVal > 0 && pRes.sumaVal > 0) {
          r.sumaVal += pRes.sumaVal;
          r.pjVal += pRes.pjVal;
        }
      }
    }
  }

  // Respaldo 1: resumen_estadisticas guardado en config_competiciones
  const resCfgRoot = configCompeticiones?.resumen_estadisticas as Record<string, unknown> | undefined;
  const resCfgTemp = resCfgRoot?.[String(temporada)] as Record<string, unknown> | undefined;
  const resCfgComp = compStr ? (resCfgTemp?.[compStr] as Record<string, unknown> | undefined) : undefined;
  if (jugMap.size === 0 && resCfgComp && typeof resCfgComp === 'object') {
    for (const [kJug, arr] of Object.entries(resCfgComp)) {
      if (!Array.isArray(arr)) continue;
      const r = obtenerRow(kJug.includes('|') ? '' : kJug, arr[0], arr[1], arr[2]);
      if (!r) continue;
      r.goles += Number(arr[3] || 0);
      r.asistencias += Number(arr[4] || 0);
      r.amarillas += Number(arr[5] || 0);
      r.rojas += Number(arr[6] || 0);
      r.mvps += Number(arr[7] || 0);
      const sn = Number(arr[8] || 0) / 10;
      const nc = Number(arr[9] || 0);
      r.sumaVal += sn;
      r.pjVal += nc;
      r.pj = Math.max(r.pj, nc);
    }
  }

  // Respaldo 2: jugador.atributos (stats_temporada, pj_val, suma_val) y columnas de temporada
  if ((!algunPartidoConResumen || jugMap.size === 0) && jugList.length > 0) {
    const clubesCompIds = new Set<string>(
      inscrList
        .filter((p) => String(p?.competicion_id ?? '') === compStr)
        .map((p) => String(p?.club_id ?? ''))
        .filter(Boolean)
    );
    for (const m of partidosComp) {
      if (m.local_id) clubesCompIds.add(String(m.local_id));
      if (m.visitante_id) clubesCompIds.add(String(m.visitante_id));
    }
    for (const j of jugList) {
      if (!j || j.retirado) continue;
      if (clubesCompIds.size > 0 && !clubesCompIds.has(String(j.club_id ?? ''))) continue;
      const atr = j.atributos && typeof j.atributos === 'object' ? (j.atributos as Record<string, unknown>) : null;
      const stAtr = atr?.stats_temporada && typeof atr.stats_temporada === 'object'
        ? (atr.stats_temporada as Record<string, unknown>)
        : {};
      const g = Number(j.goles_temporada ?? stAtr.goles ?? j.goles ?? 0);
      const a = Number(j.asistencias_temporada ?? stAtr.asistencias ?? j.asistencias ?? 0);
      const am = Number(j.amarillas_temporada ?? stAtr.amarillas ?? j.tarjetas_amarillas ?? j.amarillas ?? 0);
      const ro = Number(j.rojas_temporada ?? stAtr.rojas ?? j.tarjetas_rojas ?? j.rojas ?? 0);
      const mv = Number(stAtr.mvps ?? 0);
      const pjV = Number(atr?.pj_val ?? stAtr.pj_val ?? stAtr.pj ?? 0);
      const sumaV = Number(atr?.suma_val ?? stAtr.suma_val ?? 0);
      if (g > 0 || a > 0 || am > 0 || ro > 0 || mv > 0 || (pjV > 0 && sumaV > 0)) {
        const r = obtenerRow(j.id, j.nombre, j.club_id, j.posicion);
        if (r && (r.goles === 0 && r.asistencias === 0 && r.amarillas === 0 && r.rojas === 0 && r.pjVal === 0)) {
          r.goles = Math.max(r.goles, g);
          r.asistencias = Math.max(r.asistencias, a);
          r.amarillas = Math.max(r.amarillas, am);
          r.rojas = Math.max(r.rojas, ro);
          r.mvps = Math.max(r.mvps, mv);
          if (pjV > 0 && sumaV > 0 && r.pjVal === 0) {
            r.pjVal = pjV;
            r.sumaVal = sumaV;
          }
          r.pj = Math.max(r.pj, r.pjVal);
        }
      }
    }
  }

  if (jugMap.size > 0) {
    const rows = Array.from(jugMap.values()).map((r) =>
      enriquecerEstadisticaTorneoTs({
        id: r.id,
        nombre: r.nombre,
        clubId: r.clubId,
        clubNombre: r.clubNombre,
        pos: r.pos,
        pj: r.pj,
        goles: r.goles,
        asistencias: r.asistencias,
        amarillas: r.amarillas,
        rojas: r.rojas,
        sumaVal: r.sumaVal,
        pjVal: r.pjVal,
        mvps: r.mvps,
      })
    );
    return { rows, partidosConResumen };
  }

  const pre = Array.isArray(estadisticasPrecalculadas) ? estadisticasPrecalculadas.map(enriquecerEstadisticaTorneoTs) : [];
  return { rows: pre, partidosConResumen: 0 };
}

export function debeEjecutarRefrescoAutomatico(
  ultimaCargaMs: number,
  ahoraMs = Date.now(),
  pestanaOculta = typeof document !== 'undefined' ? document.hidden : false
): boolean {
  if (pestanaOculta) return false;
  if (!Number.isFinite(ultimaCargaMs) || ultimaCargaMs <= 0) return true;
  return ahoraMs - ultimaCargaMs >= AUTO_REFRESH_MIN_INTERVAL_MS;
}

export function tieneSaldoParaOferta(
  presupuesto: number,
  montoOferta: number,
  prima = 0,
  ofertasComprometidas: Array<{ monto?: number; efectivo_neto?: number | null; prima?: number; estado?: string; incorporado?: boolean }> = []
): { ok: boolean; comprometido: number; disponible: number; requerido: number } {
  const comprometido = ofertasComprometidas.reduce((acc, o) => {
    const est = String(o?.estado || '').toUpperCase();
    const concretadaPend = est === 'CONCRETADA' && o?.incorporado !== true;
    if (!['PENDIENTE', 'CONTRAOFERTA', 'ACEPTADA'].includes(est) && !concretadaPend) return acc;
    const baseMonto = o?.efectivo_neto != null && Number.isFinite(Number(o.efectivo_neto))
      ? Math.max(0, Number(o.efectivo_neto))
      : Math.max(0, Number(o?.monto || 0));
    return acc + baseMonto + Math.max(0, Number(o?.prima || 0));
  }, 0);
  const disponible = Math.round(Number(presupuesto || 0) - comprometido);
  const requerido = Math.max(0, Math.round(Number(montoOferta || 0) + Number(prima || 0)));
  return { ok: disponible >= requerido, comprometido, disponible, requerido };
}

export type DiaObjetivoLiga = 'SAB' | 'DOM';

export function obtenerDiaObjetivoLigaTs(jornada = 1): DiaObjetivoLiga {
  const jNum = Math.max(1, Math.round(Number(jornada || 1)));
  return jNum % 2 === 1 ? 'SAB' : 'DOM';
}

export function obtenerDiaObjetivoLigaIdxTs(jornada = 1): 5 | 6 {
  return obtenerDiaObjetivoLigaTs(jornada) === 'SAB' ? 5 : 6;
}

export function calcularDiasHastaObjetivoLigaTs(diaSemanaIdx: number, jornada = 1): number {
  const diaIdx = ((Math.round(Number(diaSemanaIdx || 0)) % 7) + 7) % 7;
  const objIdx = obtenerDiaObjetivoLigaIdxTs(jornada);
  if (diaIdx >= objIdx) return 1;
  return Math.max(1, objIdx - diaIdx);
}

export function calcularHorarioHasta22GMT3(
  diaSemanaIdx: number,
  ahoraMs = Date.now(),
  jornadaLiga = 1
): {
  horarioIso: string;
  intervaloMin: number;
  diasVirtualesHastaDomingo: number;
  diasVirtualesHastaObjetivo: number;
  diaObjetivoLiga: DiaObjetivoLiga;
  diaObjetivoLigaIdx: 5 | 6;
  enPausaNocturna: boolean;
} {
  const diaIdx = ((Math.round(Number(diaSemanaIdx || 0)) % 7) + 7) % 7;
  const diaObjetivoLiga = obtenerDiaObjetivoLigaTs(jornadaLiga);
  const diaObjetivoLigaIdx = obtenerDiaObjetivoLigaIdxTs(jornadaLiga);
  const diasVirtualesHastaObjetivo = calcularDiasHastaObjetivoLigaTs(diaIdx, jornadaLiga);
  const arMs = ahoraMs - 3 * 3600000;
  const arDate = new Date(arMs);
  const horaAr = arDate.getUTCHours();
  const minAr = arDate.getUTCMinutes();
  if (horaAr >= 22 || horaAr < 8) {
    const nextAr = new Date(arMs);
    if (horaAr >= 22) nextAr.setUTCDate(nextAr.getUTCDate() + 1);
    nextAr.setUTCHours(8, 0, 0, 0);
    return {
      horarioIso: new Date(nextAr.getTime() + 3 * 3600000).toISOString(),
      intervaloMin: 120,
      diasVirtualesHastaDomingo: diasVirtualesHastaObjetivo,
      diasVirtualesHastaObjetivo,
      diaObjetivoLiga,
      diaObjetivoLigaIdx,
      enPausaNocturna: true,
    };
  }
  const minRestantes = Math.max(0, (22 * 60) - (horaAr * 60 + minAr));
  const horasPorDia = (minRestantes / 60) / diasVirtualesHastaObjetivo;
  const intervaloMin = Math.max(5, Math.min(120, Math.round(horasPorDia * 60) || 5));
  return {
    horarioIso: new Date(ahoraMs + intervaloMin * 60000).toISOString(),
    intervaloMin,
    diasVirtualesHastaDomingo: diasVirtualesHastaObjetivo,
    diasVirtualesHastaObjetivo,
    diaObjetivoLiga,
    diaObjetivoLigaIdx,
    enPausaNocturna: false,
  };
}

export function calcularAsistenciaLocalPartido(params: {
  capacidad: number;
  moralHinchada: number;
  esRivalidad?: boolean;
  posicionTabla?: number;
  totalEquipos?: number;
}): number {
  const cap = Math.max(1000, Math.round(Number(params.capacidad || 12000)));
  const moral = Math.max(0, Math.min(100, Number(params.moralHinchada ?? 65)));
  const total = Math.max(2, Number(params.totalEquipos || 20));
  const pos = Math.max(1, Math.min(total, Number(params.posicionTabla || Math.ceil(total / 2))));
  const pctTabla = 1 - (pos - 1) / Math.max(1, total - 1);
  const factor = Math.max(0.25, Math.min(1, 0.38 + (moral / 100) * 0.36 + pctTabla * 0.16 + (params.esRivalidad ? 0.18 : 0)));
  return Math.max(200, Math.min(cap, Math.round(cap * factor)));
}

export async function ejecutarAvanceUnaJornadaSegura(params: {
  salaId: string;
  jornadaActual: number;
  intervaloMin?: number;
  configActual?: Record<string, unknown> | null;
  partidosJornada?: Array<{ id: string }>;
  esPretemporada?: boolean;
  temporada?: number;
  esManual?: boolean;
  enPausaNocturna?: boolean;
  cooldownHastaMs?: number;
  actualizarSalaCondicional: (payload: {
    id: string;
    jornadaActualEsperada: number;
    cambios: Record<string, unknown>;
    returning?: 'minimal' | 'representation';
  }) => Promise<SupabaseUpdateQueryResult>;
  simularUnicaJornada: (siguienteJornada: number) => Promise<PartidoVivoItem[]>;
}): Promise<{
  ok: boolean;
  motivo?: string;
  siguienteJornada?: number;
  vivoActual?: TransmisionVivoConfig | null;
  partidosSimulados?: PartidoVivoItem[];
  candadoLimpio?: boolean;
  vivoLimpio?: boolean;
  reintentarEnMs?: number;
}> {
  const {
    salaId,
    jornadaActual,
    intervaloMin = 120,
    configActual,
    esPretemporada = false,
    temporada = 1,
    esManual = false,
    enPausaNocturna = false,
    cooldownHastaMs = 0,
    actualizarSalaCondicional,
    simularUnicaJornada,
  } = params;

  const ahoraInicio = Date.now();
  if (cooldownHastaMs > ahoraInicio) {
    const esperaMs = cooldownHastaMs - ahoraInicio;
    return {
      ok: false,
      reintentarEnMs: esperaMs,
      motivo: `Esperá ${Math.ceil(esperaMs / 1000)} s antes de reintentar tras el último error del servidor.`,
    };
  }

  // La pausa nocturna automática (22:00–08:00 GMT-3) solo frena el disparo automático, nunca un inicio manual.
  if (!esManual && enPausaNocturna) {
    return {
      ok: false,
      motivo: 'Pausa nocturna activa (22:00–08:00 GMT-3): el avance automático se reanuda a las 08:00 hs.',
    };
  }

  const cfg = compactarConfigCompeticiones(configActual, temporada);
  let candadoLimpio = false;
  let vivoLimpio = false;

  const lockPrevIso = typeof cfg.avanzando_lock_hasta === 'string' ? cfg.avanzando_lock_hasta : '';
  if (lockPrevIso) {
    if (esLockAvanceExpirado(lockPrevIso, ahoraInicio)) {
      cfg.avanzando_lock_hasta = null;
      candadoLimpio = true;
    } else {
      return {
        ok: false,
        motivo: 'Ya hay una simulación de jornada corriendo en este mismo segundo. Esperá unos segundos y volvé a intentar.',
      };
    }
  }

  const vivoPrev = (cfg.vivo_actual || cfg.transmision_vivo) as TransmisionVivoConfig | undefined;
  if (vivoPrev) {
    const inicioPrev = Number(vivoPrev.inicio_ms || vivoPrev.iniciada_en_ms || 0);
    const durPrev = Number(vivoPrev.duracion_ms || 90000);
    const esDeJornadaAnterior =
      !vivoPrev.es_pretemporada &&
      Number(vivoPrev.jornada || 0) > 0 &&
      Number(vivoPrev.jornada) < Number(jornadaActual);
    const expirado = vivoPrev.activa === false || inicioPrev <= 0 || durPrev <= 0 || Date.now() - inicioPrev >= durPrev;
    if (esDeJornadaAnterior || expirado) {
      cfg.vivo_actual = null;
      cfg.transmision_vivo = null;
      vivoLimpio = true;
    } else {
      return { ok: false, motivo: 'Hay una transmisión en vivo abierta de esta jornada sin llegar al minuto 90.' };
    }
  }

  // Regla dura: constante literal +1 jornada por ejecución (sin saltos ni bucles).
  const siguienteJornada = jornadaActual + 1;
  const ahoraMs = Date.now();
  const intervaloSafe = Math.max(15, Math.min(120, Math.round(Number(intervaloMin || 120))));
  const proximoTickFuturoIso = new Date(ahoraMs + intervaloSafe * 60000).toISOString();
  const lockHastaIso = new Date(ahoraMs + SALAS_LOCK_TTL_MS).toISOString();

  const calPrev = cfg.calendario && typeof cfg.calendario === 'object' ? (cfg.calendario as Record<string, unknown>) : {};
  const cfgLock = compactarConfigCompeticiones(
    {
      ...cfg,
      avanzando_lock_hasta: lockHastaIso,
      calendario: {
        ...calPrev,
        intervalo_min: intervaloSafe,
        proximo_tick_en: proximoTickFuturoIso,
      },
    },
    temporada
  );

  // Paso 1: tomar candado de 20s exigiendo jornada_actual === jornadaActual
  let lockRes: SupabaseUpdateQueryResult | null = null;
  try {
    lockRes = await actualizarSalaCondicional({
      id: salaId,
      jornadaActualEsperada: jornadaActual,
      cambios: { config_competiciones: cfgLock },
      returning: 'minimal',
    });
  } catch (err) {
    const esErr500 = esErrorTimeoutO500Salas(err);
    return {
      ok: false,
      reintentarEnMs: esErr500 ? SALAS_RETRY_COOLDOWN_MS : undefined,
      motivo: 'No se pudo bloquear la jornada por error o demora del servidor. Reintentá en 10 segundos.',
    };
  }
  if (lockRes?.error || !lockRes?.data) {
    const esErr500 = esErrorTimeoutO500Salas(lockRes?.error);
    return {
      ok: false,
      reintentarEnMs: esErr500 ? SALAS_RETRY_COOLDOWN_MS : undefined,
      motivo: esErr500
        ? 'El servidor respondió 500 o timeout al bloquear la sala. Reintentá en 10 segundos.'
        : 'No se pudo bloquear la jornada (posible avance concurrente).',
    };
  }

  let actualizacionFinalOk = false;
  let falloServidor = false;
  try {
    // Paso 2: simular exactamente esa única jornada
    const partidosSimulados = await simularUnicaJornada(siguienteJornada);
    const nowVivo = Date.now();
    const vivoActual = construirTransmisionVivoLiviana({
      id: `${esPretemporada ? 'pre' : 'ofi'}_T${temporada}_J${jornadaActual}_${nowVivo}`,
      activa: true,
      es_pretemporada: esPretemporada,
      temporada,
      jornada: jornadaActual,
      minuto: 0,
      minuto_inicial: 0,
      inicio_ms: nowVivo,
      iniciada_en_ms: nowVivo,
      duracion_ms: 90000,
      partidos: partidosSimulados,
    });

    const cfgFinal = compactarConfigCompeticiones(
      {
        ...cfgLock,
        avanzando_lock_hasta: null,
        horario_proxima_fecha: null,
        vivo_actual: vivoActual,
        transmision_vivo: vivoActual,
      },
      temporada
    );

    // UNA sola escritura: jornada_actual + config_competiciones liviana + liberación de candado
    const finalRes = await actualizarSalaCondicional({
      id: salaId,
      jornadaActualEsperada: jornadaActual,
      cambios: {
        jornada_actual: siguienteJornada,
        config_competiciones: cfgFinal,
      },
    });
    if (!finalRes?.error) {
      actualizacionFinalOk = true;
      return { ok: true, siguienteJornada, vivoActual, partidosSimulados, candadoLimpio, vivoLimpio };
    }
    falloServidor = esErrorTimeoutO500Salas(finalRes.error);
    return {
      ok: false,
      reintentarEnMs: falloServidor ? SALAS_RETRY_COOLDOWN_MS : undefined,
      motivo: 'Error al guardar la jornada en la sala. El candado fue liberado; reintentá en 10 segundos.',
    };
  } catch (err) {
    falloServidor = esErrorTimeoutO500Salas(err);
    return {
      ok: false,
      reintentarEnMs: falloServidor ? SALAS_RETRY_COOLDOWN_MS : undefined,
      motivo: 'Se interrumpió la simulación por error o timeout. Reintentá en 10 segundos.',
    };
  } finally {
    // Liberar siempre candado y transmision_vivo/vivo_actual si la escritura final falló.
    if (!actualizacionFinalOk) {
      await actualizarSalaCondicional({
        id: salaId,
        jornadaActualEsperada: jornadaActual,
        returning: 'minimal',
        cambios: {
          config_competiciones: compactarConfigCompeticiones(
            {
              ...cfgLock,
              avanzando_lock_hasta: null,
              transmision_vivo: null,
              vivo_actual: null,
            },
            temporada
          ),
        },
      }).catch(() => {});
    }
  }
}

export function obtenerJornadaActivaUi(datos?: ResumenInicioDatos | null): number {
  const proximoJ = Number(datos?.proximo_partido?.jornada ?? 0);
  if (Number.isFinite(proximoJ) && proximoJ > 0) return proximoJ;
  const proxJ = Number(datos?.proximo_jornada ?? 0);
  if (Number.isFinite(proxJ) && proxJ > 0) return proxJ;
  const salaJ = Number(datos?.jornada_actual ?? 1);
  return Number.isFinite(salaJ) && salaJ > 0 ? salaJ : 1;
}

export function calcularSaltoCalendarioSeguro(params: {
  calActual: CalendarioHibridoEstado;
  ahoraMs?: number;
  redistribuir?: boolean;
  diasAvanzados?: number;
  intervaloBaseMin?: number;
  intervaloMinPiso?: number;
}): CalendarioHibridoEstado {
  const {
    calActual,
    ahoraMs = Date.now(),
    redistribuir = false,
    diasAvanzados = 1,
    intervaloBaseMin = 120,
    intervaloMinPiso = 15,
  } = params;

  const ahoraSeguro = Number.isFinite(Number(ahoraMs)) ? Number(ahoraMs) : Date.now();
  // Avanzar como máximo +1 día virtual por tick (nunca un while sobre proximo_tick_en).
  const dAdv = Math.min(1, Math.max(0, Math.round(Number(diasAvanzados) || 0)));
  const idxBase = Number.isFinite(Number(calActual?.dia_semana_idx)) ? Number(calActual.dia_semana_idx) : 0;
  const rawIdx = idxBase + dAdv;
  const nextIdx = ((Math.round(rawIdx) % 7) + 7) % 7;
  const semBase = Number.isFinite(Number(calActual?.semana_virtual)) ? Math.max(1, Number(calActual.semana_virtual)) : 1;
  const nextSem = semBase + Math.floor(Math.max(0, rawIdx) / 7);

  const [yy, mm, dd] = String(calActual?.fecha_virtual_iso || '2026-04-15').split('-').map(Number);
  const dtVirt = new Date(Date.UTC(yy || 2026, (mm || 1) - 1, (dd || 1) + dAdv));
  const nextFechaIso = `${dtVirt.getUTCFullYear()}-${String(dtVirt.getUTCMonth() + 1).padStart(2, '0')}-${String(dtVirt.getUTCDate()).padStart(2, '0')}`;

  const arMs = ahoraSeguro - 3 * 3600000;
  const arDate = new Date(arMs);
  const arHour = arDate.getUTCHours();
  // Tope estricto 22:00–07:59 GMT-3 solo para disparo automático (retoma 08:00 GMT-3 = 11:00 UTC)
  const enPausaNocturna = arHour >= 22 || arHour < 8;
  const cerroDomingo = ((Math.round(idxBase) % 7) + 7) % 7 === 6 && dAdv > 0;
  const debeRedistribuir = Boolean(redistribuir || cerroDomingo);

  let intervaloFinal = intervaloBaseMin;
  let proximoTickIso: string;

  if (enPausaNocturna) {
    const dayOffset = arHour >= 22 ? 1 : 0;
    const resumeUtcMs = Date.UTC(arDate.getUTCFullYear(), arDate.getUTCMonth(), arDate.getUTCDate() + dayOffset, 11, 0, 0);
    proximoTickIso = new Date(resumeUtcMs).toISOString();
    intervaloFinal = intervaloBaseMin;
  } else {
    // 22:00 GMT-3 equivale a 01:00 UTC del día calendario UTC siguiente
    const corte22UtcMs = Date.UTC(arDate.getUTCFullYear(), arDate.getUTCMonth(), arDate.getUTCDate() + 1, 1, 0, 0);
    const minutosRestantes = Math.max(0, Math.floor((corte22UtcMs - ahoraSeguro) / 60000));
    const diasRestantesSemana = nextIdx === 0 ? 7 : 7 - nextIdx;
    const diasRestantes = Math.max(1, Number(diasRestantesSemana) || 1);
    const rawInt = debeRedistribuir ? Math.floor(minutosRestantes / diasRestantes) : intervaloBaseMin;
    intervaloFinal = Math.max(
      intervaloMinPiso,
      Math.min(intervaloBaseMin, Number.isFinite(rawInt) ? rawInt : intervaloBaseMin)
    );
    const candMs = ahoraSeguro + intervaloFinal * 60000;
    proximoTickIso =
      candMs >= corte22UtcMs
        ? new Date(Date.UTC(arDate.getUTCFullYear(), arDate.getUTCMonth(), arDate.getUTCDate() + 1, 11, 0, 0)).toISOString()
        : new Date(candMs).toISOString();
  }

  const jRefCal = Math.max(1, Number(calActual?.jornada_dia || 1));
  const ultimaLigaSem = Number(calActual?.ultima_liga_semana || 0);
  const yaJugoLiga = ultimaLigaSem > 0 && ultimaLigaSem === nextSem;
  const objIdxCal = obtenerDiaObjetivoLigaIdxTs(jRefCal);
  const diaObjCal = obtenerDiaObjetivoLigaTs(jRefCal);
  const saltarASemanaSig = yaJugoLiga && (nextIdx === 5 || nextIdx === 6);
  const finalIdx = saltarASemanaSig ? 0 : nextIdx;
  const finalSem = saltarASemanaSig ? nextSem + 1 : nextSem;
  const finalFechaIso = saltarASemanaSig
    ? (() => {
        const dtRoll = new Date(Date.UTC(dtVirt.getUTCFullYear(), dtVirt.getUTCMonth(), dtVirt.getUTCDate() + (nextIdx === 5 ? 2 : 1)));
        return `${dtRoll.getUTCFullYear()}-${String(dtRoll.getUTCMonth() + 1).padStart(2, '0')}-${String(dtRoll.getUTCDate()).padStart(2, '0')}`;
      })()
    : nextFechaIso;

  return {
    ...calActual,
    dia_semana_idx: finalIdx,
    semana_virtual: finalSem,
    fecha_virtual_iso: finalFechaIso,
    intervalo_min: intervaloFinal,
    proximo_tick_en: proximoTickIso,
    en_pausa_nocturna: enPausaNocturna,
    redistribuido: debeRedistribuir && !enPausaNocturna && intervaloFinal < intervaloBaseMin,
    dia_objetivo_liga: diaObjCal,
    dia_objetivo_liga_idx: objIdxCal,
    tipo_dia: finalIdx === 2 ? 'COPA' : !yaJugoLiga && finalIdx === objIdxCal ? 'LIGA' : 'ENTRENO',
  };
}

export const PRESENCIA_COOLDOWN_MS = 10 * 60 * 1000;
export const ULTIMA_CONEXION_COOLDOWN_MS = 120000;

export interface PresenciaUsuarioRegistro {
  ultima_conexion_iso: string;
  fecha_dia_gmt3: string;
  ingresos_hoy: number;
}

export interface FilaActividadAdmin {
  usuario_id: string;
  email?: string;
  club_nombre?: string;
  estadio_config?: { ultima_conexion_utc?: string | null } | null;
  presencia?: PresenciaUsuarioRegistro | null;
}

export function obtenerFechaDiaGmt3(ahoraMs: number = Date.now()): string {
  const ar = new Date((Number.isFinite(ahoraMs) ? ahoraMs : Date.now()) - 3 * 3600000);
  return `${ar.getUTCFullYear()}-${String(ar.getUTCMonth() + 1).padStart(2, '0')}-${String(ar.getUTCDate()).padStart(2, '0')}`;
}

export function formatearFechaHoraGmt3(iso?: string | null): string {
  if (!iso) return 'Sin registro';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Sin registro';
  const ar = new Date(ts - 3 * 3600000);
  return `${String(ar.getUTCDate()).padStart(2, '0')}/${String(ar.getUTCMonth() + 1).padStart(2, '0')} ${String(ar.getUTCHours()).padStart(2, '0')}:${String(ar.getUTCMinutes()).padStart(2, '0')} hs`;
}

export function formatearUltimaConexionGmt3(
  iso?: string | null,
  ahoraMs: number = Date.now()
): string {
  if (!iso) return 'Sin registro';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Sin registro';
  const ar = new Date(ts - 3 * 3600000);
  const arHoy = new Date((Number.isFinite(ahoraMs) ? ahoraMs : Date.now()) - 3 * 3600000);
  const hhmm = `${String(ar.getUTCHours()).padStart(2, '0')}:${String(ar.getUTCMinutes()).padStart(2, '0')}`;
  const mismoDia =
    ar.getUTCFullYear() === arHoy.getUTCFullYear() &&
    ar.getUTCMonth() === arHoy.getUTCMonth() &&
    ar.getUTCDate() === arHoy.getUTCDate();
  if (mismoDia) return `Hoy ${hhmm}`;
  return `${String(ar.getUTCDate()).padStart(2, '0')}/${String(ar.getUTCMonth() + 1).padStart(2, '0')} ${hhmm}`;
}

export function debeActualizarPresenciaUsuario(
  prev?: Partial<PresenciaUsuarioRegistro> | null,
  ahoraMs: number = Date.now()
): boolean {
  const prevTs = prev?.ultima_conexion_iso ? Date.parse(prev.ultima_conexion_iso) : 0;
  if (!Number.isFinite(prevTs) || prevTs <= 0) return true;
  return ahoraMs - prevTs >= PRESENCIA_COOLDOWN_MS;
}

export function construirRegistroPresenciaUsuario(
  prev?: Partial<PresenciaUsuarioRegistro> | null,
  ahoraMs: number = Date.now()
): PresenciaUsuarioRegistro {
  const hoyGmt3 = obtenerFechaDiaGmt3(ahoraMs);
  const ingresosHoy =
    prev?.fecha_dia_gmt3 === hoyGmt3
      ? Math.max(0, Math.round(Number(prev.ingresos_hoy || 0))) + 1
      : 1;
  return {
    ultima_conexion_iso: new Date(ahoraMs).toISOString(),
    fecha_dia_gmt3: hoyGmt3,
    ingresos_hoy: ingresosHoy,
  };
}

export function obtenerIngresosHoyVisibles(
  entry?: Partial<PresenciaUsuarioRegistro> | null,
  ahoraMs: number = Date.now()
): number {
  if (!entry || entry.fecha_dia_gmt3 !== obtenerFechaDiaGmt3(ahoraMs)) return 0;
  return Math.max(0, Math.round(Number(entry.ingresos_hoy || 0)));
}

export function formatearHoraRealConexionGmt3(
  iso?: string | null,
  ahoraMs: number = Date.now(),
  prefijoHoy: string = 'Jugás hoy'
): string {
  if (!iso) return 'Por definir (GMT-3)';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Por definir (GMT-3)';
  const ar = new Date(ts - 3 * 3600000);
  const arHoy = new Date(ahoraMs - 3 * 3600000);
  const ymd = `${ar.getUTCFullYear()}-${String(ar.getUTCMonth() + 1).padStart(2, '0')}-${String(ar.getUTCDate()).padStart(2, '0')}`;
  const ymdHoy = `${arHoy.getUTCFullYear()}-${String(arHoy.getUTCMonth() + 1).padStart(2, '0')}-${String(arHoy.getUTCDate()).padStart(2, '0')}`;
  const manana = new Date(Date.UTC(arHoy.getUTCFullYear(), arHoy.getUTCMonth(), arHoy.getUTCDate() + 1));
  const ymdMan = `${manana.getUTCFullYear()}-${String(manana.getUTCMonth() + 1).padStart(2, '0')}-${String(manana.getUTCDate()).padStart(2, '0')}`;
  const hhmm = `${String(ar.getUTCHours()).padStart(2, '0')}:${String(ar.getUTCMinutes()).padStart(2, '0')} hs`;
  if (ymd === ymdHoy) return `${prefijoHoy} ${hhmm} (hora real GMT-3)`;
  if (ymd === ymdMan) return `Mañana ${hhmm} (hora real GMT-3)`;
  const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  return `${dias[ar.getUTCDay()] || 'Lun'} ${String(ar.getUTCDate()).padStart(2, '0')}/${String(ar.getUTCMonth() + 1).padStart(2, '0')} · ${hhmm} (hora real GMT-3)`;
}

export function formatearHoraFicticiaTorneo(cal?: CalendarioHibridoEstado | null, fase?: string | null): string {
  const dias = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const idx = Math.max(0, Math.min(6, Number(cal?.dia_semana_idx ?? 6)));
  const [, mm, dd] = String(cal?.fecha_virtual_iso || '2026-04-15').split('-').map(Number);
  const f = String(fase || '').toUpperCase();
  const hora =
    f.includes('FINAL') || f.includes('SUPER')
      ? '18:00 hs'
      : cal?.tipo_dia === 'COPA' || idx === 2
      ? '21:00 hs'
      : '17:00 hs';
  return `${dias[idx] || 'Dom'} ${dd || 1} ${meses[Math.max(0, (mm || 1) - 1)] || 'Ene'} · ${hora} (hora del torneo)`;
}

export function PanelActividadAdmin({
  esAdmin,
  filas,
}: {
  esAdmin: boolean;
  filas: FilaActividadAdmin[];
}) {
  if (!esAdmin) return null;
  const ahoraMs = Date.now();
  return (
    <div className="p-3.5 rounded-2xl bg-[#141d2b] border border-amber-500/35 space-y-2 text-xs">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
        Actividad de la Sala (GMT-3)
      </p>
      {filas.length === 0 ? (
        <p className="text-slate-400">Sin registros de conexión todavía.</p>
      ) : (
        <div className="space-y-1.5">
          {filas.map((f) => {
            const ingHoy = obtenerIngresosHoyVisibles(f.presencia, ahoraMs);
            return (
              <div
                key={f.usuario_id}
                className="px-3 py-2 rounded-xl bg-black/25 border border-white/10 flex flex-wrap items-center justify-between gap-2 tabular-nums"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-white">{f.club_nombre || 'Sin club'}</span>
                  <span className="text-slate-400"> · {f.email || f.usuario_id}</span>
                </div>
                <div className="text-right text-slate-300 shrink-0">
                  <span>
                    Última conexión (GMT-3):{' '}
                    {formatearUltimaConexionGmt3(
                      f.estadio_config?.ultima_conexion_utc || f.presencia?.ultima_conexion_iso,
                      ahoraMs
                    )}
                  </span>
                  <span className="text-slate-600 mx-1.5">|</span>
                  <span className="text-amber-300 font-semibold">Ingresos hoy: {ingHoy}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export const COLUMNAS_VIRTUALES_CLUBES_PROHIBIDAS = new Set<string>([
  'media_general',
  'plantel_count',
  'calendario',
  'seguro_medico',
]);

const _erroresPatchClubLogueados = new Set<string>();
const _patchesClubBloqueados = new Set<string>();

export function esErrorPatchNoReintentable(error?: { status?: number; statusCode?: number; code?: string } | null): boolean {
  const status = Number(error?.status ?? error?.statusCode ?? 0);
  const code = String(error?.code ?? '');
  return status === 400 || status === 404 || code === 'PGRST204' || code === '42703' || code === 'PGRST205' || code === '42P01';
}

export function registrarErrorPatchClubUnaVez(
  clubId: string,
  colsIntentadas: string[],
  error?: { status?: number; statusCode?: number; code?: string; message?: string; details?: string } | null
): void {
  const status = Number(error?.status ?? error?.statusCode ?? 0);
  const code = String(error?.code ?? '');
  const colsKey = colsIntentadas.slice().sort().join(',');
  _patchesClubBloqueados.add(`clubes:${clubId}:${colsKey}`);
  const logKey = `clubes:${status || code}:${colsKey}`;
  if (!_erroresPatchClubLogueados.has(logKey)) {
    _erroresPatchClubLogueados.add(logKey);
    console.error(`[Supabase PATCH ${status || code}] tabla=clubes`, error?.message || error, error?.details || '');
  }
}

export function estaPatchClubBloqueado(clubId: string, colsIntentadas: string[]): boolean {
  const colsKey = colsIntentadas.slice().sort().join(',');
  return _patchesClubBloqueados.has(`clubes:${clubId}:${colsKey}`);
}

export function filtrarPayloadClubColumnasReales(
  clubFilaOriginal: Record<string, unknown> | null | undefined,
  cambiosRaw: Record<string, unknown>
): { payload: Record<string, unknown>; extras: Record<string, unknown>; hayExtras: boolean } {
  const allowedSet = clubFilaOriginal ? new Set(Object.keys(clubFilaOriginal)) : null;
  const payload: Record<string, unknown> = {};
  const extras: Record<string, unknown> = {};
  let hayExtras = false;

  for (const [k, v] of Object.entries(cambiosRaw || {})) {
    if (k === 'id' || v === undefined) continue;
    const esVirtual = COLUMNAS_VIRTUALES_CLUBES_PROHIBIDAS.has(k) && (!allowedSet || !allowedSet.has(k));
    const esColReal = !allowedSet || allowedSet.has(k);
    if (!esVirtual && esColReal) {
      payload[k] = v;
    } else {
      extras[k] = v;
      hayExtras = true;
    }
  }

  const esHumano = Boolean(clubFilaOriginal?.es_humano);
  if (hayExtras && esHumano && allowedSet?.has('opinion_aficion')) {
    const opPrev =
      payload.opinion_aficion && typeof payload.opinion_aficion === 'object'
        ? (payload.opinion_aficion as Record<string, unknown>)
        : clubFilaOriginal?.opinion_aficion && typeof clubFilaOriginal.opinion_aficion === 'object'
        ? (clubFilaOriginal.opinion_aficion as Record<string, unknown>)
        : {};
    const extrasPrev = opPrev._extras_club && typeof opPrev._extras_club === 'object'
      ? (opPrev._extras_club as Record<string, unknown>)
      : {};
    payload.opinion_aficion = { ...opPrev, _extras_club: { ...extrasPrev, ...extras } };
  }

  return { payload, extras, hayExtras };
}

export const COLUMNAS_BASE_MOVIMIENTOS_FINANCIEROS = new Set([
  'id',
  'sala_id',
  'club_id',
  'temporada',
  'tipo',
  'concepto',
  'monto',
  'created_at',
]);

export function filtrarPayloadMovimientoFinancieroColumnasReales(
  columnasReales: Iterable<string> | null | undefined,
  rawPayload: Record<string, unknown>
): Record<string, unknown> {
  const allowedSet = columnasReales ? new Set(columnasReales) : COLUMNAS_BASE_MOVIMIENTOS_FINANCIEROS;
  const copia: Record<string, unknown> = { ...(rawPayload || {}) };
  const jornadaVal = copia.jornada;
  delete copia.jornada;

  if (jornadaVal !== undefined && jornadaVal !== null && String(jornadaVal).trim() !== '') {
    const tagJ = `[J${String(jornadaVal).trim()}]`;
    const colTexto =
      Object.prototype.hasOwnProperty.call(copia, 'concepto') || allowedSet.has('concepto')
        ? 'concepto'
        : Object.prototype.hasOwnProperty.call(copia, 'descripcion') || allowedSet.has('descripcion')
        ? 'descripcion'
        : null;
    if (colTexto) {
      const txtAct = String(copia[colTexto] || '').trim();
      if (!txtAct.toLowerCase().includes(tagJ.toLowerCase())) {
        copia[colTexto] = txtAct ? `${tagJ} ${txtAct}` : tagJ;
      }
    }
  }

  const payload: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(copia)) {
    if (k === '_salaScope' || k === 'jornada' || v === undefined) continue;
    if (allowedSet.has(k)) {
      payload[k] = v;
    }
  }
  return payload;
}

export const CAMPOS_DETALLE_OFERTA_MERCADO = new Set([
  'clave_idempotencia',
  'rol_prometido',
  'incentivos_contrato',
  'clausula_recompra',
  'porcentaje_pase',
  'duracion_anios',
  'contrato_vence_en',
  'respuesta_chat',
  'es_clausula',
]);

const COLUMNAS_JSON_OFERTA_CANDIDATAS = ['condiciones', 'detalle', 'metadata', 'condiciones_oferta', 'datos'] as const;

export function filtrarPayloadOfertaMercadoColumnasReales(
  columnasReales: Iterable<string> | null | undefined,
  rawPayload: Record<string, unknown>,
  extrasPrev?: Record<string, unknown> | null
): { payload: Record<string, unknown>; extras: Record<string, unknown>; colJsonDestino: string | null } {
  const allowedSet = columnasReales ? new Set(columnasReales) : null;
  const colJsonDestino =
    COLUMNAS_JSON_OFERTA_CANDIDATAS.find((col) => Boolean(allowedSet && allowedSet.has(col))) || null;
  const payload: Record<string, unknown> = {};
  const extras: Record<string, unknown> = { ...(extrasPrev || {}) };

  for (const [k, v] of Object.entries(rawPayload || {})) {
    if (k === '_salaScope' || v === undefined) continue;
    if (CAMPOS_DETALLE_OFERTA_MERCADO.has(k)) {
      if (v !== null && v !== '') extras[k] = v;
      continue;
    }
    if (k === 'condiciones' || k === 'detalle' || k === 'metadata' || k === 'condiciones_oferta' || k === 'datos') {
      if (v && typeof v === 'object') Object.assign(extras, v as Record<string, unknown>);
      continue;
    }
    if (!allowedSet || allowedSet.has(k) || k === 'id') {
      payload[k] = v;
    } else if (v !== null && v !== '') {
      extras[k] = v;
    }
  }

  if (colJsonDestino && Object.keys(extras).length > 0) {
    payload[colJsonDestino] = extras;
  }
  return { payload, extras, colJsonDestino };
}

export function formatearErrorMercadoSupabase(err: unknown): string {
  if (!err) return 'Error desconocido al ejecutar la operación de mercado.';
  if (typeof err === 'string') return err.trim() || 'Error desconocido al ejecutar la operación de mercado.';
  if (typeof err !== 'object') return String(err);
  const e = err as { status?: number; statusCode?: number; code?: string; message?: string; details?: string; hint?: string };
  const status = Number(e.status ?? e.statusCode ?? 0);
  const code = String(e.code ?? '').trim();
  const esValidacion =
    status === 400 ||
    status === 422 ||
    code === 'PGRST204' ||
    code === '42703' ||
    code === '23502' ||
    code === '23503' ||
    code === '23505' ||
    code === '23514' ||
    code === '22P02';
  const msg = String(e.message || '').trim();
  const details = String(e.details || '').trim();
  const hint = String(e.hint || '').trim();
  const tag = status || code ? ` (${[status || null, code || null].filter(Boolean).join(' · ')})` : '';
  const prefijo = esValidacion ? `Error Supabase${tag}` : `Error de mercado${tag}`;
  const cuerpo = msg || (details ? '' : String(err));
  return [prefijo + (cuerpo ? `: ${cuerpo}` : ''), details, hint].filter(Boolean).join(' · ');
}

export function PanelVivoSeguro({
  vivo,
  mapaCalor,
  xg,
  incidencias,
  escudoLocal,
  escudoVisitante,
  onVolverResumen,
}: {
  vivo?: TransmisionVivoConfig | null;
  mapaCalor?: MapaCalorVivo | null;
  xg?: ResumenXgPartido | null;
  incidencias?: Array<{ min?: number; texto?: string }> | null;
  escudoLocal?: string | null;
  escudoVisitante?: string | null;
  onVolverResumen: () => void;
}) {
  const pesosSeguros = Array.isArray(mapaCalor?.pesos) && mapaCalor.pesos.length === 3 ? mapaCalor.pesos : [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
  const incSeguras = Array.isArray(incidencias) ? incidencias.filter(Boolean) : [];
  const xgL = Number.isFinite(Number(xg?.xg_local)) ? Number(xg?.xg_local).toFixed(2) : '0.00';
  const xgV = Number.isFinite(Number(xg?.xg_visitante)) ? Number(xg?.xg_visitante).toFixed(2) : '0.00';
  const inicioMs = Number(vivo?.inicio_ms || vivo?.iniciada_en_ms || 0);
  const durMs = Math.max(1000, Number(vivo?.duracion_ms || 90000));
  const minAct = inicioMs > 0 ? Math.max(0, Math.min(90, Math.floor(((Date.now() - inicioMs) / durMs) * 90))) : 0;

  return (
    <div className="p-4 rounded-2xl bg-[#141d2b] border border-rose-500/40 space-y-3 text-xs">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {escudoLocal ? <img src={escudoLocal} alt="Local" className="w-6 h-6 object-contain rounded" /> : null}
          <span className="font-bold text-rose-300 truncate">
            {vivo?.es_pretemporada
              ? `${vivo?.es_mini_pretemporada ? 'Mini Pretemporada' : vivo?.sponsor_nombre || 'Pretemporada'} J${vivo?.jornada || 1}/${vivo?.max_jornadas ?? (vivo?.es_mini_pretemporada ? 2 : 4)}`
              : `Jornada ${vivo?.jornada || 1}`}{' '}
            · {minAct}&apos; / 90&apos;
          </span>
          {escudoVisitante ? <img src={escudoVisitante} alt="Visitante" className="w-6 h-6 object-contain rounded" /> : null}
        </div>
        <button
          type="button"
          onClick={onVolverResumen}
          className="min-h-[34px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold shrink-0"
        >
          Cerrar Resumen Final
        </button>
      </div>
      <div className="grid grid-cols-3 gap-1">
        {pesosSeguros.map((fila, rIdx) =>
          (Array.isArray(fila) ? fila : [0, 0, 0]).map((val, cIdx) => (
            <div key={`${rIdx}-${cIdx}`} className="p-2 rounded-lg bg-black/30 text-center font-mono text-[10px] text-slate-200">
              {Number.isFinite(Number(val)) ? Math.round(Number(val)) : 0}
            </div>
          ))
        )}
      </div>
      <p className="text-[11px] text-emerald-300 font-mono">
        xG: {xgL} vs {xgV} · Incidencias: {incSeguras.length}
      </p>
    </div>
  );
}

export interface EventoCronicaPartido {
  tipo?: string;
  sub?: string;
  min?: number;
  lado?: 'L' | 'V' | 'SYS' | string;
  jugador?: string;
  asistencia?: string | null;
  tarjeta?: 'AMARILLA' | 'ROJA' | string;
  sale?: string;
  entra?: string;
  reemplazo?: string;
  motivo?: string;
  gravedad?: string;
  titulo?: string;
  texto?: string;
  estadio_nombre?: string;
  capacidad?: number;
  concurrencia?: number;
  ocupacion_pct?: number;
  recaudacion_total?: number;
  recaudacion?: number;
  precio_entrada?: number;
  cesped_estado_pct?: number;
  es_estadio_neutral?: boolean;
  reparto_neutral_50_50?: boolean;
  xg_local?: number;
  xg_visitante?: number;
  tiros_claros_local?: number;
  tiros_claros_vis?: number;
  tiros_forzados_local?: number;
  tiros_forzados_vis?: number;
  faltas_local?: number;
  faltas_visitante?: number;
  posesion_local?: number;
  posesion_visitante?: number;
  datos?: Array<{
    id?: string | null;
    club_id?: string | null;
    lado?: string;
    nombre?: string;
    pos?: string;
    min?: number;
    nota?: number;
  }>;
  mvp?: {
    nombre?: string;
    pos?: string;
    club_id?: string | null;
    nota?: number;
  } | null;
  local?: {
    dibujo?: string;
    titulares?: Array<{ pos?: string; nombre?: string; nota?: number }>;
  };
  visitante?: {
    dibujo?: string;
    titulares?: Array<{ pos?: string; nombre?: string; nota?: number }>;
  };
}

export interface PartidoFichaClasicaInput {
  id?: string;
  local_id?: string;
  visitante_id?: string;
  goles_local?: number;
  goles_visitante?: number;
  penales_local?: number | null;
  penales_visitante?: number | null;
  fase?: string;
  jornada?: number;
  cronica?: EventoCronicaPartido[] | null;
  resumen_estadisticas?: Record<string, unknown> | null;
}

const REGEX_FALSA_LESION_INICIO = /alarma\s+m[eé]dica|siente\s+una\s+molestia/i;

export function filtrarEventosCronicaSeguros(cronica?: EventoCronicaPartido[] | null): EventoCronicaPartido[] {
  if (!Array.isArray(cronica)) return [];
  const salida: EventoCronicaPartido[] = [];
  for (let i = 0; i < cronica.length; i += 1) {
    const ev = cronica[i];
    if (!ev || typeof ev !== 'object') continue;
    const tipo = String(ev.tipo || '').toUpperCase();
    if (
      ev.lado === 'SYS' ||
      !tipo ||
      tipo === 'VALORACIONES' ||
      tipo === 'META_ESTADIO' ||
      tipo === 'META_XG' ||
      tipo === 'META_FORMACIONES'
    ) {
      continue;
    }
    const minNum = Number(ev.min || 0);
    if (minNum === 0 && REGEX_FALSA_LESION_INICIO.test(`${ev.titulo || ''} ${ev.texto || ''} ${ev.motivo || ''}`)) {
      continue;
    }
    if (tipo === 'LESION') {
      const jug = String(ev.jugador || '').trim();
      if (minNum < 3 || !jug || jug.toLowerCase() === 'jugador') continue;
    }
    salida.push(ev);
  }
  return salida;
}

function formatearGolFicha(ev: EventoCronicaPartido): string {
  const min = Number(ev.min || 0);
  const jug = String(ev.jugador || 'Jugador').trim();
  if (ev.sub === 'PENAL') return `${min}' Gol ${jug} (pen.)`;
  if (ev.asistencia) return `${min}' Gol ${jug} (asist. ${String(ev.asistencia).trim()})`;
  return `${min}' Gol ${jug}`;
}

function describirEventoCronologia(ev: EventoCronicaPartido, clubLocal: string, clubVisitante: string): { titulo: string; texto: string } | null {
  const tipo = String(ev.tipo || '').toUpperCase();
  const min = Number(ev.min || 0);
  const club = ev.lado === 'L' ? clubLocal : clubVisitante;
  if (tipo === 'GOL') {
    return {
      titulo: `Gol de ${club}`,
      texto: formatearGolFicha(ev),
    };
  }
  if (tipo === 'TARJETA') {
    const esRoja = ev.tarjeta === 'ROJA';
    return {
      titulo: esRoja ? `Expulsión en ${club}` : `Amonestación en ${club}`,
      texto: `${ev.jugador || 'Jugador'}${ev.motivo ? ` (${ev.motivo})` : ''}`,
    };
  }
  if (tipo === 'CAMBIO') {
    return {
      titulo: `Cambio en ${club}`,
      texto: `Sale ${ev.sale || '-'} → Entra ${ev.entra || '-'}${ev.motivo ? ` · ${ev.motivo}` : ''}`,
    };
  }
  if (tipo === 'LESION') {
    const jug = String(ev.jugador || '').trim();
    if (min < 3 || !jug || jug.toLowerCase() === 'jugador') return null;
    const reemplazo = String(ev.reemplazo || ev.entra || '').trim();
    return {
      titulo: `Lesión en ${club}: ${jug}`,
      texto: `${jug} deja el campo por ${ev.motivo || ev.gravedad || 'molestia física'}.${reemplazo ? ` Ingresa ${reemplazo}.` : ''}`,
    };
  }
  if (tipo === 'BALON_PARADO' || tipo === 'OCASION' || tipo === 'DT_LECTURA' || tipo === 'LLAMADO_DT' || tipo === 'CLIMA_CESPED' || tipo === 'NERVIOSISMO') {
    return {
      titulo: ev.titulo || (ev.sub === 'CAPITAN' ? `Voz de mando (${club})` : `Incidencia en ${club}`),
      texto: ev.texto || ev.motivo || `${club} protagoniza una acción destacada al minuto ${min}'.`,
    };
  }
  return null;
}

export function FichaClasicaPartido({
  partido,
  nombreLocal,
  nombreVisitante,
  escudoLocal,
  escudoVisitante,
  competicionLabel,
}: {
  partido: PartidoFichaClasicaInput;
  nombreLocal: string;
  nombreVisitante: string;
  escudoLocal?: string | null;
  escudoVisitante?: string | null;
  competicionLabel?: string;
}) {
  const [formacionesAbiertas, setFormacionesAbiertas] = useState(false);
  const [cronologiaAbierta, setCronologiaAbierta] = useState(false);

  const resumen = useMemo(() => {
    const raw =
      Array.isArray(partido.cronica) && partido.cronica.length > 0
        ? partido.cronica
        : reconstruirCronicaDesdeIncTs(partido.resumen_estadisticas, partido.local_id, partido.visitante_id);
    let metaEstadio: EventoCronicaPartido | null = null;
    let metaXg: EventoCronicaPartido | null = null;
    let metaFormaciones: EventoCronicaPartido | null = null;
    let valBlock: EventoCronicaPartido | null = null;
    const golesL: EventoCronicaPartido[] = [];
    const golesV: EventoCronicaPartido[] = [];
    const tarjetasL: EventoCronicaPartido[] = [];
    const tarjetasV: EventoCronicaPartido[] = [];
    const cambiosL: EventoCronicaPartido[] = [];
    const cambiosV: EventoCronicaPartido[] = [];
    const notasL = new Map<string, number>();
    const notasV = new Map<string, number>();
    const lesionesMap = new Map<string, EventoCronicaPartido>();
    const eventosFiltrados: EventoCronicaPartido[] = [];
    let llegadasRawL = 0;
    let llegadasRawV = 0;
    let faltasL = 0;
    let faltasV = 0;

    for (let i = 0; i < raw.length; i += 1) {
      const ev = raw[i];
      if (!ev || typeof ev !== 'object') continue;
      const tipo = String(ev.tipo || '').toUpperCase();
      if (tipo === 'META_ESTADIO') {
        metaEstadio = ev;
        continue;
      }
      if (tipo === 'META_XG') {
        metaXg = ev;
        continue;
      }
      if (tipo === 'META_FORMACIONES') {
        metaFormaciones = ev;
        continue;
      }
      if (tipo === 'VALORACIONES' && Array.isArray(ev.datos)) {
        valBlock = ev;
        for (let j = 0; j < ev.datos.length; j += 1) {
          const d = ev.datos[j];
          if (!d?.nombre || !Number.isFinite(Number(d.nota))) continue;
          if (d.lado === 'L' || (partido.local_id && d.club_id === partido.local_id)) notasL.set(d.nombre, Number(d.nota));
          else notasV.set(d.nombre, Number(d.nota));
        }
        continue;
      }
      if (ev.lado === 'SYS' || !tipo) continue;
      const minNum = Number(ev.min || 0);
      if (minNum === 0 && REGEX_FALSA_LESION_INICIO.test(`${ev.titulo || ''} ${ev.texto || ''} ${ev.motivo || ''}`)) {
        continue;
      }
      if (tipo === 'LESION') {
        const jug = String(ev.jugador || '').trim();
        if (minNum < 3 || !jug || jug.toLowerCase() === 'jugador') continue;
        lesionesMap.set(`${ev.lado}|${minNum}|${jug}`, { ...ev });
        eventosFiltrados.push(lesionesMap.get(`${ev.lado}|${minNum}|${jug}`) as EventoCronicaPartido);
        continue;
      }

      const esLoc = ev.lado === 'L';
      if (tipo === 'GOL') {
        (esLoc ? golesL : golesV).push(ev);
        if (esLoc) llegadasRawL += 1;
        else llegadasRawV += 1;
        if (ev.sub === 'PENAL' || ev.sub === 'TIRO_LIBRE') {
          if (esLoc) faltasV += 1;
          else faltasL += 1;
        }
      } else if (tipo === 'TARJETA') {
        (esLoc ? tarjetasL : tarjetasV).push(ev);
        if (esLoc) faltasL += 1;
        else faltasV += 1;
      } else if (tipo === 'CAMBIO') {
        (esLoc ? cambiosL : cambiosV).push(ev);
      } else if (tipo === 'OCASION' && (ev.sub === 'PALO' || ev.sub === 'ATAJADA')) {
        if (esLoc) llegadasRawL += 1;
        else llegadasRawV += 1;
      } else if (tipo === 'BALON_PARADO') {
        if (esLoc) llegadasRawL += 1;
        else llegadasRawV += 1;
        if (ev.sub === 'TIRO_LIBRE' || ev.sub === 'PENAL') {
          if (esLoc) faltasV += 1;
          else faltasL += 1;
        }
      } else if (tipo === 'FALTA') {
        if (esLoc) faltasL += 1;
        else faltasV += 1;
      }
      eventosFiltrados.push(ev);
    }

    for (const c of cambiosL) {
      const les = lesionesMap.get(`L|${Number(c.min || 0)}|${c.sale || ''}`);
      if (les && !les.reemplazo && c.entra) les.reemplazo = c.entra;
    }
    for (const c of cambiosV) {
      const les = lesionesMap.get(`V|${Number(c.min || 0)}|${c.sale || ''}`);
      if (les && !les.reemplazo && c.entra) les.reemplazo = c.entra;
    }

    const ordenar = (a: EventoCronicaPartido, b: EventoCronicaPartido) => Number(a.min || 0) - Number(b.min || 0);
    golesL.sort(ordenar);
    golesV.sort(ordenar);
    tarjetasL.sort(ordenar);
    tarjetasV.sort(ordenar);
    cambiosL.sort(ordenar);
    cambiosV.sort(ordenar);
    eventosFiltrados.sort(ordenar);

    const tcL = Number(metaXg?.tiros_claros_local);
    const tfL = Number(metaXg?.tiros_forzados_local);
    const tcV = Number(metaXg?.tiros_claros_vis);
    const tfV = Number(metaXg?.tiros_forzados_vis);
    const tieneTirosMeta = Number.isFinite(tcL) && Number.isFinite(tfL) && Number.isFinite(tcV) && Number.isFinite(tfV);
    const tirosL = tieneTirosMeta ? Math.max(0, tcL + tfL) : llegadasRawL;
    const tirosV = tieneTirosMeta ? Math.max(0, tcV + tfV) : llegadasRawV;
    const tirosClarosL = tieneTirosMeta ? Math.max(0, tcL) : null;
    const tirosClarosV = tieneTirosMeta ? Math.max(0, tcV) : null;
    const xgL = Number.isFinite(Number(metaXg?.xg_local))
      ? Number(metaXg?.xg_local)
      : Math.max(Number(partido.goles_local || 0) * 0.65, tirosL * 0.09);
    const xgV = Number.isFinite(Number(metaXg?.xg_visitante))
      ? Number(metaXg?.xg_visitante)
      : Math.max(Number(partido.goles_visitante || 0) * 0.65, tirosV * 0.09);
    const faltasFinalL = Number.isFinite(Number(metaXg?.faltas_local)) ? Number(metaXg?.faltas_local) : faltasL;
    const faltasFinalV = Number.isFinite(Number(metaXg?.faltas_visitante)) ? Number(metaXg?.faltas_visitante) : faltasV;

    let posesionL = 50;
    if (Number.isFinite(Number(metaXg?.posesion_local))) {
      posesionL = Math.max(25, Math.min(75, Math.round(Number(metaXg?.posesion_local))));
    } else {
      const pL = xgL * 2.2 + tirosL * 0.65 + (cambiosL.length ? 0.2 : 0) + 1.25;
      const pV = xgV * 2.2 + tirosV * 0.65 + (cambiosV.length ? 0.2 : 0) + 1.0;
      const sum = pL + pV;
      posesionL = sum > 0 ? Math.max(30, Math.min(70, Math.round((pL / sum) * 100))) : 50;
    }
    const posesionV = 100 - posesionL;

    const pct = (a: number, b: number) => {
      const tot = Math.max(0, a) + Math.max(0, b);
      if (tot <= 0) return { pL: 50, pV: 50 };
      const pL = Math.round((Math.max(0, a) / tot) * 100);
      return { pL, pV: 100 - pL };
    };

    const mvp =
      valBlock?.mvp ||
      (valBlock?.datos?.length
        ? valBlock.datos.reduce((best, cur) => (Number(cur?.nota || 0) > Number(best?.nota || 0) ? cur : best), valBlock.datos[0])
        : null);

    const tieneFormaciones =
      Boolean(metaFormaciones) &&
      Array.isArray(metaFormaciones?.local?.titulares) &&
      metaFormaciones!.local!.titulares!.length === 11 &&
      Array.isArray(metaFormaciones?.visitante?.titulares) &&
      metaFormaciones!.visitante!.titulares!.length === 11;

    const cespedPct = Number(metaEstadio?.cesped_estado_pct ?? 90);
    const cespedEstado = cespedPct < 60 ? 'Césped pesado' : cespedPct < 78 ? 'Césped regular' : 'Buen estado';

    return {
      metaEstadio,
      metaFormaciones,
      tieneFormaciones,
      mvp,
      golesL,
      golesV,
      tarjetasL,
      tarjetasV,
      cambiosL,
      cambiosV,
      notasL,
      notasV,
      eventosFiltrados,
      posesionL,
      posesionV,
      tirosL,
      tirosV,
      tirosClarosL,
      tirosClarosV,
      xgL,
      xgV,
      faltasFinalL,
      faltasFinalV,
      barTiros: pct(tirosL, tirosV),
      barFaltas: pct(faltasFinalL, faltasFinalV),
      barXg: pct(xgL, xgV),
      cespedPct,
      cespedEstado,
    };
  }, [partido]);

  const gl = Number(partido.goles_local ?? 0);
  const gv = Number(partido.goles_visitante ?? 0);
  const tienePenales = partido.penales_local !== null && partido.penales_local !== undefined;

  return (
    <div className="space-y-3 text-slate-100">
      {competicionLabel ? (
        <p className="text-[11px] font-medium text-emerald-400">
          {competicionLabel}
          {partido.fase ? ` · ${partido.fase}` : ''}
          {partido.jornada ? ` · J${partido.jornada}` : ''}
        </p>
      ) : null}

      <div className="rounded-2xl bg-[#111926] border border-white/10 p-3.5 sm:p-4 space-y-3">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          <div className="flex items-center justify-end gap-2 min-w-0 text-right">
            <span className="text-xs sm:text-sm font-bold text-white truncate">{nombreLocal}</span>
            {escudoLocal ? <img src={escudoLocal} alt={nombreLocal} className="w-9 h-9 object-contain shrink-0" /> : null}
          </div>
          <div className="text-center shrink-0 px-2">
            <p className="font-mono text-2xl sm:text-3xl font-extrabold text-white tabular-nums leading-none">
              {gl} - {gv}
            </p>
            {tienePenales ? (
              <p className="text-[10px] text-amber-300 font-mono mt-1 tabular-nums">
                Pen. {partido.penales_local} - {partido.penales_visitante}
              </p>
            ) : (
              <p className="text-[10px] text-slate-500 uppercase tracking-wider mt-1">Final</p>
            )}
          </div>
          <div className="flex items-center justify-start gap-2 min-w-0 text-left">
            {escudoVisitante ? <img src={escudoVisitante} alt={nombreVisitante} className="w-9 h-9 object-contain shrink-0" /> : null}
            <span className="text-xs sm:text-sm font-bold text-white truncate">{nombreVisitante}</span>
          </div>
        </div>

        <div className="space-y-1 pt-1">
          <div className="flex items-center justify-between text-[11px] tabular-nums">
            <span className="font-semibold text-emerald-300">{resumen.posesionL}%</span>
            <span className="text-[10px] uppercase tracking-wider text-slate-400">Posesión</span>
            <span className="font-semibold text-sky-300">{resumen.posesionV}%</span>
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden bg-slate-800 flex">
            <div className="h-full bg-emerald-500" style={{ width: `${resumen.posesionL}%` }} />
            <div className="h-full bg-sky-500" style={{ width: `${resumen.posesionV}%` }} />
          </div>
        </div>

        {(() => {
          const resObj = (partido as Record<string, unknown>).resumen_estadisticas;
          const rawNeutral = resObj && typeof resObj === 'object' && !Array.isArray(resObj)
            ? (resObj as Record<string, unknown>)._neutral
            : null;
          if (!Array.isArray(rawNeutral) || rawNeutral.length < 4) return null;
          const pubA = Math.max(0, Math.round(Number(rawNeutral[0] || 0)));
          const pubB = Math.max(0, Math.round(Number(rawNeutral[1] || 0)));
          const pctA = Math.round(Number(rawNeutral[2] || 50));
          const pctB = Math.round(Number(rawNeutral[3] || 50));
          return (
            <div className="space-y-1 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-x-2 text-[10px] text-slate-300 tabular-nums">
                <span className="truncate"><strong className="text-emerald-300">{nombreLocal}</strong>: {pubA.toLocaleString('es-AR')} ({pctA} %)</span>
                <span className="truncate"><strong className="text-sky-300">{nombreVisitante}</strong>: {pubB.toLocaleString('es-AR')} ({pctB} %)</span>
              </div>
              <div className="h-1.5 w-full rounded-full overflow-hidden bg-slate-800 flex">
                <div className="h-full bg-emerald-500" style={{ width: `${pctA}%` }} />
                <div className="h-full bg-sky-500" style={{ width: `${pctB}%` }} />
              </div>
            </div>
          );
        })()}

        <div className="grid grid-cols-2 gap-3 sm:gap-5 pt-2.5 border-t border-white/10">
          <div className="space-y-1.5 text-left">
            {resumen.golesL.map((g, i) => (
              <p key={`gl-${i}`} className="text-[11px] sm:text-xs text-slate-100 leading-snug tabular-nums">
                <span data-jugador-nombre={g.jugador || ''} className="cursor-pointer hover:text-emerald-300 underline decoration-white/15 underline-offset-2">
                  {formatearGolFicha(g)}
                </span>
              </p>
            ))}
            {resumen.tarjetasL.map((t, i) => (
              <div key={`tl-${i}`} className="flex items-center gap-1.5 text-[11px] text-slate-300 tabular-nums">
                <span className={`inline-block w-2 h-2.5 rounded-[2px] shrink-0 ${t.tarjeta === 'ROJA' ? 'bg-rose-500' : 'bg-amber-400'}`} />
                <span data-jugador-nombre={t.jugador || ''} className="cursor-pointer hover:text-emerald-300 underline decoration-white/15 underline-offset-2">
                  {t.jugador || 'Jugador'} {Number(t.min || 0)}&apos;
                </span>
              </div>
            ))}
            {resumen.cambiosL.length > 0 ? (
              <div className="pt-0.5 border-t border-white/5 space-y-0.5">
                {resumen.cambiosL.map((c, i) => (
                  <p key={`cl-${i}`} className="text-[10.5px] text-slate-400 leading-snug tabular-nums">
                    {Number(c.min || 0)}&apos; Sale{' '}
                    <span data-jugador-nombre={c.sale || ''} className="cursor-pointer hover:text-emerald-300">{c.sale || '-'}</span> → Entra{' '}
                    <span data-jugador-nombre={c.entra || ''} className="cursor-pointer hover:text-emerald-300">{c.entra || '-'}</span>
                  </p>
                ))}
              </div>
            ) : null}
            {resumen.golesL.length === 0 && resumen.tarjetasL.length === 0 && resumen.cambiosL.length === 0 ? (
              <p className="text-[11px] text-slate-500">Sin incidencias</p>
            ) : null}
          </div>

          <div className="space-y-1.5 text-right border-l border-white/10 pl-3 sm:pl-5">
            {resumen.golesV.map((g, i) => (
              <p key={`gv-${i}`} className="text-[11px] sm:text-xs text-slate-100 leading-snug tabular-nums">
                <span data-jugador-nombre={g.jugador || ''} className="cursor-pointer hover:text-emerald-300 underline decoration-white/15 underline-offset-2">
                  {formatearGolFicha(g)}
                </span>
              </p>
            ))}
            {resumen.tarjetasV.map((t, i) => (
              <div key={`tv-${i}`} className="flex items-center justify-end gap-1.5 text-[11px] text-slate-300 tabular-nums">
                <span data-jugador-nombre={t.jugador || ''} className="cursor-pointer hover:text-emerald-300 underline decoration-white/15 underline-offset-2">
                  {t.jugador || 'Jugador'} {Number(t.min || 0)}&apos;
                </span>
                <span className={`inline-block w-2 h-2.5 rounded-[2px] shrink-0 ${t.tarjeta === 'ROJA' ? 'bg-rose-500' : 'bg-amber-400'}`} />
              </div>
            ))}
            {resumen.cambiosV.length > 0 ? (
              <div className="pt-0.5 border-t border-white/5 space-y-0.5">
                {resumen.cambiosV.map((c, i) => (
                  <p key={`cv-${i}`} className="text-[10.5px] text-slate-400 leading-snug tabular-nums">
                    {Number(c.min || 0)}&apos; Sale{' '}
                    <span data-jugador-nombre={c.sale || ''} className="cursor-pointer hover:text-emerald-300">{c.sale || '-'}</span> → Entra{' '}
                    <span data-jugador-nombre={c.entra || ''} className="cursor-pointer hover:text-emerald-300">{c.entra || '-'}</span>
                  </p>
                ))}
              </div>
            ) : null}
            {resumen.golesV.length === 0 && resumen.tarjetasV.length === 0 && resumen.cambiosV.length === 0 ? (
              <p className="text-[11px] text-slate-500">Sin incidencias</p>
            ) : null}
          </div>
        </div>

        <div className="pt-3 border-t border-white/10 space-y-2.5 text-[11px]">
          <div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 tabular-nums mb-1">
              <span className="font-semibold text-white">
                {resumen.tirosL}
                {resumen.tirosClarosL !== null ? <span className="text-slate-400 font-normal"> ({resumen.tirosClarosL} al arco)</span> : null}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 text-center">Tiros / Llegadas</span>
              <span className="font-semibold text-white text-right">
                {resumen.tirosClarosV !== null ? <span className="text-slate-400 font-normal">({resumen.tirosClarosV} al arco) </span> : null}
                {resumen.tirosV}
              </span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden bg-slate-800 flex gap-0.5">
              <div className="h-full bg-emerald-500/85" style={{ width: `${resumen.barTiros.pL}%` }} />
              <div className="h-full bg-sky-500/85" style={{ width: `${resumen.barTiros.pV}%` }} />
            </div>
          </div>

          <div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 tabular-nums mb-1">
              <span className="font-semibold text-white">{resumen.faltasFinalL}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 text-center">Faltas cometidas</span>
              <span className="font-semibold text-white text-right">{resumen.faltasFinalV}</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden bg-slate-800 flex gap-0.5">
              <div className="h-full bg-amber-400/80" style={{ width: `${resumen.barFaltas.pL}%` }} />
              <div className="h-full bg-slate-400/75" style={{ width: `${resumen.barFaltas.pV}%` }} />
            </div>
          </div>

          <div>
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 tabular-nums mb-1">
              <span className="font-semibold text-white">{resumen.xgL.toFixed(2)}</span>
              <span className="text-[10px] uppercase tracking-wider text-slate-400 text-center">xG</span>
              <span className="font-semibold text-white text-right">{resumen.xgV.toFixed(2)}</span>
            </div>
            <div className="h-1.5 rounded-full overflow-hidden bg-slate-800 flex gap-0.5">
              <div className="h-full bg-emerald-400/85" style={{ width: `${resumen.barXg.pL}%` }} />
              <div className="h-full bg-sky-400/85" style={{ width: `${resumen.barXg.pV}%` }} />
            </div>
          </div>
        </div>
      </div>

      {resumen.metaEstadio || resumen.mvp ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
          {resumen.metaEstadio ? (
            <>
              <div className="p-2.5 rounded-xl bg-[#141d2b] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  {resumen.metaEstadio.es_estadio_neutral ? 'Estadio neutral' : 'Estadio'}
                </p>
                <p className="font-semibold text-white truncate">{resumen.metaEstadio.estadio_nombre || 'Estadio'}</p>
                <p className="text-[10px] text-slate-400 tabular-nums">
                  Cap. {Number(resumen.metaEstadio.capacidad || 0).toLocaleString('es-AR')}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#141d2b] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Asistencia</p>
                <p className="font-semibold text-white tabular-nums">
                  {Number(resumen.metaEstadio.concurrencia || 0).toLocaleString('es-AR')} ({resumen.metaEstadio.ocupacion_pct || 0}%)
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#141d2b] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">
                  {resumen.metaEstadio.reparto_neutral_50_50 ? 'Recaudación (50/50)' : 'Recaudación'}
                </p>
                <p className="font-semibold text-emerald-300 tabular-nums">
                  ${Number(resumen.metaEstadio.recaudacion_total ?? resumen.metaEstadio.recaudacion ?? 0).toLocaleString('es-AR')}
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-[#141d2b] border border-white/10">
                <p className="text-[10px] uppercase tracking-wider text-slate-400">Campo de juego</p>
                <p className={`font-semibold tabular-nums ${resumen.cespedPct < 60 ? 'text-amber-300' : 'text-emerald-300'}`}>
                  {resumen.cespedPct}% · {resumen.cespedEstado}
                </p>
              </div>
            </>
          ) : null}
          {resumen.mvp ? (
            <div className={`p-2.5 rounded-xl bg-amber-950/25 border border-amber-500/35 flex items-center justify-between gap-2 ${resumen.metaEstadio ? 'col-span-2 sm:col-span-2' : 'col-span-2 sm:col-span-3'}`}>
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">Jugador del partido (MVP)</p>
                <p className="font-semibold text-white truncate">
                  <span data-jugador-nombre={resumen.mvp.nombre || ''} className="cursor-pointer hover:text-emerald-300 underline decoration-white/20 underline-offset-2">
                    {resumen.mvp.nombre}
                  </span>{' '}
                  <span className="text-slate-400 font-normal">({resumen.mvp.pos || 'MED'})</span>
                </p>
              </div>
              <span className="font-mono text-base font-bold text-amber-300 tabular-nums shrink-0">
                {Number(resumen.mvp.nota || 7).toFixed(1)}
              </span>
            </div>
          ) : null}
        </div>
      ) : null}

      {resumen.tieneFormaciones ? (
        <div className="rounded-xl bg-[#141d2b] border border-white/10">
          <button
            type="button"
            onClick={() => setFormacionesAbiertas((prev) => !prev)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200"
          >
            <span>
              Formaciones ({resumen.metaFormaciones?.local?.dibujo || '4-4-2'} vs {resumen.metaFormaciones?.visitante?.dibujo || '4-4-2'})
            </span>
            <span className="text-slate-400 text-[11px]">{formacionesAbiertas ? '▴' : '▾'}</span>
          </button>
          {formacionesAbiertas ? (
            <div className="px-3.5 pb-3 pt-2 border-t border-white/10 grid grid-cols-2 gap-3 sm:gap-5">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold text-emerald-300 pb-1 border-b border-white/10">
                  Esquema {resumen.metaFormaciones?.local?.dibujo || '4-4-2'}
                </p>
                {(resumen.metaFormaciones?.local?.titulares || []).map((j, i) => {
                  const nota = j.nota ?? resumen.notasL.get(j.nombre || '');
                  return (
                    <div key={`fl-${i}`} className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span data-jugador-nombre={j.nombre || ''} className="truncate text-slate-100 cursor-pointer hover:text-emerald-300">
                        <span className="text-[9px] font-mono text-slate-400 mr-1.5">{j.pos || 'MED'}</span>
                        {j.nombre}
                      </span>
                      {Number.isFinite(Number(nota)) ? <span className="font-mono text-[10px] text-amber-300 shrink-0">{Number(nota).toFixed(1)}</span> : null}
                    </div>
                  );
                })}
                {resumen.cambiosL.length > 0 ? (
                  <div className="pt-1 mt-1 border-t border-white/5 space-y-0.5">
                    {resumen.cambiosL.map((c, i) => (
                      <div key={`fcl-${i}`} className="flex items-center justify-between gap-2 text-[10.5px] text-slate-400 tabular-nums">
                        <span data-jugador-nombre={c.entra || ''} className="truncate cursor-pointer hover:text-emerald-300">↑ {c.entra || '-'}</span>
                        <span className="font-mono shrink-0">{Number(c.min || 0)}&apos;</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>

              <div className="space-y-1 border-l border-white/10 pl-3 sm:pl-5">
                <p className="text-[11px] font-semibold text-sky-300 pb-1 border-b border-white/10">
                  Esquema {resumen.metaFormaciones?.visitante?.dibujo || '4-4-2'}
                </p>
                {(resumen.metaFormaciones?.visitante?.titulares || []).map((j, i) => {
                  const nota = j.nota ?? resumen.notasV.get(j.nombre || '');
                  return (
                    <div key={`fv-${i}`} className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
                      <span data-jugador-nombre={j.nombre || ''} className="truncate text-slate-100 cursor-pointer hover:text-emerald-300">
                        <span className="text-[9px] font-mono text-slate-400 mr-1.5">{j.pos || 'MED'}</span>
                        {j.nombre}
                      </span>
                      {Number.isFinite(Number(nota)) ? <span className="font-mono text-[10px] text-amber-300 shrink-0">{Number(nota).toFixed(1)}</span> : null}
                    </div>
                  );
                })}
                {resumen.cambiosV.length > 0 ? (
                  <div className="pt-1 mt-1 border-t border-white/5 space-y-0.5">
                    {resumen.cambiosV.map((c, i) => (
                      <div key={`fcv-${i}`} className="flex items-center justify-between gap-2 text-[10.5px] text-slate-400 tabular-nums">
                        <span data-jugador-nombre={c.entra || ''} className="truncate cursor-pointer hover:text-emerald-300">↑ {c.entra || '-'}</span>
                        <span className="font-mono shrink-0">{Number(c.min || 0)}&apos;</span>
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      <div className="rounded-xl bg-[#141d2b] border border-white/10">
        <button
          type="button"
          onClick={() => setCronologiaAbierta((prev) => !prev)}
          className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-slate-200"
        >
          <span>Cronología minuto a minuto ({resumen.eventosFiltrados.length})</span>
          <span className="text-slate-400 text-[11px]">{cronologiaAbierta ? '▴' : '▾'}</span>
        </button>
        {cronologiaAbierta ? (
          <div className="px-3 pb-3 pt-2 border-t border-white/10 space-y-2 max-h-[46vh] overflow-y-auto">
            {resumen.eventosFiltrados.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center">Sin incidencias registradas en este encuentro.</p>
            ) : (
              resumen.eventosFiltrados.map((ev, i) => {
                const desc = describirEventoCronologia(ev, nombreLocal, nombreVisitante);
                if (!desc) return null;
                return (
                  <div key={`ev-${i}`} className="p-2.5 rounded-xl bg-black/25 border border-white/10 flex items-start gap-2.5 text-xs">
                    <span className="font-mono font-bold text-emerald-400 w-8 shrink-0 pt-0.5 tabular-nums">{Number(ev.min || 0)}&apos;</span>
                    <div className="min-w-0 flex-1">
                      <p className="text-white font-semibold leading-snug">{desc.titulo}</p>
                      <p className="text-[11px] text-slate-300 leading-relaxed mt-0.5">{desc.texto}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function formatearRestanteSegundos(iso?: string | null): string {
  if (!iso) return '--:--:--';
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return '--:--:--';
  const diff = Math.max(0, ts - Date.now());
  if (diff <= 0) return '00:00:00';
  const h = Math.floor(diff / 3600000);
  const m = Math.floor((diff % 3600000) / 60000);
  const s = Math.floor((diff % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function RelojCalendarioRegresivo({
  proximoTickIso,
  pausado = false,
}: {
  proximoTickIso?: string | null;
  pausado?: boolean;
}) {
  const [texto, setTexto] = useState<string>(() =>
    pausado ? 'Pausado' : formatearRestanteSegundos(proximoTickIso)
  );

  useEffect(() => {
    if (pausado) {
      setTexto('Pausado');
      return;
    }
    const actualizar = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      setTexto(formatearRestanteSegundos(proximoTickIso));
    };
    actualizar();
    const id = window.setInterval(actualizar, 1000);
    const onVis = () => {
      if (typeof document !== 'undefined' && !document.hidden) actualizar();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [proximoTickIso, pausado]);

  return <strong className="font-mono text-slate-200 tabular-nums">{texto}</strong>;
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
  const correosVestuario = Array.isArray(safe?.correos_vestuario) ? safe.correos_vestuario.filter(Boolean) : [];
  const correoPendiente = correosVestuario.find((c) => !c?.respondido) || correosVestuario[0] || null;
  const xgUltimo = safe?.xg_ultimo_partido || null;
  const noticias = Array.isArray(safe?.noticias) ? safe.noticias : [];
  const eventos = Array.isArray(safe?.eventos) ? safe.eventos : [];
  const boletin = [...noticias, ...eventos].filter(Boolean);

  const transmisionVivo = safe?.vivo_actual || safe?.transmision_vivo || null;
  const jornadaActPanel = Number(safe?.jornada_actual || 1);
  const vivoEsDeJornadaAnterior = Boolean(
    transmisionVivo &&
      !transmisionVivo.es_pretemporada &&
      Number(transmisionVivo.jornada || 0) > 0 &&
      Number(transmisionVivo.jornada) < jornadaActPanel
  );
  const vivoActivoPanel = Boolean(
    transmisionVivo &&
      !vivoEsDeJornadaAnterior &&
      transmisionVivo.activa !== false &&
      Number(transmisionVivo.duracion_ms || 0) > 0 &&
      Number(transmisionVivo.inicio_ms || transmisionVivo.iniciada_en_ms || 0) > 0 &&
      Date.now() - Number(transmisionVivo.inicio_ms || transmisionVivo.iniciada_en_ms || 0) <
        Math.max(1000, Number(transmisionVivo.duracion_ms || 90000))
  );
  const minVivoPanel = vivoActivoPanel
    ? Math.max(
        0,
        Math.min(
          90,
          Math.floor(
            (Math.max(0, Date.now() - Number(transmisionVivo?.inicio_ms || transmisionVivo?.iniciada_en_ms || 0)) /
              Math.max(1000, Number(transmisionVivo?.duracion_ms || 90000))) *
              90
          )
        )
      )
    : 0;

  const cal = safe?.calendario || null;
  const diasCalCortos = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
  const mesesCalCortos = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
  const fechaCalLabel = cal
    ? (() => {
        const dNom = diasCalCortos[Math.max(0, Math.min(6, Number(cal.dia_semana_idx || 0)))] || 'Lun';
        const [, mm, dd] = String(cal.fecha_virtual_iso || '2026-04-15').split('-').map(Number);
        const mNom = mesesCalCortos[Math.max(0, Math.min(11, (mm || 1) - 1))] || 'Ene';
        const tNom = cal.tipo_dia === 'COPA' ? 'Copa' : cal.tipo_dia === 'LIGA' ? 'Liga' : 'Entreno';
        return `${dNom} ${dd || 1} ${mNom} · ${tNom}`;
      })()
    : '';
  const intervaloCalLabel = cal
    ? (() => {
        const m = Math.max(1, Math.round(Number(cal.intervalo_min || 120)));
        if (m % 60 === 0) return `${m / 60} h / día virtual`;
        if (m > 60) return `${Math.floor(m / 60)} h ${m % 60} min / día virtual`;
        return `${m} min / día virtual`;
      })()
    : '';
  const proximoSaltoAr = cal?.proximo_tick_en
    ? (() => {
        const ts = Date.parse(cal.proximo_tick_en);
        if (!Number.isFinite(ts)) return '--:--';
        const ar = new Date(ts - 3 * 3600000);
        return `${String(ar.getUTCHours()).padStart(2, '0')}:${String(ar.getUTCMinutes()).padStart(2, '0')} hs`;
      })()
    : '--:--';

  return (
    <div className="space-y-4" data-admin-aprobado={usuarioEsAdminAprobado ? 'true' : 'false'}>
      {cal ? (
        <div
          className={`p-3 rounded-2xl border space-y-1.5 ${
            cal.pausado_inactividad ? 'bg-rose-950/25 border-rose-500/45' : 'bg-[#141d2b] border-white/10'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="text-xs font-bold text-amber-300">
                {fechaCalLabel} · Sem. {cal.semana_virtual}
              </span>
              {(cal.etapa_actual ||
                (pretemporada?.en_pretemporada
                  ? pretemporada?.es_mini_pretemporada
                    ? 'Mini Pretemporada'
                    : 'Pretemporada'
                  : null)) ? (
                <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-400/35 text-[10px] font-semibold text-emerald-200 truncate">
                  {cal.etapa_actual ||
                    (pretemporada?.es_mini_pretemporada ? 'Mini Pretemporada' : 'Pretemporada')}
                </span>
              ) : null}
            </div>
            <span
              className={`text-[10px] font-semibold px-2 py-0.5 rounded-lg border ${
                cal.pausado_inactividad
                  ? 'bg-rose-500/20 border-rose-400/40 text-rose-200'
                  : cal.en_pausa_nocturna
                  ? 'bg-indigo-500/20 border-indigo-400/35 text-indigo-200'
                  : 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
              }`}
            >
              {cal.pausado_inactividad
                ? 'Reloj pausado por inactividad'
                : cal.en_pausa_nocturna
                ? 'Pausa nocturna (22:00–08:00 GMT-3)'
                : 'Franja automática (08:00–22:00 GMT-3)'}
            </span>
          </div>
          <p className="text-[11px] text-slate-300">
            Horario del torneo (ficción): <strong className="text-white">{formatearHoraFicticiaTorneo(cal)}</strong> · Ritmo:{' '}
            <strong className="text-white">{intervaloCalLabel}</strong>
            {cal.redistribuido ? ' (redistribuido)' : ''}
          </p>
          <p className="text-[11px] px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 font-semibold">
            Hora real para entrar: {cal.proximo_tick_en ? formatearHoraRealConexionGmt3(cal.proximo_tick_en, Date.now(), 'Próximo salto hoy') : proximoSaltoAr} ·{' '}
            <RelojCalendarioRegresivo
              proximoTickIso={cal.proximo_tick_en}
              pausado={Boolean(cal.pausado_inactividad)}
            />
          </p>
        </div>
      ) : null}
      {Array.isArray(safe?.mi_calendario) && safe.mi_calendario.length > 0 ? (
        <div className="p-3 rounded-2xl bg-[#141d2b] border border-white/10 space-y-2">
          <p className="text-xs font-bold text-white">Mi Calendario</p>
          <div className="space-y-1.5">
            {safe.mi_calendario.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="px-2.5 py-2 rounded-xl bg-black/25 border border-white/5 flex items-center justify-between gap-2 text-[11px]"
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-slate-200 truncate">
                    <strong className="text-white">{item.fecha_virtual}</strong>
                  </p>
                  <p className="text-amber-300 font-semibold truncate">
                    {item.estado === 'PENDIENTE' ? `Hora real para entrar: ${item.hora_real_ar}` : item.hora_real_ar}
                  </p>
                  <p className="text-slate-300 truncate">
                    {item.comp_nombre} · vs <strong className="text-white">{item.rival_nombre}</strong> ({item.condicion})
                  </p>
                </div>
                <span className="text-[10px] font-semibold text-emerald-300 shrink-0">
                  {item.estado === 'FINAL' && item.marcador
                    ? item.marcador
                    : item.estado === 'EN_VIVO'
                    ? 'En vivo'
                    : 'Pendiente'}
                </span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
      {vivoActivoPanel && minVivoPanel < 90 ? (
        <div className="p-4 rounded-2xl bg-rose-950/35 border border-rose-500/45 space-y-1">
          <p className="text-xs text-rose-300 font-bold uppercase tracking-wider">
            En Vivo ·{' '}
            {transmisionVivo?.es_pretemporada
              ? `${transmisionVivo?.es_mini_pretemporada ? 'Mini Pretemporada' : transmisionVivo?.sponsor_nombre || 'Pretemporada'} J${transmisionVivo?.jornada || 1}/${transmisionVivo?.max_jornadas ?? (transmisionVivo?.es_mini_pretemporada ? 2 : 4)}`
              : `Jornada ${transmisionVivo?.jornada || 1}`}{' '}
            · {minVivoPanel}&apos; / 90&apos;
          </p>
          <p className="text-xs text-slate-300">
            Transmisión en curso desde el minuto 0. El marcador final y la tabla definitiva se revelan al llegar al minuto 90.
          </p>
        </div>
      ) : null}
      {pretemporada?.en_pretemporada ? (
        <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/40 space-y-1.5">
          {(() => {
            const maxJPreUi = Number(pretemporada?.max_jornadas ?? (pretemporada?.es_mini_pretemporada ? 2 : 4));
            const jPreUi = Math.min(maxJPreUi, Math.max(1, pretemporada?.jornada_pre ?? 1));
            const cuposMaxUi = pretemporada?.formato === 'LLAVE_2_SEM' ? Math.max(8, pretemporada?.cupos_disponibles ?? 8) : 4;
            return (
              <>
                <p className="text-xs text-emerald-300 font-semibold">
                  {pretemporada?.es_mini_pretemporada ? 'Mini Pretemporada' : 'Pretemporada'} J{jPreUi}/{maxJPreUi} ·{' '}
                  {pretemporada?.puede_inscribirse ? 'Inscripción abierta (reemplaza CPU)' : 'En curso'}
                </p>
                <p className="text-sm font-bold text-white">
                  {pretemporada?.sponsor_nombre || pretemporada?.titulo_copa || 'Elige tu Torneo de Pretemporada'}
                </p>
                {typeof pretemporada?.cupos_disponibles === 'number' ? (
                  <p className="text-xs text-slate-300">
                    Cupos disponibles: {pretemporada.cupos_disponibles}/{cuposMaxUi}
                  </p>
                ) : null}
              </>
            );
          })()}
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
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-emerald-400 font-semibold">{safe?.club_nombre || 'Por definir'}</p>
          <span className="text-xs font-bold text-white tabular-nums">Jornada {obtenerJornadaActivaUi(safe)}</span>
        </div>
        <p className="text-xs text-slate-300">
          {sponsorActivo
            ? `Sponsor activo: ${sponsorActivo.nombre} (${sponsorActivo.rubro})`
            : `Sin sponsor firmado · ${sponsorOfertas.length || SPONSORS_PERSONALIZADOS.length} firmas disponibles`}
        </p>
        <p className="text-sm font-bold text-white">
          {proximo?.local_nombre || 'Por definir'} vs {proximo?.visitante_nombre || 'Por definir'}
        </p>
        <p className="text-xs text-slate-400">
          {proximo?.competicion_nombre || 'Por definir'} · {proximo?.fase || 'Por definir'}
        </p>
        <div className="pt-1.5 border-t border-white/10 space-y-1 text-[11px]">
          <p className="text-slate-300">
            Horario del partido (ficción):{' '}
            <strong className="text-white">{formatearHoraFicticiaTorneo(cal, proximo?.fase)}</strong>
          </p>
          <p className="px-2 py-1 rounded-lg bg-amber-500/15 border border-amber-400/35 text-amber-200 font-semibold">
            Hora real para entrar:{' '}
            {safe?.horario_pactado
              ? formatearHoraRealConexionGmt3(safe.horario_pactado)
              : cal?.proximo_tick_en
              ? formatearHoraRealConexionGmt3(cal.proximo_tick_en)
              : horarioPactado}
          </p>
        </div>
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
          {typeof safe?.jornada_corte_tabla === 'number' && safe.jornada_corte_tabla > 0 ? (
            <p className="text-[11px] font-semibold text-emerald-400 pb-1 border-b border-white/10">
              Temp {safe?.temporada_actual ?? 1} · Jor {safe.jornada_corte_tabla}
            </p>
          ) : null}
          {tabla.map((row, idx) => (
            <div
              key={row?.club_id || `fila-${idx}`}
              className={`flex justify-between ${row?.descenso_zona_roja ? 'text-rose-300' : 'text-slate-200'}`}
            >
              <span>
                {row?.nombre || 'Por definir'}
                {row?.libre_en_jornada ? (
                  <span className="ml-1.5 px-1 py-0.5 rounded bg-slate-700/70 text-[9px] text-slate-300 font-semibold">
                    Libre
                  </span>
                ) : null}
              </span>
              <span>{row?.pts ?? 0} pts ({row?.pj ?? 0} PJ)</span>
            </div>
          ))}
        </div>
      ) : null}

      {correoPendiente ? (
        <div className="p-4 rounded-2xl bg-[#141d2b] border border-sky-500/35 space-y-1.5 text-xs">
          <p className="font-semibold text-sky-300">
            Correo de vestuario (DT {correoPendiente?.dt_nombre || 'DT'}): {correoPendiente?.asunto || 'Informe'}
          </p>
          <p className="text-slate-300">{correoPendiente?.mensaje || 'Sin novedades.'}</p>
        </div>
      ) : null}

      {xgUltimo ? (
        <div className="p-4 rounded-2xl bg-[#141d2b] border border-white/10 text-xs text-slate-300">
          xG: {(xgUltimo?.xg_local ?? 0).toFixed(2)} vs {(xgUltimo?.xg_visitante ?? 0).toFixed(2)} · Tiros claros:{' '}
          {xgUltimo?.tiros_claros_local ?? 0} vs {xgUltimo?.tiros_claros_vis ?? 0}
        </div>
      ) : null}

      {(() => {
        const safeRec = (safe || {}) as Record<string, unknown>;
        const cfgComp = (safeRec.config_competiciones && typeof safeRec.config_competiciones === 'object'
          ? safeRec.config_competiciones
          : {}) as Record<string, unknown>;
        const dirPres = (safeRec.directiva_presidente && typeof safeRec.directiva_presidente === 'object'
          ? safeRec.directiva_presidente
          : {}) as Record<string, unknown>;
        const estCfg = (safeRec.estadio_config && typeof safeRec.estadio_config === 'object'
          ? safeRec.estadio_config
          : {}) as Record<string, unknown>;
        const patCfg = (safeRec.patrocinio && typeof safeRec.patrocinio === 'object'
          ? safeRec.patrocinio
          : {}) as Record<string, unknown>;
        const cid = String(safeRec.club_id || '');
        const extraerLista = (fuente: unknown, tipoDef?: 'FILIAL' | 'MECENAS'): AcuerdoAfiliado[] => {
          if (!fuente) return [];
          if (Array.isArray(fuente)) {
            return fuente
              .filter((x): x is AcuerdoAfiliado => Boolean(x && typeof x === 'object'))
              .filter((x) => {
                const owner = String((x as unknown as Record<string, unknown>).club_origen_id || (x as unknown as Record<string, unknown>).owner_club_id || '');
                return !owner || !cid || owner === cid;
              })
              .map((x) => (tipoDef && !x.tipo ? { ...x, tipo: tipoDef } : x));
          }
          if (typeof fuente === 'object') {
            const obj = fuente as Record<string, unknown>;
            const porClub = cid && obj[cid] ? extraerLista(obj[cid], tipoDef) : [];
            const fil = Array.isArray(obj.filiales) ? extraerLista(obj.filiales, 'FILIAL') : [];
            const mec = Array.isArray(obj.mecenas) ? extraerLista(obj.mecenas, 'MECENAS') : [];
            return [...porClub, ...fil, ...mec];
          }
          return [];
        };
        const candidatos: AcuerdoAfiliado[] = [
          ...extraerLista(safe?.afiliados),
          ...extraerLista(cfgComp.convenios),
          ...extraerLista(cfgComp.convenios_filiales, 'FILIAL'),
          ...extraerLista(cfgComp.clubes_filiales, 'FILIAL'),
          ...extraerLista(cfgComp.mecenas, 'MECENAS'),
          ...extraerLista(dirPres.afiliados),
          ...extraerLista(dirPres.convenios),
          ...extraerLista(dirPres.convenios_filiales, 'FILIAL'),
          ...extraerLista(dirPres.clubes_filiales, 'FILIAL'),
          ...extraerLista(dirPres.mecenas, 'MECENAS'),
          ...extraerLista(estCfg.afiliados),
          ...extraerLista(estCfg.convenios),
          ...extraerLista(estCfg.clubes_filiales, 'FILIAL'),
          ...extraerLista(estCfg.mecenas, 'MECENAS'),
          ...extraerLista(patCfg.afiliados),
          ...extraerLista(patCfg.convenios),
          ...extraerLista(patCfg.mecenas, 'MECENAS'),
        ];
        const vistos = new Set<string>();
        const afiliadosLista = candidatos.filter((a) => {
          const k = String(a?.club_id || a?.club_nombre || a?.id || '').trim().toLowerCase();
          if (!k || vistos.has(k)) return false;
          vistos.add(k);
          return true;
        });
        return afiliadosLista.length > 0 ? (
          <div className="p-4 rounded-2xl bg-[#141d2b] border border-amber-500/30 space-y-1 text-xs text-amber-100">
            <p className="font-semibold text-amber-300">
              Convenios activos ({afiliadosLista.length}) · Temporadas en cargo: {safe?.temporadas_en_cargo ?? 1}
            </p>
            <p className="text-slate-300">
              {afiliadosLista
                .map((a) => `${a?.club_nombre || 'Club'} (${a?.tipo === 'MECENAS' ? 'Mecenas' : 'Filial'})`)
                .join(' · ')}
            </p>
          </div>
        ) : null;
      })()}

      {safe?.primera_b_federal_estado ? (
        <div className="p-3 rounded-2xl bg-[#141d2b] border border-amber-500/25 text-xs text-slate-300 flex items-center justify-between gap-2">
          <span>
            Primera B / Federal ({safe.primera_b_federal_estado.modo === 'ACTIVA' ? 'Activa' : 'Capa Liviana'})
          </span>
          <span className="text-amber-300 font-semibold">
            {safe.primera_b_federal_estado.campeon_nombre || 'En juego'}
          </span>
        </div>
      ) : null}

      {safe?.resumen_cesion ? (
        <div className={`p-3 rounded-2xl bg-[#141d2b] border text-xs ${safe.resumen_cesion.liga_chica ? 'border-amber-500/40 text-amber-100' : 'border-sky-500/30 text-slate-300'}`}>
          Préstamo ({safe.resumen_cesion.club_destino_nombre || 'Destino'}): {safe.resumen_cesion.pj ?? 0} PJ ·{' '}
          {safe.resumen_cesion.minutos ?? 0}' · {safe.resumen_cesion.goles ?? 0}G/{safe.resumen_cesion.asistencias ?? 0}A · Nota{' '}
          {(safe.resumen_cesion.nota_media ?? 6).toFixed(1)}
          {safe.resumen_cesion.liga_chica ? ' · División chica (×0.5)' : ''}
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

export default function App({
  perfil,
  inicioDatos,
  onRecargarDatos,
  onGuardarAlineacionSectores,
  onGuardarGrupoJugador,
  onGuardarPlanCambiosDt,
}: AuthGateProps) {
  const [modo, setModo] = useState<'login' | 'signup'>('login');
  const [tab, setTab] = useState<'resumen' | 'plantilla' | 'mercado' | 'club' | 'competiciones'>('resumen');
  const [compSubTab, setCompSubTab] = useState<'tabla' | 'llaves' | 'fixture' | 'estadisticas' | 'salon_fama'>('tabla');
  const [compStatsSubTab, setCompStatsSubTab] = useState<'goleadores' | 'asistencias' | 'mvp' | 'valoracion' | 'tarjetas'>('goleadores');
  const [hallSubTab, setHallSubTab] = useState<'podios' | 'historial_primera' | 'records'>('podios');
  const [hallPalmaresCompId, setHallPalmaresCompId] = useState<string>('');
  const [histPrimeraTempSel, setHistPrimeraTempSel] = useState<string>('ACUMULADO');
  const [competicionActivaId, setCompeticionActivaId] = useState<string>('');
  const [inicioSubtab, setInicioSubtab] = useState<'resumen' | 'pretemporada_vivo' | 'correos_dt'>('resumen');
  const [toastPresencia, setToastPresencia] = useState<string | null>(null);
  const [enviandoOferta, setEnviandoOferta] = useState<boolean>(false);
  const [avisoRedMercado, setAvisoRedMercado] = useState<string | null>(null);
  const [correosLocal, setCorreosLocal] = useState<CorreoVestuarioDT[]>(
    Array.isArray(inicioDatos?.correos_vestuario) ? inicioDatos.correos_vestuario : []
  );
  const [plantelSubtab, setPlantelSubtab] = useState<PlantelSubtab>('equipo');
  const [plantelFiltroGrupo, setPlantelFiltroGrupo] = useState<PlantelFiltroGrupo>('TODOS');
  const [gruposPlantelLocal, setGruposPlantelLocal] = useState<Record<string, GrupoPlantel>>({});
  const [ordenBancoLocal, setOrdenBancoLocal] = useState<Record<string, number>>({});
  const [planCambiosLocal, setPlanCambiosLocal] = useState<PlanCambiosDTConfig>(() =>
    normalizarPlanCambiosDtTs(inicioDatos?.dt_plan_cambios)
  );
  const [avisoPlanCambios, setAvisoPlanCambios] = useState<string | null>(null);
  const [gruposPlantelAbiertos, setGruposPlantelAbiertos] = useState<Record<GrupoPlantel, boolean>>({
    TITULAR: true,
    CONVOCADO: true,
    RESERVA: true,
  });
  const [plantelAvisoCupo, setPlantelAvisoCupo] = useState<string | null>(null);
  const [tacticaSeleccionadoId, setTacticaSeleccionadoId] = useState<string | null>(null);
  const [formacionActivaLocal, setFormacionActivaLocal] = useState<string>(() =>
    inicioDatos?.tactica && FORMACIONES_SECTORES[inicioDatos.tactica] ? inicioDatos.tactica : '4-4-2'
  );
  const [sectoresTacticaLocal, setSectoresTacticaLocal] = useState<Record<string, string>>(() => {
    const cid = inicioDatos?.club_id || '';
    const desdeDatos = cid ? inicioDatos?.config_competiciones?.alineacion_sectores?.[cid] : null;
    if (desdeDatos && typeof desdeDatos === 'object') return { ...desdeDatos };
    try {
      const raw = cid ? window.localStorage.getItem(`futcel_alineacion_sectores_${cid}`) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed as Record<string, string>;
      }
    } catch {
      // Sin almacenamiento local disponible
    }
    return {};
  });
  const [fichaActiva, setFichaActiva] = useState<(JugadorPlantelResumen & { es_respaldo?: boolean; fecha_llegada?: string; monto_acordado?: number; porcentaje_adquirido?: number }) | null>(null);
  const [fichaSubtab, setFichaSubtab] = useState<'perfil' | 'juego' | 'estado' | 'contrato'>('perfil');
  const rootAppRef = useRef<HTMLDivElement | null>(null);
  const swipeInicioRef = useRef<{ x: number; y: number } | null>(null);
  const temaClubMemo = useMemo(
    () => resolverTemaColoresClubTs(inicioDatos?.club_colores, '#10b981'),
    [inicioDatos?.club_colores]
  );
  useEffect(() => {
    const el = rootAppRef.current;
    if (!el) return;
    el.style.setProperty('--club-primario', temaClubMemo.primario);
    el.style.setProperty('--club-secundario', temaClubMemo.secundario);
  }, [temaClubMemo]);
  const [plantelFiltroPos, setPlantelFiltroPos] = useState<PlantelListaFiltroPos>('TODOS');
  const [plantelFiltroEdad, setPlantelFiltroEdad] = useState<PlantelListaFiltroEdad>('TODAS');
  const [plantelOrden, setPlantelOrden] = useState<PlantelListaOrden>('default');
  const [mercadoBusquedaInput, setMercadoBusquedaInput] = useState<string>('');
  const [mercadoBusquedaDebounced, setMercadoBusquedaDebounced] = useState<string>('');
  const [mercadoFiltroPos, setMercadoFiltroPos] = useState<PlantelListaFiltroPos>('TODOS');
  const [mercadoOrden, setMercadoOrden] = useState<'media_desc' | 'valor_asc' | 'edad_asc'>('media_desc');
  const [mercadoSubtab, setMercadoSubtab] = useState<'todos' | 'libres' | 'publicados' | 'pujas'>('todos');
  const [mercadoPagina, setMercadoPagina] = useState<number>(1);
  const presenciaVerificadaRef = useRef<Set<string>>(new Set());
  const avanceEnCursoRef = useRef<boolean>(false);
  const avanceDiaRef = useRef<boolean>(false);
  const [avanzandoDia, setAvanzandoDia] = useState<boolean>(false);
  const [inscripcionPreActiva, setInscripcionPreActiva] = useState<string>('');
  const [ofertaEmergente, setOfertaEmergente] = useState<OfertaEmergenteCardData | null>(null);
  const enviandoOfertaRef = useRef<boolean>(false);
  const clavesIdempotenciaRef = useRef<Record<string, string>>({});
  const respondiendoCorreoRef = useRef<Set<string>>(new Set());
  const ultimaEvalCalendarioRef = useRef<number>(0);
  const usuarioEsAdminAprobado = Boolean(perfil?.es_admin ?? false);
  const calFechaIsoKey = inicioDatos?.calendario?.fecha_virtual_iso || '';
  const calProximoTickKey = inicioDatos?.calendario?.proximo_tick_en || '';
  const calPausadoKey = Boolean(inicioDatos?.calendario?.pausado_inactividad);
  const jornadaActivaHdr = obtenerJornadaActivaUi(inicioDatos);

  // Enfriamiento mínimo de 5000 ms para evaluaciones automáticas del calendario (solo dependencias primitivas, nunca config_competiciones ni objeto calendario completo).
  useEffect(() => {
    if (!calProximoTickKey || calPausadoKey || avanceEnCursoRef.current) return;
    if (vivoEnPantallaRef.current && !vivoEnPantallaRef.current.cerradoPorUsuario) return;
    const ahoraMs = Date.now();
    if (ahoraMs - ultimaEvalCalendarioRef.current < 5000) return;
    const tsTick = Date.parse(calProximoTickKey);
    if (!Number.isFinite(tsTick) || ahoraMs < tsTick) return;
    ultimaEvalCalendarioRef.current = ahoraMs;
  }, [calFechaIsoKey, calProximoTickKey, calPausadoKey, jornadaActivaHdr]);

  // Debounce de 300 ms para el buscador de Mercado (resetea a página 1)
  useEffect(() => {
    const tId = window.setTimeout(() => {
      setMercadoBusquedaDebounced(mercadoBusquedaInput);
      setMercadoPagina(1);
    }, 300);
    return () => window.clearTimeout(tId);
  }, [mercadoBusquedaInput]);

  // Cálculos pesados memorizados con useMemo (solo cambian con datos fuente o filtros, nunca por ticks del reloj)
  const tablaPosicionesMemo = useMemo(() => {
    const rows = Array.isArray(inicioDatos?.tabla_resumida) ? inicioDatos.tabla_resumida : [];
    return rows.slice().sort((a, b) => Number(b?.pts || 0) - Number(a?.pts || 0));
  }, [inicioDatos?.tabla_resumida]);

  const promediosMemo = useMemo(() => {
    const rows = Array.isArray(inicioDatos?.promedios_tabla) ? inicioDatos.promedios_tabla : [];
    return rows.slice().sort((a, b) => Number(b?.promedio || 0) - Number(a?.promedio || 0));
  }, [inicioDatos?.promedios_tabla]);

  const estadisticasTorneoMemo = useMemo(() => {
    const rows = Array.isArray(inicioDatos?.estadisticas_torneo)
      ? inicioDatos.estadisticas_torneo.map(enriquecerEstadisticaTorneoTs)
      : [];
    return rows.slice().sort((a, b) => Number(b?.goles || 0) - Number(a?.goles || 0) || Number(b?.asistencias || 0) - Number(a?.asistencias || 0));
  }, [inicioDatos?.estadisticas_torneo]);

  // Torneos: calcular únicamente la competición seleccionada y la sub-pestaña visible.
  const competicionesDisponiblesMemo = useMemo(() => {
    if (tab !== 'competiciones') return [] as Array<{ id: string; nombre: string }>;
    const vistas = new Map<string, string>();
    const cal = Array.isArray(inicioDatos?.mi_calendario) ? inicioDatos.mi_calendario : [];
    for (const item of cal) {
      const nombre = String(item?.comp_nombre || '').trim();
      const id = nombre.toLowerCase();
      if (id && !vistas.has(id)) vistas.set(id, nombre);
    }
    const cierres = Array.isArray(inicioDatos?.cierres_competiciones) ? inicioDatos.cierres_competiciones : [];
    for (const c of cierres) {
      const nombre = String(c?.competicion_nombre || c?.competicion_id || '').trim();
      const id = String(c?.competicion_id || nombre).trim().toLowerCase();
      if (id && !vistas.has(id)) vistas.set(id, nombre);
    }
    if (vistas.size === 0) {
      vistas.set('primera_division', 'Primera División');
    }
    return Array.from(vistas.entries()).map(([id, nombre]) => ({ id, nombre }));
  }, [tab, inicioDatos?.mi_calendario, inicioDatos?.cierres_competiciones]);

  const competicionSeleccionadaMemo = useMemo(() => {
    if (tab !== 'competiciones' || competicionesDisponiblesMemo.length === 0) return null;
    return (
      competicionesDisponiblesMemo.find((c) => c.id === competicionActivaId) ||
      competicionesDisponiblesMemo[0]
    );
  }, [tab, competicionesDisponiblesMemo, competicionActivaId]);

  const torneosTablaMemo = useMemo(() => {
    if (tab !== 'competiciones' || compSubTab !== 'tabla' || !competicionSeleccionadaMemo) return [];
    return tablaPosicionesMemo;
  }, [tab, compSubTab, competicionSeleccionadaMemo, tablaPosicionesMemo]);

  const torneosFixtureMemo = useMemo(() => {
    if (tab !== 'competiciones' || compSubTab !== 'fixture' || !competicionSeleccionadaMemo) return [];
    const cal = Array.isArray(inicioDatos?.mi_calendario) ? inicioDatos.mi_calendario : [];
    const targetId = competicionSeleccionadaMemo.id;
    const filtrados = cal.filter((item) => {
      const itemId = String(item?.comp_nombre || '').trim().toLowerCase();
      return !itemId || itemId === targetId;
    });
    return filtrados.slice().sort((a, b) => Number(a?.jornada || 0) - Number(b?.jornada || 0));
  }, [tab, compSubTab, competicionSeleccionadaMemo, inicioDatos?.mi_calendario]);

  const torneosEstadisticasCalcMemo = useMemo(() => {
    if (tab !== 'competiciones' || compSubTab !== 'estadisticas' || !competicionSeleccionadaMemo) {
      return { rows: [] as EstadisticaTorneoJugador[], partidosConResumen: 0 };
    }
    return calcularEstadisticasCompeticionTs({
      compId: competicionSeleccionadaMemo.id,
      temporada: Number(inicioDatos?.temporada_actual || 1),
      partidos: inicioDatos?.partidos,
      jugadores: inicioDatos?.jugadores,
      participantes: inicioDatos?.participantes,
      clubes: inicioDatos?.clubes,
      configCompeticiones: inicioDatos?.config_competiciones || null,
      estadisticasPrecalculadas: estadisticasTorneoMemo,
    });
  }, [
    tab,
    compSubTab,
    competicionSeleccionadaMemo,
    inicioDatos?.temporada_actual,
    inicioDatos?.partidos,
    inicioDatos?.jugadores,
    inicioDatos?.participantes,
    inicioDatos?.clubes,
    inicioDatos?.config_competiciones,
    estadisticasTorneoMemo,
  ]);

  const torneosEstadisticasMemo = useMemo(() => {
    const { rows, partidosConResumen } = torneosEstadisticasCalcMemo;
    if (compStatsSubTab === 'goleadores') {
      return rows
        .filter((r) => Number(r.goles || 0) > 0)
        .sort((a, b) => Number(b.goles || 0) - Number(a.goles || 0) || Number(b.asistencias || 0) - Number(a.asistencias || 0) || Number(b.promedioValoracion || 0) - Number(a.promedioValoracion || 0))
        .slice(0, 20);
    }
    if (compStatsSubTab === 'asistencias') {
      return rows
        .filter((r) => Number(r.asistencias || 0) > 0)
        .sort((a, b) => Number(b.asistencias || 0) - Number(a.asistencias || 0) || Number(b.goles || 0) - Number(a.goles || 0) || Number(b.promedioValoracion || 0) - Number(a.promedioValoracion || 0))
        .slice(0, 20);
    }
    if (compStatsSubTab === 'mvp') {
      return rows
        .filter((r) => Number(r.goles || 0) > 0 || Number(r.asistencias || 0) > 0 || Number(r.promedioValoracion || 0) > 0 || Number(r.mvps || 0) > 0)
        .sort((a, b) => Number(b.puntajeMvp || 0) - Number(a.puntajeMvp || 0) || Number(b.promedioValoracion || 0) - Number(a.promedioValoracion || 0) || Number(b.goles || 0) - Number(a.goles || 0))
        .slice(0, 20);
    }
    if (compStatsSubTab === 'valoracion') {
      const minPjVal = partidosConResumen >= 5 ? 2 : 1;
      const conMin = rows.filter((r) => Number(r.pjVal || r.pj || 0) >= minPjVal && Number(r.promedioValoracion || 0) > 0);
      const base = conMin.length > 0
        ? conMin
        : rows.filter((r) => Number(r.pjVal || r.pj || 0) >= 1 && Number(r.promedioValoracion || 0) > 0);
      return base
        .sort((a, b) => Number(b.promedioValoracion || 0) - Number(a.promedioValoracion || 0) || Number(b.pjVal || 0) - Number(a.pjVal || 0) || Number(b.goles || 0) - Number(a.goles || 0))
        .slice(0, 20);
    }
    return rows
      .filter((r) => Number(r.amarillas || 0) > 0 || Number(r.rojas || 0) > 0)
      .sort((a, b) => Number(b.tarjetasPuntos || 0) - Number(a.tarjetasPuntos || 0) || Number(b.rojas || 0) - Number(a.rojas || 0) || Number(b.amarillas || 0) - Number(a.amarillas || 0))
      .slice(0, 20);
  }, [torneosEstadisticasCalcMemo, compStatsSubTab]);

  const salonFamaCompactoMemo = useMemo(() => {
    if (tab !== 'competiciones' || compSubTab !== 'salon_fama') return null;
    const rawSf = (inicioDatos?.config_competiciones as Record<string, unknown> | null | undefined)?.salon_fama;
    return normalizarYMigrarSalonFamaCompacto(rawSf);
  }, [tab, compSubTab, inicioDatos?.config_competiciones]);

  const temporadasHistorialPrimeraMemo = useMemo(() => {
    if (!salonFamaCompactoMemo) return [];
    return Object.keys(salonFamaCompactoMemo.historial_puntos_primera)
      .map(Number)
      .filter((n) => Number.isFinite(n) && n > 0)
      .sort((a, b) => b - a);
  }, [salonFamaCompactoMemo]);

  const acumuladoHistorialPrimeraMemo = useMemo(() => {
    if (!salonFamaCompactoMemo) return [];
    return calcularAcumuladoHistorialPrimera(salonFamaCompactoMemo.historial_puntos_primera);
  }, [salonFamaCompactoMemo]);

  const filasHistorialPrimeraMemo = useMemo(() => {
    if (!salonFamaCompactoMemo) return [];
    if (histPrimeraTempSel === 'ACUMULADO' || !salonFamaCompactoMemo.historial_puntos_primera[histPrimeraTempSel]) {
      return acumuladoHistorialPrimeraMemo;
    }
    return salonFamaCompactoMemo.historial_puntos_primera[histPrimeraTempSel].map(([nombre, pts, pj, dg]) => ({
      nombre,
      pts,
      pj,
      dg,
      temporadas: 1,
    }));
  }, [salonFamaCompactoMemo, histPrimeraTempSel, acumuladoHistorialPrimeraMemo]);

  const carreraFichaMemo = useMemo(() => {
    const filas = normalizarHistorialCarreraJugador(fichaActiva);
    return { filas, total: calcularTotalCarreraJugador(filas) };
  }, [fichaActiva]);

  const plantelConGrupoMemo = useMemo(() => {
    const base = Array.isArray(inicioDatos?.plantel_lista) ? inicioDatos.plantel_lista : [];
    const norm = base.map((raw) => normalizarJugadorBlindado(raw as unknown as Record<string, unknown>));
    // Respetar estrictamente grupos guardados en atributos.grupo_plantel; solo rellenar si ningún jugador sin titularidad tiene grupo explícito
    const noTitSinGrupo = norm
      .filter((j) => !j.titular && !j.grupo_plantel && !gruposPlantelLocal[j.id])
      .slice()
      .sort((a, b) => Number(b.media || 0) - Number(a.media || 0));
    const yaEnBanco = norm.filter((j) => (gruposPlantelLocal[j.id] || j.grupo_plantel) === 'CONVOCADO').length;
    const cupoRestante = Math.max(0, CUPO_CONVOCADOS_BANCO - yaEnBanco);
    const convDef = new Set(noTitSinGrupo.slice(0, cupoRestante).map((x) => x.id));
    return norm.map((j) => {
      const g: GrupoPlantel =
        gruposPlantelLocal[j.id] ||
        j.grupo_plantel ||
        (j.titular ? 'TITULAR' : convDef.has(j.id) ? 'CONVOCADO' : 'RESERVA');
      const ordLocal = ordenBancoLocal[j.id];
      const ordenBanco =
        g === 'CONVOCADO'
          ? (ordLocal !== undefined ? ordLocal : j.orden_banco ?? null)
          : null;
      return { ...j, grupo_plantel: g, titular: g === 'TITULAR', orden_banco: ordenBanco };
    });
  }, [inicioDatos?.plantel_lista, gruposPlantelLocal, ordenBancoLocal]);

  const moverJugadorDeGrupo = (jugadorId: string, destino: GrupoPlantel) => {
    const titCount = plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'TITULAR').length;
    const convLista = plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'CONVOCADO');
    const convCount = convLista.length;
    const actual = plantelConGrupoMemo.find((j) => j.id === jugadorId)?.grupo_plantel;
    if (actual === destino) return;
    if (destino === 'TITULAR' && titCount >= CUPO_TITULARES_MAX) {
      setPlantelAvisoCupo(`Límite de ${CUPO_TITULARES_MAX} Titulares alcanzado.`);
      return;
    }
    if (destino === 'CONVOCADO' && convCount >= CUPO_CONVOCADOS_BANCO) {
      setPlantelAvisoCupo(`Cupo completo (${CUPO_CONVOCADOS_BANCO} Suplentes).`);
      return;
    }
    setPlantelAvisoCupo(null);
    if (tacticaSeleccionadoId === jugadorId) setTacticaSeleccionadoId(null);
    const nuevoOrden = destino === 'CONVOCADO' ? convCount + 1 : null;
    setGruposPlantelLocal((prev) => ({ ...prev, [jugadorId]: destino }));
    setOrdenBancoLocal((prev) => {
      const next = { ...prev };
      if (nuevoOrden !== null) next[jugadorId] = nuevoOrden;
      else delete next[jugadorId];
      return next;
    });
    if (onGuardarGrupoJugador) {
      void onGuardarGrupoJugador([
        {
          id: jugadorId,
          titular: destino === 'TITULAR',
          grupo_plantel: grupoPlantelAAtributo(destino),
          orden_banco: nuevoOrden,
        },
      ]);
    }
  };

  const reordenarSuplente = (jugadorId: string, delta: -1 | 1) => {
    const ordenPosTac: Record<string, number> = { POR: 1, DEF: 2, MED: 3, DEL: 4 };
    const suplentes = plantelConGrupoMemo
      .filter((j) => j.grupo_plantel === 'CONVOCADO')
      .slice()
      .sort(
        (a, b) =>
          (a.orden_banco ?? 999) - (b.orden_banco ?? 999) ||
          (ordenPosTac[a.posicion] || 9) - (ordenPosTac[b.posicion] || 9) ||
          Number(b.media || 0) - Number(a.media || 0)
      );
    const idx = suplentes.findIndex((j) => j.id === jugadorId);
    const destIdx = idx + delta;
    if (idx < 0 || destIdx < 0 || destIdx >= suplentes.length) return;
    const copia = suplentes.slice();
    const [mov] = copia.splice(idx, 1);
    copia.splice(destIdx, 0, mov);
    const mapaOrd: Record<string, number> = {};
    const cambios = copia.map((j, i) => {
      const pos = i + 1;
      mapaOrd[j.id] = pos;
      return {
        id: j.id,
        titular: false,
        grupo_plantel: 'SUPLENTE' as GrupoPlantelAtributo,
        orden_banco: pos,
      };
    });
    setOrdenBancoLocal((prev) => ({ ...prev, ...mapaOrd }));
    if (onGuardarGrupoJugador) {
      void onGuardarGrupoJugador(cambios);
    }
  };

  const guardarSectoresTactica = (nextMapa: Record<string, string>) => {
    setSectoresTacticaLocal(nextMapa);
    const cid = inicioDatos?.club_id || '';
    if (cid) {
      try {
        window.localStorage.setItem(`futcel_alineacion_sectores_${cid}`, JSON.stringify(nextMapa));
      } catch {
        // Ignorar cuota de almacenamiento local
      }
      if (onGuardarAlineacionSectores) {
        void onGuardarAlineacionSectores(cid, nextMapa);
      }
    }
  };

  const asignarSectorATitular = (jugadorId: string, sectorDestinoId: string) => {
    const titularesAct = plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'TITULAR').slice(0, 11);
    const asig = resolverAsignacionSectoresTitulares(titularesAct, formacionActivaLocal, sectoresTacticaLocal);
    const slotActual = asig.porJugador[jugadorId];
    if (!sectorDestinoId || slotActual === sectorDestinoId) {
      setTacticaSeleccionadoId(null);
      return;
    }
    const ocupante = asig.porSlot[sectorDestinoId] || null;
    const nextMapa: Record<string, string> = { ...asig.mapaNormalizado, [jugadorId]: sectorDestinoId };
    if (ocupante && ocupante.id !== jugadorId && slotActual) {
      nextMapa[ocupante.id] = slotActual;
    }
    guardarSectoresTactica(nextMapa);
    setTacticaSeleccionadoId(null);
    setPlantelAvisoCupo(null);
  };

  const manejarToqueSectorTactico = (sectorId: string) => {
    const titularesAct = plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'TITULAR').slice(0, 11);
    const asig = resolverAsignacionSectoresTitulares(titularesAct, formacionActivaLocal, sectoresTacticaLocal);
    const ocupante = asig.porSlot[sectorId] || null;
    if (tacticaSeleccionadoId) {
      const selTitular = titularesAct.find((j) => j.id === tacticaSeleccionadoId);
      if (selTitular) {
        if (ocupante && ocupante.id === selTitular.id) {
          setTacticaSeleccionadoId(null);
          return;
        }
        asignarSectorATitular(selTitular.id, sectorId);
        return;
      }
      if (ocupante) {
        intercambiarJugadoresTactica(ocupante.id);
        return;
      }
    }
    if (ocupante) {
      setTacticaSeleccionadoId(ocupante.id);
      setPlantelAvisoCupo(null);
    }
  };

  const intercambiarJugadoresTactica = (jugadorId: string) => {
    if (!tacticaSeleccionadoId) {
      setTacticaSeleccionadoId(jugadorId);
      setPlantelAvisoCupo(null);
      return;
    }
    if (tacticaSeleccionadoId === jugadorId) {
      setTacticaSeleccionadoId(null);
      return;
    }
    const jugA = plantelConGrupoMemo.find((j) => j.id === tacticaSeleccionadoId);
    const jugB = plantelConGrupoMemo.find((j) => j.id === jugadorId);
    if (!jugA || !jugB) {
      setTacticaSeleccionadoId(null);
      return;
    }
    const grupoA = jugA.grupo_plantel || 'RESERVA';
    const grupoB = jugB.grupo_plantel || 'RESERVA';
    if (grupoA === 'TITULAR' && grupoB === 'TITULAR') {
      const titularesAct = plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'TITULAR').slice(0, 11);
      const asig = resolverAsignacionSectoresTitulares(titularesAct, formacionActivaLocal, sectoresTacticaLocal);
      const slotA = asig.porJugador[jugA.id];
      const slotB = asig.porJugador[jugB.id];
      if (slotA && slotB) {
        guardarSectoresTactica({ ...asig.mapaNormalizado, [jugA.id]: slotB, [jugB.id]: slotA });
      }
      setTacticaSeleccionadoId(null);
      setPlantelAvisoCupo(null);
      return;
    }
    if (grupoA === grupoB) {
      setTacticaSeleccionadoId(jugadorId);
      return;
    }
    setPlantelAvisoCupo(null);
    const ordA = grupoB === 'CONVOCADO' ? (jugB.orden_banco ?? 1) : null;
    const ordB = grupoA === 'CONVOCADO' ? (jugA.orden_banco ?? 1) : null;
    setGruposPlantelLocal((prev) => ({ ...prev, [jugA.id]: grupoB, [jugB.id]: grupoA }));
    setOrdenBancoLocal((prev) => {
      const next = { ...prev };
      if (ordA !== null) next[jugA.id] = ordA;
      else delete next[jugA.id];
      if (ordB !== null) next[jugB.id] = ordB;
      else delete next[jugB.id];
      return next;
    });
    if (onGuardarGrupoJugador) {
      void onGuardarGrupoJugador([
        { id: jugA.id, titular: grupoB === 'TITULAR', grupo_plantel: grupoPlantelAAtributo(grupoB), orden_banco: ordA },
        { id: jugB.id, titular: grupoA === 'TITULAR', grupo_plantel: grupoPlantelAAtributo(grupoA), orden_banco: ordB },
      ]);
    }
    setTacticaSeleccionadoId(null);
  };

  const plantelListaMemo = useMemo(() => {
    const filtrados = plantelConGrupoMemo.filter((j) => {
      if (plantelFiltroGrupo !== 'TODOS' && j.grupo_plantel !== plantelFiltroGrupo) return false;
      if (plantelFiltroPos !== 'TODOS' && j.posicion !== plantelFiltroPos) return false;
      const ed = Number(j.edad || 0);
      if (plantelFiltroEdad === 'SUB20' && ed > 20) return false;
      if (plantelFiltroEdad === 'PRIME' && (ed < 21 || ed > 27)) return false;
      if (plantelFiltroEdad === 'VET' && ed < 28) return false;
      return true;
    });
    return filtrados.slice().sort((a, b) => {
      switch (plantelOrden) {
        case 'media_desc': return b.media - a.media || Number(Boolean(b.titular)) - Number(Boolean(a.titular));
        case 'media_asc': return a.media - b.media || Number(Boolean(b.titular)) - Number(Boolean(a.titular));
        case 'edad_asc': return a.edad - b.edad || b.media - a.media;
        case 'edad_desc': return b.edad - a.edad || b.media - a.media;
        case 'salario_desc': return Number(b.salario || 0) - Number(a.salario || 0) || b.media - a.media;
        case 'salario_asc': return Number(a.salario || 0) - Number(b.salario || 0) || b.media - a.media;
        case 'valor_desc': return Number(b.valor || 0) - Number(a.valor || 0) || b.media - a.media;
        case 'valor_asc': return Number(a.valor || 0) - Number(b.valor || 0) || b.media - a.media;
        default: return Number(Boolean(b.titular)) - Number(Boolean(a.titular)) || b.media - a.media;
      }
    });
  }, [plantelConGrupoMemo, plantelFiltroGrupo, plantelFiltroPos, plantelFiltroEdad, plantelOrden]);

  const libresCountMemo = useMemo(() => {
    const base = Array.isArray(inicioDatos?.mercado_lista) ? inicioDatos.mercado_lista : [];
    return base.filter((j) => !j.club_id).length;
  }, [inicioDatos?.mercado_lista]);

  const publicadosCountMemo = useMemo(
    () => (Array.isArray(inicioDatos?.publicados_mercado) ? inicioDatos.publicados_mercado.length : 0),
    [inicioDatos?.publicados_mercado]
  );

  const pujasActivasMemo = useMemo(() => {
    if (mercadoSubtab !== 'pujas') return [];
    const base = Array.isArray(inicioDatos?.pujas_lista) ? inicioDatos.pujas_lista : [];
    return base.filter((p) => {
      const est = String(p?.estado || '').toUpperCase();
      return est !== 'RECHAZADA' && est !== 'EXPIRADA' && est !== 'CANCELADA';
    });
  }, [inicioDatos?.pujas_lista, mercadoSubtab]);

  const pujasCountMemo = useMemo(() => {
    const base = Array.isArray(inicioDatos?.pujas_lista) ? inicioDatos.pujas_lista : [];
    return base.filter((p) => {
      const est = String(p?.estado || '').toUpperCase();
      return est === 'PENDIENTE' || est === 'CONTRAOFERTA' || est === 'ACEPTADA';
    }).length;
  }, [inicioDatos?.pujas_lista]);

  const publicadosFiltradosMemo = useMemo(() => {
    if (mercadoSubtab !== 'publicados') return [];
    const base = Array.isArray(inicioDatos?.publicados_mercado) ? inicioDatos.publicados_mercado : [];
    const q = mercadoBusquedaDebounced.trim().toLowerCase();
    if (!q) return base;
    return base.filter((pub) =>
      String((pub as { jugador_nombre?: string }).jugador_nombre || '').toLowerCase().includes(q)
    );
  }, [inicioDatos?.publicados_mercado, mercadoSubtab, mercadoBusquedaDebounced]);

  const libresFiltradoMemo = useMemo(() => {
    if (mercadoSubtab !== 'libres') return [];
    const base = Array.isArray(inicioDatos?.mercado_lista) ? inicioDatos.mercado_lista : [];
    const q = mercadoBusquedaDebounced.trim().toLowerCase();
    return base
      .filter((j) => {
        if (j.club_id) return false;
        if (mercadoFiltroPos !== 'TODOS' && j.posicion !== mercadoFiltroPos) return false;
        if (!q) return true;
        return (
          String(j.nombre || '').toLowerCase().includes(q) ||
          String(j.club_nombre || '').toLowerCase().includes(q) ||
          String(j.pais || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (mercadoOrden === 'valor_asc') return Number(a.valor || 0) - Number(b.valor || 0) || b.media - a.media;
        if (mercadoOrden === 'edad_asc') return a.edad - b.edad || b.media - a.media;
        return b.media - a.media || Number(a.valor || 0) - Number(b.valor || 0);
      });
  }, [inicioDatos?.mercado_lista, mercadoSubtab, mercadoBusquedaDebounced, mercadoFiltroPos, mercadoOrden]);

  const buscarFiltradoMemo = useMemo(() => {
    if (mercadoSubtab !== 'todos') return [];
    const base = Array.isArray(inicioDatos?.mercado_lista) ? inicioDatos.mercado_lista : [];
    const q = mercadoBusquedaDebounced.trim().toLowerCase();
    return base
      .filter((j) => {
        if (mercadoFiltroPos !== 'TODOS' && j.posicion !== mercadoFiltroPos) return false;
        if (!q) return true;
        return (
          String(j.nombre || '').toLowerCase().includes(q) ||
          String(j.club_nombre || '').toLowerCase().includes(q) ||
          String(j.pais || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (mercadoOrden === 'valor_asc') return Number(a.valor || 0) - Number(b.valor || 0) || b.media - a.media;
        if (mercadoOrden === 'edad_asc') return a.edad - b.edad || b.media - a.media;
        return b.media - a.media || Number(a.valor || 0) - Number(b.valor || 0);
      });
  }, [inicioDatos?.mercado_lista, mercadoSubtab, mercadoBusquedaDebounced, mercadoFiltroPos, mercadoOrden]);

  const mercadoFiltradoMemo = mercadoSubtab === 'libres' ? libresFiltradoMemo : buscarFiltradoMemo;
  const totalPaginasMercado = Math.max(1, Math.ceil(mercadoFiltradoMemo.length / MERCADO_PAGE_SIZE));
  const paginaMercadoActual = Math.max(1, Math.min(mercadoPagina, totalPaginasMercado));
  const mercadoPaginaSlice = useMemo(() => {
    if (mercadoSubtab !== 'todos' && mercadoSubtab !== 'libres') return [];
    const start = (paginaMercadoActual - 1) * MERCADO_PAGE_SIZE;
    return mercadoFiltradoMemo.slice(start, start + MERCADO_PAGE_SIZE);
  }, [mercadoSubtab, mercadoFiltradoMemo, paginaMercadoActual]);

  const [vivoEnPantalla, setVivoEnPantalla] = useState<VivoEnPantallaEstado | null>(null);
  const vivoEnPantallaRef = useRef<VivoEnPantallaEstado | null>(null);
  const [avisoBloqueoJornada, setAvisoBloqueoJornada] = useState<string>('');

  const abrirVivoEnPantalla = (
    partidosSimulados: PartidoVivoItem[],
    opts?: {
      id?: string;
      esPretemporada?: boolean;
      temporada?: number;
      jornada?: number;
      duracionMs?: number;
    }
  ): VivoEnPantallaEstado | null => {
    const lista = Array.isArray(partidosSimulados) ? partidosSimulados.filter(Boolean) : [];
    const nowMs = Date.now();
    const temporada = Number(opts?.temporada ?? inicioDatos?.temporada_actual ?? 1);
    const jornada = Number(opts?.jornada ?? inicioDatos?.jornada_actual ?? 1);
    const esPre = Boolean(opts?.esPretemporada);
    const listaHumanos = filtrarPartidosConHumanosParaVivo(lista, {
      miClubId: inicioDatos?.club_id,
      miClubNombre: inicioDatos?.club_nombre,
    });
    if (listaHumanos.length === 0) {
      vivoEnPantallaRef.current = null;
      setVivoEnPantalla(null);
      return null;
    }
    const indiceActivo = seleccionarIndicePartidoVivo(listaHumanos, inicioDatos?.club_id, inicioDatos?.club_nombre);
    const nextVivo: VivoEnPantallaEstado = {
      id: opts?.id || `${esPre ? 'pre' : 'ofi'}_T${temporada}_J${jornada}_${nowMs}`,
      activa: true,
      es_pretemporada: esPre,
      temporada,
      jornada,
      minuto: 0,
      inicio_ms: nowMs,
      iniciada_en_ms: nowMs,
      duracion_ms: Math.max(1000, Number(opts?.duracionMs || 90000)),
      partido_ids: listaHumanos.map((p) => String(p?.id ?? '')).filter(Boolean),
      partidos: listaHumanos,
      indiceActivo,
      cerradoPorUsuario: false,
    };
    vivoEnPantallaRef.current = nextVivo;
    setVivoEnPantalla(nextVivo);
    setTab('resumen');
    setInicioSubtab('pretemporada_vivo');
    return nextVivo;
  };

  const cerrarResumenFinalVivo = () => {
    if (vivoEnPantallaRef.current) {
      vivoEnPantallaRef.current = { ...vivoEnPantallaRef.current, cerradoPorUsuario: true, activa: false };
    }
    vivoEnPantallaRef.current = null;
    setVivoEnPantalla(null);
    setInicioSubtab('resumen');
  };

  useEffect(() => {
    setCorreosLocal(Array.isArray(inicioDatos?.correos_vestuario) ? inicioDatos.correos_vestuario : []);
  }, [inicioDatos?.correos_vestuario]);

  // Fuente única de verdad en memoria: mientras vivoEnPantallaRef.current no sea null y no haya sido cerrado por el usuario,
  // ningún fetch/polling/Realtime de salas o partidos puede ponerlo en null, cambiar de pestaña ni darlo por terminado.
  useEffect(() => {
    if (vivoEnPantallaRef.current && !vivoEnPantallaRef.current.cerradoPorUsuario) {
      return;
    }
    const vivo = inicioDatos?.vivo_actual || inicioDatos?.transmision_vivo || null;
    if (!vivo || vivo.activa === false) return;
    const inicioMs = Number(vivo.inicio_ms || vivo.iniciada_en_ms || 0);
    const durMs = Math.max(1000, Number(vivo.duracion_ms || 90000));
    if (inicioMs > 0 && Date.now() - inicioMs < durMs) {
      setTab('resumen');
      setInicioSubtab('pretemporada_vivo');
    }
  }, [inicioDatos?.vivo_actual?.id, inicioDatos?.transmision_vivo?.id]);

  // Helper protegido de avance de jornada (+1 estricto con ref local en try/finally)
  const ejecutarAvanceLocalProtegido = async (
    accion: () => Promise<PartidoVivoItem[] | void>
  ): Promise<boolean> => {
    setAvisoBloqueoJornada('');
    if (avanceEnCursoRef.current) {
      setAvisoBloqueoJornada('Ya hay una simulación corriendo en este mismo segundo. Esperá un instante y volvé a intentar.');
      return false;
    }
    if (vivoEnPantallaRef.current && !vivoEnPantallaRef.current.cerradoPorUsuario) {
      setTab('resumen');
      setInicioSubtab('pretemporada_vivo');
      setAvisoBloqueoJornada('Hay una transmisión en vivo abierta de esta jornada sin llegar al minuto 90.');
      return false;
    }
    const vivo = inicioDatos?.vivo_actual || inicioDatos?.transmision_vivo || null;
    const jornadaAct = Number(inicioDatos?.jornada_actual || 1);
    if (vivo && vivo.activa !== false) {
      const esDeJornadaAnterior =
        !vivo.es_pretemporada &&
        Number(vivo.jornada || 0) > 0 &&
        Number(vivo.jornada) < jornadaAct;
      const ini = Number(vivo.inicio_ms || vivo.iniciada_en_ms || 0);
      const dur = Math.max(1000, Number(vivo.duracion_ms || 90000));
      if (!esDeJornadaAnterior && ini > 0 && Date.now() - ini < dur) {
        setTab('resumen');
        setInicioSubtab('pretemporada_vivo');
        setAvisoBloqueoJornada('Ya hay una jornada en vivo en curso hasta el minuto 90.');
        return false;
      }
    }
    avanceEnCursoRef.current = true;
    try {
      const partidosRes = await accion();
      if (Array.isArray(partidosRes) && partidosRes.length > 0) {
        abrirVivoEnPantalla(partidosRes);
      }
      return true;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error inesperado al iniciar la jornada.';
      setAvisoBloqueoJornada(`No se pudo iniciar la jornada: ${msg}`);
      return false;
    } finally {
      avanceEnCursoRef.current = false;
    }
  };

  // Helper idempotente para ofertas, contraofertas y publicaciones en Mercado
  const enviarOfertaConIdempotencia = async (params: {
    formScope: string;
    jugadorId: string;
    tipoOperacion: string;
    timeoutMs?: number;
    esAgenteLibre?: boolean;
    clubVendedorId?: string | null;
    clubDestinoId?: string | null;
    enviar: (claveIdempotencia: string) => Promise<void>;
  }): Promise<boolean> => {
    if (enviandoOfertaRef.current || enviandoOferta) return false;
    const clubId = inicioDatos?.club_id || 'club';
    const jornadaAct = Number(inicioDatos?.jornada_actual || 1);
    const waitMs = Math.max(15000, Number(params.timeoutMs || 20000));
    const clave =
      clavesIdempotenciaRef.current[params.formScope] ||
      crearClaveIdempotenciaOferta(clubId, params.jugadorId, params.tipoOperacion, jornadaAct);
    clavesIdempotenciaRef.current[params.formScope] = clave;

    enviandoOfertaRef.current = true;
    setEnviandoOferta(true);
    setAvisoRedMercado(null);
    let timerId: ReturnType<typeof setTimeout> | null = null;
    try {
      await Promise.race([
        Promise.resolve().then(() => params.enviar(clave)),
        new Promise<never>((_, reject) => {
          timerId = setTimeout(() => {
            const timeoutErr = new Error(`Tiempo de espera agotado (${waitMs} ms) al comunicar con Supabase`) as Error & {
              code?: string;
              details?: string;
              hint?: string;
            };
            timeoutErr.code = 'NETWORK_TIMEOUT';
            timeoutErr.details = 'La operación tardó más de lo esperado; verificá la conexión o reintentá.';
            timeoutErr.hint = 'Si la oferta ya se registró, revisá Negociaciones antes de reenviar.';
            reject(timeoutErr);
          }, waitMs);
        }),
      ]);
      delete clavesIdempotenciaRef.current[params.formScope];
      return true;
    } catch (err) {
      const e = err as { status?: number; statusCode?: number; code?: string; message?: string; details?: string; hint?: string };
      console.error(
        'Error real en oferta de mercado:',
        {
          status: e?.status ?? e?.statusCode ?? null,
          code: e?.code ?? null,
          message: e?.message ?? (typeof err === 'string' ? err : null),
          details: e?.details ?? null,
          hint: e?.hint ?? null,
        },
        err
      );
      setAvisoRedMercado(formatearErrorMercadoSupabase(err));
      return false;
    } finally {
      if (timerId !== null) clearTimeout(timerId);
      enviandoOfertaRef.current = false;
      setEnviandoOferta(false);
    }
  };

  // Respuesta optimista instantánea para Correos DT (actualiza únicamente correos_vestuario del club actual)
  const responderCorreoDTOptimista = async (
    correoId: string,
    accion: AccionCorreoVestuarioDT,
    persistirCorreosClub?: (clubId: string, correosUpd: CorreoVestuarioDT[]) => Promise<void>
  ) => {
    if (!correoId || respondiendoCorreoRef.current.has(correoId)) return;
    const clubId = inicioDatos?.club_id || '';
    const idx = correosLocal.findIndex((c) => c?.id === correoId);
    if (idx === -1 || correosLocal[idx]?.respondido) return;

    respondiendoCorreoRef.current.add(correoId);
    const prevLista = correosLocal.map((c) => ({ ...c }));
    const etiqueta =
      accion === 'SATISFECHO'
        ? '«Satisfecho»'
        : accion === 'ANIMAR'
        ? '«Animar»'
        : accion === 'EXIGIR_MAS'
        ? '«Exigir más»'
        : '«Charla privada»';

    const nextLista = correosLocal.map((c) =>
      c.id === correoId
        ? {
            ...c,
            respondido: true,
            respuesta: etiqueta,
            efecto_resumen: 'Ajuste de moral/armonía aplicado al instante.',
          }
        : c
    );
    setCorreosLocal(nextLista);

    try {
      if (persistirCorreosClub && clubId) {
        await persistirCorreosClub(clubId, nextLista);
      }
    } catch {
      setCorreosLocal(prevLista);
      setToastPresencia('Sin respuesta de red, reintentá la respuesta al DT.');
    } finally {
      respondiendoCorreoRef.current.delete(correoId);
    }
  };

  useEffect(() => {
    const pd = inicioDatos?.presencia_diaria;
    const clubId = inicioDatos?.club_id || inicioDatos?.club_nombre || '';
    if (!pd?.presente_hoy || !clubId) return;
    const arNow = new Date(Date.now() - 3 * 3600000);
    const fechaAr = pd.ultima_fecha_ar || arNow.toISOString().slice(0, 10);
    const key = `futcel_presencia_vista_${clubId}_${fechaAr}`;
    if (presenciaVerificadaRef.current.has(key)) return;
    presenciaVerificadaRef.current.add(key);
    try {
      if (window.localStorage.getItem(key) === '1') return;
      window.localStorage.setItem(key, '1');
    } catch {
      // ignorar si localStorage no está disponible
    }
    setToastPresencia(
      `Presidente presente hoy (${fechaAr}, GMT-3): +1 Confianza / Afición (tope +4/sem).`
    );
    const tId = window.setTimeout(() => setToastPresencia(null), 4000);
    return () => window.clearTimeout(tId);
  }, [inicioDatos?.club_id, inicioDatos?.club_nombre, inicioDatos?.presencia_diaria?.ultima_fecha_ar, inicioDatos?.presencia_diaria?.presente_hoy]);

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
    <div
      ref={rootAppRef}
      data-auth-mode={modo}
      data-admin={usuarioEsAdminAprobado ? 'true' : 'false'}
      data-enviando-oferta={enviandoOferta ? 'true' : 'false'}
      data-inicio-subtab={inicioSubtab}
      className="hidden relative"
      onTouchStart={(e) => {
        swipeInicioRef.current = null;
        if (fichaActiva || ofertaEmergente) return;
        const tgt = e.target instanceof Element ? e.target : null;
        if (tgt?.closest('input, select, textarea, [role="dialog"], [data-heatmap], .overflow-x-auto')) return;
        if (e.touches.length === 1) {
          swipeInicioRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }
      }}
      onTouchEnd={(e) => {
        const ini = swipeInicioRef.current;
        swipeInicioRef.current = null;
        if (!ini || e.changedTouches.length !== 1) return;
        const dx = e.changedTouches[0].clientX - ini.x;
        const dy = e.changedTouches[0].clientY - ini.y;
        if (Math.abs(dx) < 65 || Math.abs(dx) <= Math.abs(dy) * 1.35) return;
        const orden: Array<'plantilla' | 'mercado' | 'resumen' | 'club' | 'competiciones'> = [
          'plantilla',
          'mercado',
          'resumen',
          'club',
          'competiciones',
        ];
        const idx = orden.indexOf(tab as typeof orden[number]);
        if (idx === -1) return;
        const nextIdx = dx < 0 ? idx + 1 : idx - 1;
        if (nextIdx >= 0 && nextIdx < orden.length) {
          startTransition(() => setTab(orden[nextIdx]));
        }
      }}
      onClickCapture={(e) => {
        const target = e.target instanceof Element ? e.target.closest('[data-jugador-id], [data-jugador-nombre]') : null;
        if (!target) return;
        const jId = target.getAttribute('data-jugador-id') || '';
        const jNom = target.getAttribute('data-jugador-nombre') || '';
        if (!jId && !jNom) return;
        const claveNom = normalizarNombreJugadorClave(jNom);
        const pool = [
          ...plantelConGrupoMemo,
          ...(Array.isArray(inicioDatos?.mercado_lista) ? inicioDatos.mercado_lista : []),
        ];
        let encontrado: unknown =
          (jId ? pool.find((x) => String(x?.id || '') === String(jId)) : null) ||
          (claveNom ? pool.find((x) => normalizarNombreJugadorClave(x?.nombre) === claveNom) : null);
        if (!encontrado && ofertaEmergente) {
          const coincideOferta =
            (jId && String(ofertaEmergente.jugador_id || '') === String(jId)) ||
            (claveNom && normalizarNombreJugadorClave(ofertaEmergente.jugador_nombre) === claveNom);
          if (coincideOferta) {
            encontrado = {
              id: ofertaEmergente.jugador_id || `oferta-${ofertaEmergente.id}`,
              nombre: ofertaEmergente.jugador_nombre,
              posicion: ofertaEmergente.jugador_posicion,
              edad: ofertaEmergente.jugador_edad,
              media: ofertaEmergente.jugador_media,
              club_nombre: ofertaEmergente.es_venta
                ? inicioDatos?.club_nombre || ''
                : ofertaEmergente.club_contraparte_nombre || '',
            };
          }
        }
        if (!encontrado) return;
        e.stopPropagation();
        setFichaActiva(normalizarJugadorBlindado(encontrado as Record<string, unknown>));
      }}
    >
      {(inicioDatos?.club_escudo_base64 || inicioDatos?.club_escudo_url) ? (
        <div aria-hidden="true" className="fixed inset-0 z-0 flex items-center justify-center pointer-events-none overflow-hidden">
          <img
            alt=""
            src={inicioDatos.club_escudo_base64 || inicioDatos.club_escudo_url || ''}
            className="w-[min(72vw,460px)] h-[min(72vw,460px)] object-contain opacity-5 pointer-events-none select-none"
          />
        </div>
      ) : null}
      <header className="relative z-10 h-14 flex items-center justify-between gap-2 px-4">
        <div className="flex items-center gap-2.5 min-w-0">
          {(inicioDatos?.club_escudo_base64 || inicioDatos?.club_escudo_url) ? (
            <img
              alt=""
              src={inicioDatos.club_escudo_base64 || inicioDatos.club_escudo_url || ''}
              className="w-7 h-7 object-contain shrink-0"
            />
          ) : null}
          <div className="min-w-0">
            <div className="font-bold text-white text-sm leading-tight">{inicioDatos?.club_nombre || 'FutCel'}</div>
            <div className="text-[11px] text-slate-400 tabular-nums truncate">
              {inicioDatos?.sala_codigo ? `${inicioDatos.sala_codigo} · ` : ''}T{inicioDatos?.temporada_actual ?? 1} · Jor {jornadaActivaHdr}
            </div>
          </div>
        </div>
        <nav className="hidden md:flex items-center gap-1">
          {([
            { id: 'plantilla', label: 'Plantel' },
            { id: 'mercado', label: 'Mercado' },
            { id: 'resumen', label: 'Partido' },
            { id: 'club', label: 'Club' },
            { id: 'competiciones', label: 'Torneos' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => startTransition(() => setTab(t.id))}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                tab === t.id ? 'bg-[var(--club-primario)] text-white' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-1.5 shrink-0">
          <button type="button" title="Chat" aria-label="Chat" className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center text-xs">💬</button>
          <button type="button" title="Sincronizar" aria-label="Sincronizar" onClick={onRecargarDatos} className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center text-xs">↻</button>
          <button type="button" title="Salas" aria-label="Salas" className="w-9 h-9 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center text-xs">⊞</button>
        </div>
      </header>
      <main className="relative z-10 pb-20 md:pb-6">
        <ErrorBoundary onReload={onRecargarDatos}>
          {avisoBloqueoJornada ? (
            <div
              role="alert"
              className="mx-4 mt-3 px-3 py-2 rounded-xl bg-amber-950/50 border border-amber-500/45 text-xs text-amber-200 flex items-center justify-between gap-2"
            >
              <span>{avisoBloqueoJornada}</span>
              <button
                type="button"
                onClick={() => setAvisoBloqueoJornada('')}
                className="text-amber-300 hover:text-white font-bold px-1.5"
                aria-label="Cerrar aviso"
              >
                ×
              </button>
            </div>
          ) : null}
          {(tab === 'resumen' && inicioSubtab === 'pretemporada_vivo') || (vivoEnPantallaRef.current && !vivoEnPantallaRef.current.cerradoPorUsuario) ? (
            <ErrorBoundary
              fallbackTitle="No se pudo mostrar el partido en vivo"
              buttonLabel="Volver a Resumen"
              onReload={cerrarResumenFinalVivo}
            >
              <PanelVivoSeguro
                vivo={vivoEnPantallaRef.current || vivoEnPantalla || inicioDatos?.vivo_actual || inicioDatos?.transmision_vivo}
                mapaCalor={inicioDatos?.mapa_calor_vivo}
                xg={inicioDatos?.xg_ultimo_partido}
                incidencias={[]}
                onVolverResumen={cerrarResumenFinalVivo}
              />
            </ErrorBoundary>
          ) : tab === 'resumen' ? (
            <div className="space-y-3">
              <PanelInicioSeguro
                datos={{
                  ...inicioDatos,
                  tabla_resumida: tablaPosicionesMemo,
                  promedios_tabla: promediosMemo,
                  estadisticas_torneo: estadisticasTorneoMemo,
                  correos_vestuario: correosLocal,
                }}
                usuarioEsAdminAprobado={usuarioEsAdminAprobado}
              />
              {(() => {
                const inicioExtra = inicioDatos as Record<string, unknown> | null;
                const ventPre = estaEnVentanaEleccionPretemporada({
                  fasePretemporada: inicioExtra?.pretemporada_activa ? 'ELECCION' : undefined,
                  jornadasRestantesLiga: Number(inicioExtra?.jornadas_restantes_liga ?? 99),
                  jornadasRestantesApertura: Number(inicioExtra?.jornadas_restantes_apertura ?? 99),
                  miniPretemporadaHecha: Boolean(inicioExtra?.mini_pretemporada_hecha),
                  ligaOficialIniciada: Boolean(inicioExtra?.liga_oficial_iniciada),
                  postemporadaPendiente: Boolean(inicioExtra?.postemporada_pendiente),
                  quedanCuposPorElegir: !inscripcionPreActiva || Boolean(inicioExtra?.quedan_cupos_pretemporada),
                });
                if (!ventPre.activa) return null;
                const opcionSelObj =
                  OPCIONES_INSCRIPCION_PRETEMPORADA.find((o) => o.key === inscripcionPreActiva) ||
                  OPCIONES_INSCRIPCION_PRETEMPORADA[0];
                const cuadroPremios = calcularCuadroPremiosPretemporadaTs(opcionSelObj);
                const fmtDineroPre = (n: number) =>
                  `$${Math.round(Number(n || 0)).toLocaleString('es-AR')}`;
                return (
                  <div className="mx-4 rounded-2xl border border-amber-500/35 bg-[#141d2b] p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                          Inscripción abierta · {ventPre.motivo}
                        </p>
                        <h3 className="text-base font-bold text-white">
                          Elegí tu competición de pretemporada
                        </h3>
                      </div>
                      {inscripcionPreActiva ? (
                        <span className="rounded-lg border border-emerald-400/40 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-200">
                          Elegido ✓
                        </span>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {OPCIONES_INSCRIPCION_PRETEMPORADA.map((op) => {
                        const sel = inscripcionPreActiva === op.key;
                        const prOp = calcularCuadroPremiosPretemporadaTs(op);
                        return (
                          <button
                            key={op.key}
                            type="button"
                            onClick={() => setInscripcionPreActiva(op.key)}
                            className={`min-h-[44px] rounded-xl border px-3 py-1.5 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                              sel
                                ? 'bg-emerald-600/25 border-emerald-400 text-emerald-100'
                                : 'bg-black/25 hover:bg-white/5 border-white/10 text-slate-200'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="truncate">{op.nombre}</p>
                              <p className="text-[10px] font-normal text-amber-300/90 tabular-nums">
                                {op.tipo === 'AMISTOSOS'
                                  ? `Por partido: ${fmtDineroPre(prOp.por_partido)}`
                                  : `Campeón: ${fmtDineroPre(prOp.campeon)} · Sub: ${fmtDineroPre(prOp.subcampeon)}`}
                              </p>
                            </div>
                            <span className="font-mono text-[10px] text-slate-400 shrink-0">
                              {op.tipo === 'AMISTOSOS' ? 'Ajuste' : 'Copa'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                    <div className="rounded-xl border border-amber-500/25 bg-black/25 p-2.5 text-[11px] tabular-nums space-y-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Premios y bonos · {opcionSelObj.nombre}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-slate-200">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Campeón</span>
                          <strong className="text-emerald-300">{fmtDineroPre(cuadroPremios.campeon)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Subcampeón</span>
                          <strong className="text-white">{fmtDineroPre(cuadroPremios.subcampeon)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Semifinalistas</span>
                          <strong className="text-white">{fmtDineroPre(cuadroPremios.semifinalista)}</strong>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Por partido jugado</span>
                          <strong className="text-sky-300">{fmtDineroPre(cuadroPremios.por_partido)}</strong>
                        </div>
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Cachet base: {fmtDineroPre(cuadroPremios.cachet_base)} · Bono por victoria:{' '}
                        {fmtDineroPre(cuadroPremios.victoria_bonus)}. Se acredita al cierre en la caja del club con comprobante en Correos DT.
                      </p>
                    </div>
                  </div>
                );
              })()}
            </div>
          ) : tab === 'plantilla' ? (
            <div className="p-4 space-y-3">
              <div className="flex gap-1 overflow-x-auto rounded-xl border border-white/10 bg-[#141d2b] p-1">
                {([
                  { id: 'equipo', label: 'Lista' },
                  { id: 'tactica', label: 'Táctica y Roles' },
                  { id: 'entrenamiento', label: 'Entrenamiento' },
                  { id: 'parte_medico', label: 'Parte Médico' },
                  { id: 'altas_cesiones', label: 'Altas y Cesiones' },
                  { id: 'informe_dt', label: 'Informe DT' },
                  { id: 'promesas', label: 'Promesas' },
                ] as Array<{ id: PlantelSubtab; label: string }>).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => startTransition(() => setPlantelSubtab(st.id))}
                    className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      plantelSubtab === st.id
                        ? st.id === 'altas_cesiones'
                          ? 'bg-sky-600 text-white'
                          : st.id === 'informe_dt'
                          ? 'bg-indigo-600 text-white'
                          : st.id === 'promesas'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-emerald-600 text-white'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

              {plantelSubtab === 'altas_cesiones' ? (
                <div className="space-y-3">
                  <div className="rounded-xl border border-emerald-500/25 bg-[#141d2b] p-3 space-y-2">
                    <h3 className="text-sm font-bold text-white">Próximas contrataciones</h3>
                  {(() => {
                    const normNomP = (s: string) => s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
                    const clubActualIdStr = String(inicioDatos?.club_id || '');
                    const pendientesVisibles = (inicioDatos?.traspasos_pendientes || []).filter((t) => {
                      if (!t) return false;
                      if (t.ejecutado === true) return false;
                      const destId = String(t.club_destino_id || t.club_comprador_id || '');
                      const busqIdF = t.jugador_id || t.cat_jugador?.id || '';
                      const busqNomF = normNomP(t.nombre_deseado || t.jugador_nombre || t.nombre || t.cat_jugador?.nombre || '');
                      const yaEnPlantel = plantelConGrupoMemo.some(
                        (p) =>
                          ((busqIdF && p.id === busqIdF) || (busqNomF && normNomP(p.nombre) === busqNomF)) &&
                          (!destId || !clubActualIdStr || destId === clubActualIdStr)
                      );
                      return !yaEnPlantel;
                    });
                    if (pendientesVisibles.length === 0) {
                      return <p className="text-xs text-slate-400">Sin contrataciones pendientes de arribo.</p>;
                    }
                    return pendientesVisibles.map((t, idx) => {
                        const normNom = normNomP;
                        const busqId = t.jugador_id || t.cat_jugador?.id || '';
                        const busqNom = normNom(t.nombre_deseado || t.jugador_nombre || t.nombre || t.cat_jugador?.nombre || '');
                        const jugMatch =
                          plantelConGrupoMemo.find((p) => (busqId && p.id === busqId) || (busqNom && normNom(p.nombre) === busqNom)) ||
                          (inicioDatos?.mercado_lista || []).find((m) => (busqId && m.id === busqId) || (busqNom && normNom(m.nombre) === busqNom)) ||
                          null;
                        const nombre = t.nombre_deseado || jugMatch?.nombre || t.cat_jugador?.nombre || t.jugador_nombre || t.nombre || 'Refuerzo acordado';
                        const posicion = jugMatch?.posicion || t.cat_jugador?.posicion || t.posicion || 'MED';
                        const edad = Number(jugMatch?.edad || t.cat_jugador?.edad || t.edad || 22);
                        const media = Number(jugMatch?.media || t.cat_jugador?.media || t.media || 68);
                        const origen = t.club_origen_nombre || (jugMatch && 'club_nombre' in jugMatch ? jugMatch.club_nombre : null) || t.cat_jugador?.club_codigo || 'Exterior';
                        const llegada = t.fecha_llegada || t.ventana_objetivo || 'Próxima ventana';
                        const monto = Number(t.monto_total ?? t.monto ?? 0);
                        const pctAdq = Math.max(1, Math.min(100, Math.round(Number(t.porcentaje_adquirido ?? 100))));
                        const abrirFichaTr = () =>
                          setFichaActiva({
                            id: busqId || `pend_${t.id || idx}`,
                            nombre,
                            posicion,
                            edad,
                            media,
                            valor: monto || jugMatch?.valor,
                            club_nombre: origen,
                            es_respaldo: !jugMatch,
                            fecha_llegada: llegada,
                            monto_acordado: monto,
                            porcentaje_adquirido: pctAdq,
                          });
                        return (
                          <div
                            key={t.id || idx}
                            role="button"
                            tabIndex={0}
                            onClick={abrirFichaTr}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                abrirFichaTr();
                              }
                            }}
                            className="cursor-pointer flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/25 hover:bg-black/40 border border-white/10 hover:border-emerald-400/45 px-3 py-2 text-xs transition-colors"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-white truncate">
                                {nombre} · <span className="font-mono text-emerald-300">{posicion}</span> · {edad}a · <span className="font-mono text-sky-300">MED {media}</span>
                              </p>
                              <p className="text-[11px] text-slate-400 truncate">
                                Origen: {origen} · Llegada: {llegada}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-emerald-300">
                                {monto > 0 ? `$${monto.toLocaleString('es-AR')}` : 'Libre ($0)'} · {pctAdq}%
                              </span>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  abrirFichaTr();
                                }}
                                className="rounded-lg border border-emerald-400/40 bg-emerald-600/20 px-2 py-1 text-[11px] font-semibold text-emerald-200"
                              >
                                Ver ficha →
                              </button>
                            </div>
                          </div>
                        );
                      });
                  })()}
                  </div>

                  <div className="rounded-xl border border-sky-500/25 bg-[#141d2b] p-3 space-y-2">
                    <h3 className="text-sm font-bold text-white">Vuelven de préstamo</h3>
                    {(inicioDatos?.prestamos_salientes || []).length === 0 ? (
                      <p className="text-xs text-slate-400">Sin futbolistas propios cedidos actualmente.</p>
                    ) : (
                      (inicioDatos?.prestamos_salientes || []).map((pr) => (
                        <div key={pr.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/25 px-3 py-2 text-xs">
                          <div>
                            <p data-jugador-id={pr.jugador_id} data-jugador-nombre={pr.jugador_nombre} className="font-semibold text-white cursor-pointer hover:text-emerald-300">{pr.jugador_nombre}</p>
                            <p className="text-[11px] text-slate-400">En: {pr.club_receptor_nombre} · Retorno: {pr.retorno_fecha}</p>
                            <p className="text-[10px] text-amber-300">
                              {pr.opcion_compra_monto && pr.opcion_compra_monto > 0
                                ? `Opción: $${pr.opcion_compra_monto.toLocaleString('es-AR')}`
                                : 'Sin opción'}
                              {pr.clausula_repesca ? ' · Cláusula de repesca' : ''}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="rounded-xl border border-amber-500/25 bg-[#141d2b] p-3 space-y-2">
                    <h3 className="text-sm font-bold text-white">Progreso de cedidos</h3>
                    {(inicioDatos?.prestamos_salientes || []).length === 0 ? (
                      <p className="text-xs text-slate-400">Sin reportes de progreso de cedidos todavía.</p>
                    ) : (
                      (inicioDatos?.prestamos_salientes || []).map((pr) => {
                        const rc = pr.resumen_cesion;
                        return (
                          <div key={`prog-${pr.id}`} className="rounded-lg bg-black/25 px-3 py-2 text-xs space-y-1">
                            <p className="font-semibold text-white"><span data-jugador-id={pr.jugador_id} data-jugador-nombre={pr.jugador_nombre} className="cursor-pointer hover:text-emerald-300">{pr.jugador_nombre}</span> · <span className="text-sky-300">{pr.club_receptor_nombre}</span></p>
                            <p className="font-mono text-[11px] text-slate-300">
                              {rc?.pj || 0} PJ · {rc?.minutos || 0}&apos; · {rc?.goles || 0}G/{rc?.asistencias || 0}A · Nota {Number(rc?.nota_media || 6.5).toFixed(1)} · XP +{Number(pr.xp_prestamo_acumulada || 0).toFixed(2)}
                            </p>
                            {rc?.liga_chica ? (
                              <p className="text-[10px] font-semibold text-amber-300">⚠️ Categoría chica: crecimiento técnico reducido.</p>
                            ) : null}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : plantelSubtab === 'informe_dt' ? (
                (() => {
                  const inf = calcularInformeDT(plantelConGrupoMemo, 'Receso Actual');
                  return (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-indigo-500/30 bg-[#141d2b] p-3">
                        <h3 className="text-sm font-bold text-white">Informe DT</h3>
                        <p className="text-[11px] text-slate-400">Actualizado al receso: {inf.receso}</p>
                      </div>
                      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                        <div className="rounded-xl border border-emerald-500/25 bg-[#141d2b] p-3 space-y-2">
                          <h4 className="text-xs font-bold text-emerald-300">1. Para subir desde Reserva / Promesas</h4>
                          {inf.para_subir.length === 0 ? (
                            <p className="text-xs text-slate-400">Sin juveniles destacados en Reserva por ahora.</p>
                          ) : (
                            inf.para_subir.map((it) => (
                              <button
                                key={it.id}
                                type="button"
                                onClick={() => {
                                  const match = plantelConGrupoMemo.find((p) => p.id === it.id);
                                  if (match) setFichaActiva(match);
                                }}
                                className="w-full rounded-lg border border-white/10 bg-black/25 p-2.5 text-left text-xs hover:border-emerald-400/45"
                              >
                                <p className="font-semibold text-white">{it.nombre} · {it.posicion} · {it.edad}a · MED {it.media} · <span className="text-emerald-300">Subir a {it.objetivo}</span></p>
                                <p className="text-[11px] text-slate-300">{it.comentario}</p>
                              </button>
                            ))
                          )}
                        </div>
                        <div className="rounded-xl border border-rose-500/25 bg-[#141d2b] p-3 space-y-2">
                          <h4 className="text-xs font-bold text-rose-300">2. Para salir del plantel principal</h4>
                          {inf.para_salir.length === 0 ? (
                            <p className="text-xs text-slate-400">Sin salidas prioritarias recomendadas por el DT.</p>
                          ) : (
                            inf.para_salir.map((it) => (
                              <button
                                key={it.id}
                                type="button"
                                onClick={() => {
                                  const match = plantelConGrupoMemo.find((p) => p.id === it.id);
                                  if (match) setFichaActiva(match);
                                }}
                                className="w-full rounded-lg border border-white/10 bg-black/25 p-2.5 text-left text-xs hover:border-rose-400/45"
                              >
                                <p className="font-semibold text-white">{it.nombre} · {it.posicion} · {it.edad}a · MED {it.media} · <span className="text-amber-300">{it.recomendacion}</span></p>
                                <p className="text-[11px] text-slate-300">{it.comentario}</p>
                              </button>
                            ))
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : plantelSubtab === 'tactica' ? (
                (() => {
                  const etiquetaGrupo = (g: GrupoPlantel) =>
                    g === 'TITULAR' ? 'Titulares' : g === 'CONVOCADO' ? 'Suplentes' : 'Reserva';
                  const destinosPorGrupo: Record<GrupoPlantel, Array<{ destino: GrupoPlantel; label: string; cls: string }>> = {
                    TITULAR: [
                      { destino: 'CONVOCADO', label: '→ Suplentes', cls: 'border-sky-500/40 bg-sky-600/20 text-sky-200 hover:bg-sky-600/35' },
                      { destino: 'RESERVA', label: '→ Reserva', cls: 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10' },
                    ],
                    CONVOCADO: [
                      { destino: 'TITULAR', label: '→ Titulares', cls: 'border-emerald-500/40 bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/35' },
                      { destino: 'RESERVA', label: '→ Reserva', cls: 'border-white/15 bg-white/5 text-slate-200 hover:bg-white/10' },
                    ],
                    RESERVA: [
                      { destino: 'TITULAR', label: '→ Titulares', cls: 'border-emerald-500/40 bg-emerald-600/20 text-emerald-200 hover:bg-emerald-600/35' },
                      { destino: 'CONVOCADO', label: '→ Suplentes', cls: 'border-sky-500/40 bg-sky-600/20 text-sky-200 hover:bg-sky-600/35' },
                    ],
                  };
                  const ordenPosTac: Record<string, number> = { POR: 1, DEF: 2, MED: 3, DEL: 4 };
                  const ordenarTac = (lista: typeof plantelConGrupoMemo) =>
                    lista.slice().sort((a, b) => (ordenPosTac[a.posicion] || 9) - (ordenPosTac[b.posicion] || 9) || Number(b.media || 0) - Number(a.media || 0));
                  const ordenarBancoTac = (lista: typeof plantelConGrupoMemo) =>
                    lista.slice().sort(
                      (a, b) =>
                        (a.orden_banco ?? 999) - (b.orden_banco ?? 999) ||
                        (ordenPosTac[a.posicion] || 9) - (ordenPosTac[b.posicion] || 9) ||
                        Number(b.media || 0) - Number(a.media || 0)
                    );
                  const bloquesTac: Array<{ key: GrupoPlantel; titulo: string; cupoTxt: string; borde: string; colorTit: string; items: typeof plantelConGrupoMemo }> = [
                    {
                      key: 'TITULAR',
                      titulo: 'Titulares',
                      cupoTxt: `${plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'TITULAR').length}/${CUPO_TITULARES_MAX}`,
                      borde: 'border-emerald-500/30',
                      colorTit: 'text-emerald-400',
                      items: ordenarTac(plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'TITULAR')),
                    },
                    {
                      key: 'CONVOCADO',
                      titulo: 'Suplentes',
                      cupoTxt: `${plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'CONVOCADO').length}/${CUPO_CONVOCADOS_BANCO}`,
                      borde: 'border-sky-500/30',
                      colorTit: 'text-sky-300',
                      items: ordenarBancoTac(plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'CONVOCADO')),
                    },
                    {
                      key: 'RESERVA',
                      titulo: 'Reserva',
                      cupoTxt: `${plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'RESERVA').length}`,
                      borde: 'border-white/10',
                      colorTit: 'text-slate-200',
                      items: ordenarTac(plantelConGrupoMemo.filter((j) => j.grupo_plantel === 'RESERVA')),
                    },
                  ];
                  const jugSelTac = tacticaSeleccionadoId
                    ? plantelConGrupoMemo.find((j) => j.id === tacticaSeleccionadoId) || null
                    : null;
                  const titularesTac = bloquesTac[0].items.slice(0, 11);
                  const asigSectoresTac = resolverAsignacionSectoresTitulares(
                    titularesTac,
                    formacionActivaLocal,
                    sectoresTacticaLocal
                  );
                  const sectorPorSlotTac = new Map(asigSectoresTac.sectores.map((s) => [s.slot, s]));
                  const lineasTac = ORDEN_LINEAS_TACTICA.map((linea) => ({
                    linea,
                    items: asigSectoresTac.sectores.filter((s) => s.linea === linea),
                  })).filter((g) => g.items.length > 0);
                  const secJugSelTac = jugSelTac && asigSectoresTac.porJugador[jugSelTac.id]
                    ? sectorPorSlotTac.get(asigSectoresTac.porJugador[jugSelTac.id]) || null
                    : null;

                  return (
                    <div className="space-y-3">
                      <div className="rounded-2xl border border-white/10 bg-[#141d2b] p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-xs font-bold text-slate-200">Formación activa</h3>
                          <span className="font-mono text-[11px] text-emerald-300">{formacionActivaLocal}</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1.5">
                          {Object.keys(FORMACIONES_SECTORES).map((fKey) => (
                            <button
                              key={fKey}
                              type="button"
                              onClick={() => {
                                setFormacionActivaLocal(fKey);
                                setTacticaSeleccionadoId(null);
                              }}
                              className={`min-h-[40px] rounded-xl text-xs font-mono font-bold transition-colors ${
                                formacionActivaLocal === fKey
                                  ? 'bg-emerald-600 text-white'
                                  : 'border border-white/10 bg-black/25 text-slate-300 hover:text-white'
                              }`}
                            >
                              {fKey}
                            </button>
                          ))}
                        </div>
                      </div>

                      {jugSelTac ? (
                        <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3 py-2.5 text-xs">
                          <span className="text-emerald-200">
                            Seleccionado: <strong>{jugSelTac.nombre}</strong> ({etiquetaGrupo(jugSelTac.grupo_plantel || 'RESERVA')}{secJugSelTac ? ` · ${secJugSelTac.label}` : ''}).{' '}
                            {jugSelTac.grupo_plantel === 'TITULAR'
                              ? 'Tocá otro sector de la estrategia o un titular para intercambiar.'
                              : 'Tocá otro jugador de otro grupo para intercambiarlos.'}
                          </span>
                          <button
                            type="button"
                            onClick={() => setTacticaSeleccionadoId(null)}
                            className="shrink-0 rounded-lg bg-white/10 px-2.5 py-1 font-semibold text-white"
                          >
                            Cancelar
                          </button>
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-400">
                          Tocá un casillero o titular y luego otro sector (ocupado o libre) para intercambiar al instante, o usá el selector rápido de cada fila.
                        </p>
                      )}

                      {plantelAvisoCupo ? <p className="text-xs font-semibold text-rose-300">{plantelAvisoCupo}</p> : null}

                      {bloquesTac.map((bloque) => (
                        <section key={bloque.key} className={`rounded-2xl border ${bloque.borde} bg-[#141d2b] p-3 space-y-2`}>
                          <div className="flex items-center justify-between">
                            <h3 className={`text-sm font-bold ${bloque.colorTit}`}>{bloque.titulo}</h3>
                            <span className="font-mono text-xs font-semibold text-slate-300 tabular-nums">{bloque.cupoTxt}</span>
                          </div>
                          {bloque.items.length === 0 ? (
                            <p className="text-xs text-slate-400 py-1">Sin jugadores asignados a {bloque.titulo}.</p>
                          ) : (
                            <div className="space-y-2">
                              {bloque.items.map((j, idxFila) => {
                                const attrs = (j.atributos && typeof j.atributos === 'object' ? j.atributos : {}) as Record<string, unknown>;
                                const rawRec = j as unknown as Record<string, unknown>;
                                const lesionFechas = Number(rawRec.lesion_fechas ?? attrs.lesion_fechas ?? 0);
                                const suspInfoComp = obtenerSancionPorCompTs(j, null);
                                const suspFechas = suspInfoComp.suspensiones;
                                const dorsalTxt = j.dorsal && j.dorsal >= 1 && j.dorsal <= 99 ? `#${j.dorsal}` : '—';
                                const formaNum = Number(rawRec.forma ?? attrs.forma ?? 3);
                                const formaTxt = formaNum >= 4 ? 'F↑' : formaNum <= 2 ? 'F↓' : 'F→';
                                const formaCls = formaNum >= 4 ? 'text-emerald-400' : formaNum <= 2 ? 'text-rose-400' : 'text-slate-300';
                                const estaSel = tacticaSeleccionadoId === j.id;
                                const destinos = destinosPorGrupo[bloque.key];
                                const esTitularFila = bloque.key === 'TITULAR';
                                const slotActualFila = esTitularFila ? asigSectoresTac.porJugador[j.id] || '' : '';
                                const secActualFila = slotActualFila ? sectorPorSlotTac.get(slotActualFila) || null : null;
                                const afFila = secActualFila ? evaluarAfinidadSector(j, secActualFila) : null;
                                return (
                                  <div
                                    key={j.id}
                                    className={`rounded-xl border p-2 space-y-1.5 transition-colors ${
                                      estaSel ? 'border-emerald-400 bg-emerald-500/15' : 'border-white/10 bg-black/25'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => intercambiarJugadoresTactica(j.id)}
                                      className="w-full min-h-[42px] flex items-center justify-between gap-2 text-left rounded-lg px-1 py-0.5 hover:bg-white/5"
                                    >
                                      <div className="min-w-0">
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <span className="font-mono text-[10px] font-bold px-1 py-0.5 rounded bg-black/40 border border-white/15 text-slate-200 shrink-0 tabular-nums">{dorsalTxt}</span>
                                          <span className={`font-mono text-xs font-bold w-8 shrink-0 ${bloque.key === 'TITULAR' ? 'text-emerald-400' : bloque.key === 'CONVOCADO' ? 'text-sky-300' : 'text-slate-400'}`}>
                                            {j.posicion}
                                          </span>
                                          <span data-jugador-id={j.id} data-jugador-nombre={j.nombre} className="text-sm font-semibold text-white truncate cursor-pointer hover:text-emerald-300 underline decoration-white/15 underline-offset-2">{j.nombre}</span>
                                          <span className="font-mono text-[11px] text-slate-400 shrink-0 tabular-nums">{j.edad}a</span>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pl-9 mt-0.5 text-[10px] tabular-nums">
                                          {secActualFila && afFila ? (
                                            <span className={`rounded border px-1.5 text-[9px] font-semibold ${afFila.badgeCls}`}>
                                              {secActualFila.label} · {afFila.label}
                                            </span>
                                          ) : null}
                                          <span className={`font-mono font-bold ${formaCls}`}>{formaTxt}</span>
                                          {lesionFechas > 0 ? <span className="font-semibold text-rose-400">Lesión {lesionFechas}f</span> : null}
                                          {suspFechas > 0 ? <span className="font-semibold text-rose-300" title={suspInfoComp.motivo || 'Sanción AFA'}>🟥 Susp. ({suspFechas})</span> : null}
                                          {lesionFechas <= 0 && suspFechas <= 0 ? <span className="text-emerald-400/90">Apto</span> : null}
                                        </div>
                                      </div>
                                      <div className="flex flex-col items-end shrink-0 tabular-nums">
                                        <span className="text-[9px] uppercase tracking-wide text-slate-500 leading-none">MED</span>
                                        <span className="font-mono text-sm font-bold text-white">{j.media}</span>
                                      </div>
                                    </button>
                                    {esTitularFila ? (
                                      <div className="flex items-center gap-1.5">
                                        <label className="shrink-0 text-[10px] font-semibold text-slate-400">Sector:</label>
                                        <select
                                          aria-label={`Sector táctico de ${j.nombre}`}
                                          value={slotActualFila}
                                          onChange={(e) => {
                                            e.stopPropagation();
                                            asignarSectorATitular(j.id, e.target.value);
                                          }}
                                          className="min-h-[36px] flex-1 min-w-0 rounded-lg border border-white/15 bg-black/40 px-2 text-[11px] font-semibold text-white"
                                        >
                                          {lineasTac.map((lg) => (
                                            <optgroup key={lg.linea} label={lg.linea}>
                                              {lg.items.map((sec) => {
                                                const occ = asigSectoresTac.porSlot[sec.slot];
                                                const suf =
                                                  occ && occ.id !== j.id
                                                    ? ` (${occ.nombre.split(' ').slice(-1)[0]})`
                                                    : occ && occ.id === j.id
                                                    ? ' (Actual)'
                                                    : ' (Libre)';
                                                return (
                                                  <option key={sec.slot} value={sec.slot}>
                                                    {sec.label}{suf}
                                                  </option>
                                                );
                                              })}
                                            </optgroup>
                                          ))}
                                        </select>
                                      </div>
                                    ) : null}
                                    <div className="flex items-center gap-1.5">
                                      {bloque.key === 'CONVOCADO' ? (
                                        <div className="flex items-center gap-1 shrink-0">
                                          <button
                                            type="button"
                                            disabled={idxFila === 0}
                                            aria-label={`Subir a ${j.nombre} en el banco`}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              reordenarSuplente(j.id, -1);
                                            }}
                                            className="min-h-[38px] min-w-[34px] rounded-lg border border-sky-500/30 bg-sky-600/15 text-xs font-bold text-sky-200 disabled:opacity-35"
                                          >
                                            ↑
                                          </button>
                                          <button
                                            type="button"
                                            disabled={idxFila === bloque.items.length - 1}
                                            aria-label={`Bajar a ${j.nombre} en el banco`}
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              reordenarSuplente(j.id, 1);
                                            }}
                                            className="min-h-[38px] min-w-[34px] rounded-lg border border-sky-500/30 bg-sky-600/15 text-xs font-bold text-sky-200 disabled:opacity-35"
                                          >
                                            ↓
                                          </button>
                                        </div>
                                      ) : null}
                                      <div className="grid grid-cols-2 gap-1.5 flex-1 min-w-0">
                                        {destinos.map((d) => (
                                          <button
                                            key={d.destino}
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              moverJugadorDeGrupo(j.id, d.destino);
                                            }}
                                            className={`min-h-[38px] rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${d.cls}`}
                                          >
                                            {d.label}
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </section>
                      ))}

                      <section className="rounded-2xl border border-amber-500/30 bg-[#141d2b] p-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-bold text-amber-300">Plan preestablecido de cambios</h3>
                          <span className="font-mono text-[10px] text-slate-400">
                            {planCambiosLocal.max_cambios} cambios · {planCambiosLocal.max_ventanas} ventanas (sin ET)
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1 text-[11px] text-slate-300">
                            <span className="block font-semibold">Máx. cambios</span>
                            <select
                              value={planCambiosLocal.max_cambios}
                              onChange={(e) =>
                                setPlanCambiosLocal((prev) => ({
                                  ...prev,
                                  max_cambios: Number(e.target.value) as 3 | 4 | 5,
                                }))
                              }
                              className="w-full min-h-[36px] rounded-lg border border-white/15 bg-black/35 px-2 font-mono text-xs text-white"
                            >
                              <option value={3}>3 cambios</option>
                              <option value={4}>4 cambios</option>
                              <option value={5}>5 cambios</option>
                            </select>
                          </label>
                          <label className="space-y-1 text-[11px] text-slate-300">
                            <span className="block font-semibold">Ventanas (reg.)</span>
                            <select
                              value={planCambiosLocal.max_ventanas}
                              onChange={(e) =>
                                setPlanCambiosLocal((prev) => ({
                                  ...prev,
                                  max_ventanas: Number(e.target.value) as 1 | 2 | 3,
                                }))
                              }
                              className="w-full min-h-[36px] rounded-lg border border-white/15 bg-black/35 px-2 font-mono text-xs text-white"
                            >
                              <option value={1}>1 ventana</option>
                              <option value={2}>2 ventanas</option>
                              <option value={3}>3 ventanas</option>
                            </select>
                          </label>
                        </div>
                        <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={planCambiosLocal.extra_alargue !== false}
                            onChange={(e) =>
                              setPlanCambiosLocal((prev) => ({
                                ...prev,
                                extra_alargue: e.target.checked,
                              }))
                            }
                            className="rounded border-white/20 bg-black/40 text-amber-500"
                          />
                          <span>+1 cambio y +1 ventana extra en alargue (91'–120')</span>
                        </label>

                        <div className="space-y-2">
                          {planCambiosLocal.reglas.length === 0 ? (
                            <p className="text-[11px] text-slate-400">Sin reglas fijas: el DT usará cambios por fatiga respetando el tope.</p>
                          ) : (
                            planCambiosLocal.reglas.map((regla, rIdx) => {
                              const titOpts = bloquesTac[0].items;
                              const supOpts = bloquesTac[1].items;
                              const valSale = regla.sale_jugador_id ? `J:${regla.sale_jugador_id}` : `C:${regla.criterio_sale || 'CANSADO'}`;
                              return (
                                <div key={rIdx} className="rounded-xl border border-white/10 bg-black/25 p-2 space-y-1.5">
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-[10px] font-bold text-amber-200">Regla #{rIdx + 1}</span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPlanCambiosLocal((prev) => ({
                                          ...prev,
                                          reglas: prev.reglas.filter((_, i) => i !== rIdx),
                                        }))
                                      }
                                      className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-rose-300 hover:bg-rose-500/15"
                                    >
                                      Quitar
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-2 gap-1.5">
                                    <input
                                      type="number"
                                      min={1}
                                      max={90}
                                      value={regla.minuto}
                                      onChange={(e) => {
                                        const minVal = Math.max(1, Math.min(90, Math.round(Number(e.target.value) || 60)));
                                        setPlanCambiosLocal((prev) => ({
                                          ...prev,
                                          reglas: prev.reglas.map((x, i) => (i === rIdx ? { ...x, minuto: minVal } : x)),
                                        }));
                                      }}
                                      aria-label={`Minuto de la regla ${rIdx + 1}`}
                                      className="min-h-[34px] rounded-lg border border-white/15 bg-black/40 px-2 font-mono text-xs text-white"
                                      placeholder="Min"
                                    />
                                    <select
                                      value={regla.condicion}
                                      onChange={(e) => {
                                        const cond = e.target.value as CondicionCambioDT;
                                        setPlanCambiosLocal((prev) => ({
                                          ...prev,
                                          reglas: prev.reglas.map((x, i) => (i === rIdx ? { ...x, condicion: cond } : x)),
                                        }));
                                      }}
                                      className="min-h-[34px] rounded-lg border border-white/15 bg-black/40 px-2 text-[11px] text-white"
                                    >
                                      <option value="SIEMPRE">Siempre</option>
                                      <option value="GANANDO">Ganando</option>
                                      <option value="EMPATANDO">Empatando</option>
                                      <option value="PERDIENDO">Perdiendo</option>
                                    </select>
                                    <select
                                      value={valSale}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        setPlanCambiosLocal((prev) => ({
                                          ...prev,
                                          reglas: prev.reglas.map((x, i) =>
                                            i !== rIdx
                                              ? x
                                              : v.startsWith('J:')
                                              ? { ...x, sale_jugador_id: v.slice(2), criterio_sale: 'JUGADOR' }
                                              : { ...x, sale_jugador_id: '', criterio_sale: v.slice(2) as CriterioSaleCambioDT }
                                          ),
                                        }));
                                      }}
                                      className="min-h-[34px] rounded-lg border border-white/15 bg-black/40 px-2 text-[11px] text-white"
                                    >
                                      <option value="C:CANSADO">Sale: Más fatigado</option>
                                      <option value="C:POR">Sale: Arquero</option>
                                      <option value="C:DEF">Sale: Defensor</option>
                                      <option value="C:MED">Sale: Mediocampista</option>
                                      <option value="C:DEL">Sale: Delantero</option>
                                      {titOpts.map((t) => (
                                        <option key={t.id} value={`J:${t.id}`}>
                                          Sale: {t.nombre} ({t.posicion})
                                        </option>
                                      ))}
                                    </select>
                                    <select
                                      value={regla.entra_jugador_id || ''}
                                      onChange={(e) => {
                                        const ent = e.target.value || '';
                                        setPlanCambiosLocal((prev) => ({
                                          ...prev,
                                          reglas: prev.reglas.map((x, i) => (i === rIdx ? { ...x, entra_jugador_id: ent } : x)),
                                        }));
                                      }}
                                      className="min-h-[34px] rounded-lg border border-white/15 bg-black/40 px-2 text-[11px] text-white"
                                    >
                                      <option value="">Entra: Mejor del banco</option>
                                      {supOpts.map((s) => (
                                        <option key={s.id} value={s.id}>
                                          Entra: {s.nombre} ({s.posicion})
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={planCambiosLocal.reglas.length >= 5}
                            onClick={() =>
                              setPlanCambiosLocal((prev) =>
                                prev.reglas.length >= 5
                                  ? prev
                                  : {
                                      ...prev,
                                      reglas: [
                                        ...prev.reglas,
                                        {
                                          minuto: 60,
                                          sale_jugador_id: '',
                                          criterio_sale: 'CANSADO',
                                          entra_jugador_id: '',
                                          condicion: 'SIEMPRE',
                                        },
                                      ],
                                    }
                              )
                            }
                            className="min-h-[36px] flex-1 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-slate-200 disabled:opacity-40"
                          >
                            + Regla ({planCambiosLocal.reglas.length}/5)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const normalizado = normalizarPlanCambiosDtTs(planCambiosLocal);
                              setPlanCambiosLocal(normalizado);
                              if (onGuardarPlanCambiosDt) {
                                void onGuardarPlanCambiosDt(normalizado);
                              }
                              setAvisoPlanCambios('Plan guardado.');
                              window.setTimeout(() => setAvisoPlanCambios(null), 2200);
                            }}
                            className="min-h-[36px] rounded-xl bg-amber-600 px-3 text-xs font-bold text-white hover:bg-amber-500"
                          >
                            Guardar plan
                          </button>
                        </div>
                        {avisoPlanCambios ? <p className="text-[11px] font-semibold text-emerald-300">{avisoPlanCambios}</p> : null}
                      </section>
                    </div>
                  );
                })()
              ) : (
                <>
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                    {([
                      { k: 'TODOS', l: `Todos (${plantelConGrupoMemo.length})` },
                      { k: 'TITULAR', l: 'Titulares' },
                      { k: 'CONVOCADO', l: 'Suplentes' },
                      { k: 'RESERVA', l: 'Reserva' },
                    ] as Array<{ k: PlantelFiltroGrupo; l: string }>).map((fg) => (
                      <button
                        key={fg.k}
                        type="button"
                        onClick={() => setPlantelFiltroGrupo(fg.k)}
                        className={`shrink-0 whitespace-nowrap rounded-lg px-2.5 py-1 text-xs font-semibold ${plantelFiltroGrupo === fg.k ? 'bg-sky-600 text-white' : 'bg-white/5 text-slate-300'}`}
                      >
                        {fg.l}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['TODOS', 'POR', 'DEF', 'MED', 'DEL'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setPlantelFiltroPos(pos)}
                        className={`px-2.5 py-1 rounded-lg text-xs ${plantelFiltroPos === pos ? 'bg-emerald-600 text-white' : 'bg-white/5 text-slate-300'}`}
                      >
                        {pos}
                      </button>
                    ))}
                    <button type="button" onClick={() => setPlantelFiltroEdad(plantelFiltroEdad === 'TODAS' ? 'SUB20' : 'TODAS')}>
                      {plantelFiltroEdad}
                    </button>
                    <button type="button" onClick={() => setPlantelOrden(plantelOrden === 'media_desc' ? 'default' : 'media_desc')}>
                      {plantelOrden}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPlantelFiltroGrupo('TODOS');
                        setPlantelFiltroPos('TODOS');
                        setPlantelFiltroEdad('TODAS');
                        setPlantelOrden('default');
                      }}
                    >
                      Limpiar
                    </button>
                  </div>
                  {plantelAvisoCupo ? <p className="text-xs text-rose-300">{plantelAvisoCupo}</p> : null}
                  <p className="text-xs text-slate-400">Plantel filtrado: {plantelListaMemo.length}</p>
                  <div className="space-y-2.5">
                    {([
                      { key: 'TITULAR' as GrupoPlantel, titulo: 'Titulares' },
                      { key: 'CONVOCADO' as GrupoPlantel, titulo: 'Suplentes' },
                      { key: 'RESERVA' as GrupoPlantel, titulo: 'Reserva' },
                    ])
                      .filter((b) => plantelFiltroGrupo === 'TODOS' || plantelFiltroGrupo === b.key)
                      .map((b) => {
                        const items = plantelListaMemo.filter((j) => j.grupo_plantel === b.key);
                        const abierto = plantelFiltroGrupo !== 'TODOS' ? true : gruposPlantelAbiertos[b.key];
                        return (
                          <details
                            key={b.key}
                            open={abierto}
                            onToggle={(e) => {
                              const open = (e.currentTarget as HTMLDetailsElement).open;
                              setGruposPlantelAbiertos((prev) => ({ ...prev, [b.key]: open }));
                            }}
                            className="rounded-xl border border-white/10 bg-[#141d2b] overflow-hidden"
                          >
                            <summary className="cursor-pointer px-3 py-2 text-xs font-bold text-slate-200 flex items-center justify-between">
                              <span>{b.titulo}</span>
                              <span className="font-mono text-[11px] text-slate-400">{items.length}</span>
                            </summary>
                            <div className="divide-y divide-white/5">
                              {items.map((j) => {
                                const ins = obtenerInsigniasCesionCoprop(j);
                                const otrosGrupos = (['TITULAR', 'CONVOCADO', 'RESERVA'] as GrupoPlantel[]).filter((g) => g !== b.key);
                                return (
                                  <div key={j.id} className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div className="min-w-0">
                                      <p className="font-semibold text-white truncate">{j.posicion} · <span data-jugador-id={j.id} data-jugador-nombre={j.nombre} className="cursor-pointer hover:text-emerald-300 underline decoration-white/15 underline-offset-2">{j.nombre}</span> · {j.edad}a · MED {j.media}</p>
                                      {ins.cesionTexto ? <span className="mr-1.5 inline-block text-[10px] text-sky-300">{ins.cesionTexto}</span> : null}
                                      {ins.copropiedadTexto ? <span className="inline-block text-[10px] text-amber-300">{ins.copropiedadTexto}</span> : null}
                                    </div>
                                    <div className="flex gap-1.5">
                                      {otrosGrupos.map((g) => (
                                        <button
                                          key={g}
                                          type="button"
                                          onClick={() => moverJugadorDeGrupo(j.id, g)}
                                          className="min-h-[32px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-semibold text-slate-200"
                                        >
                                          {g === 'TITULAR' ? '→ Titulares' : g === 'CONVOCADO' ? '→ Suplentes' : '→ Reserva'}
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </details>
                        );
                      })}
                  </div>
                </>
              )}
            </div>
          ) : tab === 'mercado' ? (
            <div id="view-mercado" className="p-4 space-y-2">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => startTransition(() => { setMercadoSubtab('todos'); setMercadoPagina(1); })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${mercadoSubtab === 'todos' ? 'bg-emerald-600 text-white' : 'bg-white/5 text-slate-300'}`}
                >
                  Buscar
                </button>
                <button
                  type="button"
                  onClick={() => startTransition(() => { setMercadoSubtab('libres'); setMercadoPagina(1); })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${mercadoSubtab === 'libres' ? 'bg-emerald-600 text-white' : 'bg-white/5 text-slate-300'}`}
                >
                  Libres ({libresCountMemo})
                </button>
                <button
                  type="button"
                  onClick={() => startTransition(() => { setMercadoSubtab('publicados'); setMercadoPagina(1); })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${mercadoSubtab === 'publicados' ? 'bg-emerald-600 text-white' : 'bg-white/5 text-slate-300'}`}
                >
                  Publicados ({publicadosCountMemo})
                </button>
                <button
                  type="button"
                  onClick={() => startTransition(() => { setMercadoSubtab('pujas'); setMercadoPagina(1); })}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${mercadoSubtab === 'pujas' ? 'bg-emerald-600 text-white' : 'bg-white/5 text-slate-300'}`}
                >
                  Pujas{pujasCountMemo > 0 ? ` (${pujasCountMemo})` : ''}
                </button>
              </div>
              {mercadoSubtab === 'pujas' ? (
                <div className="space-y-1.5">
                  {pujasActivasMemo.length === 0 ? (
                    <p className="text-xs text-slate-400">No hay pujas activas en este momento.</p>
                  ) : (
                    pujasActivasMemo.map((pj) => (
                      <div key={pj.id} className="rounded-lg bg-black/20 px-3 py-2 text-xs flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-white truncate">{pj.jugador_nombre || 'Futbolista'}</p>
                          <p className="text-[11px] text-slate-400 truncate">{pj.estado || 'PENDIENTE'}{pj.mensaje ? ` · ${pj.mensaje}` : ''}</p>
                        </div>
                        <span className="font-mono font-bold text-emerald-400 tabular-nums shrink-0">
                          ${Number(pj.contraoferta_monto ?? pj.monto_oferta ?? 0).toLocaleString('es-AR')}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              ) : mercadoSubtab === 'publicados' ? (
                <div className="space-y-1.5">
                  {publicadosFiltradosMemo.length === 0 ? (
                    <p className="text-xs text-slate-400">No hay futbolistas publicados actualmente.</p>
                  ) : (
                    publicadosFiltradosMemo.map((pub, idx) => (
                      <div key={String((pub as { id?: string }).id || idx)} className="rounded-lg bg-black/20 px-3 py-2 text-xs">
                        <p className="font-semibold text-white">{String((pub as { jugador_nombre?: string }).jugador_nombre || 'Publicación')}</p>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="search"
                      value={mercadoBusquedaInput}
                      onChange={(e) => setMercadoBusquedaInput(e.target.value)}
                      placeholder="Buscar futbolista, club o país..."
                      className="min-h-[40px] px-3 rounded-xl bg-black/30 border border-white/15 text-xs text-white"
                    />
                    {(['TODOS', 'POR', 'DEF', 'MED', 'DEL'] as const).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => startTransition(() => { setMercadoFiltroPos(pos); setMercadoPagina(1); })}
                        className={`px-2.5 py-1 rounded-lg text-xs ${mercadoFiltroPos === pos ? 'bg-emerald-600 text-white' : 'bg-white/5 text-slate-300'}`}
                      >
                        {pos}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => startTransition(() => { setMercadoOrden(mercadoOrden === 'media_desc' ? 'valor_asc' : 'media_desc'); setMercadoPagina(1); })}
                    >
                      {mercadoOrden}
                    </button>
                  </div>
                  <p className="text-xs text-slate-400">
                    Mostrando {mercadoPaginaSlice.length} de {mercadoFiltradoMemo.length} (Pág. {paginaMercadoActual}/{totalPaginasMercado})
                  </p>
                  <div className="space-y-1.5">
                    {mercadoPaginaSlice.map((mj) => {
                      const ins = obtenerInsigniasCesionCoprop(mj);
                      return (
                        <div key={mj.id} className="rounded-lg bg-black/20 px-3 py-2 text-xs">
                          <p className="font-semibold text-white">{mj.nombre} · {mj.posicion} · {mj.media}</p>
                          {ins.cesionTexto ? <span className="mr-1.5 inline-block text-[10px] text-sky-300">{ins.cesionTexto}</span> : null}
                          {ins.copropiedadTexto ? <span className="inline-block text-[10px] text-amber-300">{ins.copropiedadTexto}</span> : null}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      disabled={paginaMercadoActual <= 1}
                      onClick={() => startTransition(() => setMercadoPagina((p) => Math.max(1, p - 1)))}
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      disabled={paginaMercadoActual >= totalPaginasMercado}
                      onClick={() => startTransition(() => setMercadoPagina((p) => Math.min(totalPaginasMercado, p + 1)))}
                    >
                      Siguiente
                    </button>
                  </div>
                </>
              )}
              {avisoRedMercado ? <p className="text-xs text-rose-300">{avisoRedMercado}</p> : null}
              <button
                type="button"
                disabled={enviandoOferta}
                onClick={() =>
                  void enviarOfertaConIdempotencia({
                    formScope: 'default',
                    jugadorId: 'default',
                    tipoOperacion: 'OFERTA',
                    enviar: async () => {},
                  })
                }
              >
                {enviandoOferta ? 'Enviando...' : 'Enviar oferta'}
              </button>
              <button
                type="button"
                disabled={avanzandoDia}
                onClick={async () => {
                  if (avanceDiaRef.current) return;
                  avanceDiaRef.current = true;
                  setAvanzandoDia(true);
                  try {
                    await ejecutarAvanceLocalProtegido(async () => {});
                  } finally {
                    avanceDiaRef.current = false;
                    setAvanzandoDia(false);
                  }
                }}
              >
                {avanzandoDia ? 'Avanzando...' : 'Avanzar +1 día virtual'}
              </button>
              <button type="button" onClick={() => void responderCorreoDTOptimista(correosLocal[0]?.id || '', 'ANIMAR')}>
                Animar
              </button>
            </div>
          ) : tab === 'competiciones' ? (
            <div className="p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#141d2b] p-2.5">
                <select
                  aria-label="Seleccionar competición"
                  value={competicionSeleccionadaMemo?.id || ''}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    startTransition(() => setCompeticionActivaId(nextId));
                  }}
                  className="min-h-[40px] flex-1 rounded-lg border border-white/15 bg-black/30 px-3 text-xs font-semibold text-white"
                >
                  {competicionesDisponiblesMemo.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-5 gap-1 rounded-lg bg-black/25 p-1">
                  {([
                    { k: 'tabla', lbl: 'Tabla' },
                    { k: 'llaves', lbl: 'Llaves' },
                    { k: 'fixture', lbl: 'Fixture' },
                    { k: 'estadisticas', lbl: 'Estadíst.' },
                    { k: 'salon_fama', lbl: 'Palmarés' },
                  ] as const).map((st) => (
                    <button
                      key={st.k}
                      type="button"
                      onClick={() => startTransition(() => setCompSubTab(st.k))}
                      className={`min-h-[36px] rounded-md px-1.5 text-[10px] sm:text-[11px] font-semibold truncate transition-colors ${
                        compSubTab === st.k
                          ? 'bg-emerald-600 text-white'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {st.lbl}
                    </button>
                  ))}
                </div>
              </div>

              {(() => {
                const compNombre = competicionSeleccionadaMemo?.nombre || 'Primera División';
                const compIdSelNorm = String(competicionSeleccionadaMemo?.id ?? '').trim().toLowerCase();
                const compNombreNorm = compNombre.trim().toLowerCase();
                const esPN = compNombreNorm.includes('nacional');
                const tempSelStr = String(inicioDatos?.temporada_actual ?? 1);
                const clubesArr = Array.isArray(inicioDatos?.clubes)
                  ? (inicioDatos.clubes as Array<Record<string, unknown>>)
                  : [];
                const clubNombreMap = new Map<string, string>();
                for (const cl of clubesArr) {
                  if (cl?.id) clubNombreMap.set(String(cl.id), String(cl.nombre || 'Club'));
                }
                const allPartidos = Array.isArray(inicioDatos?.partidos)
                  ? (inicioDatos.partidos as Array<Record<string, unknown>>)
                  : [];
                const postPartidos = allPartidos.filter((p) => {
                  if (!p || String(p.temporada ?? 1) !== tempSelStr) return false;
                  if (!esFasePostemporadaTs(p.fase)) return false;
                  const cid = String(p.competicion_id ?? '').trim().toLowerCase();
                  const pNom = String(p.comp_nombre ?? '').trim().toLowerCase();
                  return !compIdSelNorm || cid === compIdSelNorm || pNom === compIdSelNorm || (compNombreNorm !== '' && pNom === compNombreNorm);
                });
                const ordenCanonico = ['FINAL_PRIMER_ASCENSO', 'DIECISEISAVOS', 'OCTAVOS', 'CUARTOS', 'SEMIFINAL', 'FINAL'];
                const fasesMap = new Map<string, Array<Record<string, unknown>>>();
                for (const m of postPartidos) {
                  const fKey = String(m.fase || '').trim().toUpperCase();
                  if (!fKey) continue;
                  if (!fasesMap.has(fKey)) fasesMap.set(fKey, []);
                  fasesMap.get(fKey)!.push(m);
                }
                for (const lista of fasesMap.values()) {
                  lista.sort((a, b) => Number(a.jornada || 0) - Number(b.jornada || 0));
                }
                const ordenRestantes = Array.from(fasesMap.keys())
                  .filter((k) => !ordenCanonico.includes(k))
                  .sort((kA, kB) => {
                    const minJA = Math.min(...(fasesMap.get(kA) || []).map((m) => Number(m.jornada || 0)));
                    const minJB = Math.min(...(fasesMap.get(kB) || []).map((m) => Number(m.jornada || 0)));
                    if (minJA !== minJB) return minJA - minJB;
                    return kA.localeCompare(kB);
                  });
                const ordenRondas = [...ordenCanonico.filter((k) => fasesMap.has(k)), ...ordenRestantes];
                const labelRonda = (f: string) => {
                  if (f === 'FINAL_PRIMER_ASCENSO') return esPN ? 'Final 1.º Ascenso (1.º A vs 1.º B)' : 'Final 1.º Ascenso';
                  if (f === 'DIECISEISAVOS') return '16avos';
                  if (esPN && f === 'OCTAVOS') return 'Reducido · 1.ª Ronda (2.º–9.º A vs B)';
                  if (esPN && f === 'REPECHAJE') return 'Reducido · Repechaje';
                  if (esPN && f === 'CUARTOS') return 'Reducido · Cuartos (+ perdedor Final)';
                  if (esPN && f === 'SEMIFINAL') return 'Reducido · Semifinales';
                  if (esPN && f === 'FINAL') return 'Reducido · Final 2.º Ascenso';
                  return f.replace(/_/g, ' ');
                };
                const ganadorDe = (m: Record<string, unknown>): string | null => {
                  if (!m.jugado) return null;
                  const gl = Number(m.goles_local ?? 0);
                  const gv = Number(m.goles_visitante ?? 0);
                  if (gl > gv) return String(m.local_id || '');
                  if (gv > gl) return String(m.visitante_id || '');
                  const pl = m.penales_local;
                  const pv = m.penales_visitante;
                  if (pl == null || pv == null || Number(pl) === Number(pv)) return null;
                  return Number(pl) > Number(pv) ? String(m.local_id || '') : String(m.visitante_id || '');
                };
                const renderBloqueLlaves = () => {
                  const final1 = esPN ? postPartidos.find((m) => String(m.fase || '').toUpperCase() === 'FINAL_PRIMER_ASCENSO' && m.jugado) : null;
                  const final2 = esPN ? postPartidos.find((m) => String(m.fase || '').toUpperCase() === 'FINAL' && m.jugado) : null;
                  const asc1Id = final1 ? ganadorDe(final1) : null;
                  const asc2Id = final2 ? ganadorDe(final2) : null;
                  return (
                    <div className="rounded-xl border border-white/10 bg-[#141d2b] p-3 space-y-3 text-xs">
                      <div className="space-y-0.5">
                        <p className="font-bold text-emerald-400">
                          Llaves / Playoffs y Ascenso · {compNombre}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {esPN
                            ? '1.º A vs 1.º B por el 1.º ascenso · Reducido 2.º–9.º cruzado (+ perdedor Final) por el 2.º ascenso. Todo empate se define por penales.'
                            : 'Mejor ubicado local salvo la Final (estadio neutral). Todo empate se define por penales.'}
                        </p>
                      </div>
                      {esPN ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <div className="rounded-lg border border-emerald-500/35 bg-emerald-950/30 p-2">
                            <p className="text-[10px] font-bold uppercase text-emerald-300">1.º Ascenso Confirmado</p>
                            <p className="font-bold text-white">{asc1Id ? clubNombreMap.get(asc1Id) || asc1Id : 'Pendiente'}</p>
                          </div>
                          <div className="rounded-lg border border-sky-500/35 bg-sky-950/30 p-2">
                            <p className="text-[10px] font-bold uppercase text-sky-300">2.º Ascenso Confirmado</p>
                            <p className="font-bold text-white">{asc2Id ? clubNombreMap.get(asc2Id) || asc2Id : 'Pendiente'}</p>
                          </div>
                        </div>
                      ) : null}
                      {postPartidos.length === 0 ? (
                        <p className="text-slate-400">
                          Aún no hay cruces de eliminación directa generados para {compNombre}.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {ordenRondas.map((rk) => {
                            const lista = fasesMap.get(rk) || [];
                            if (lista.length === 0) return null;
                            return (
                              <div key={rk} className="space-y-1">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                                  {labelRonda(rk)}
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                  {lista.map((m, idx) => {
                                    const empPend = esEmpateSinPenalesTs(m);
                                    const gan = ganadorDe(m);
                                    const locNom = clubNombreMap.get(String(m.local_id || '')) || String(m.local_nombre || 'Local');
                                    const visNom = clubNombreMap.get(String(m.visitante_id || '')) || String(m.visitante_nombre || 'Visitante');
                                    const esNeutral = esPartidoEstadioNeutralTs(m, compNombre);
                                    const resObjM = m.resumen_estadisticas;
                                    const rawN = resObjM && typeof resObjM === 'object' && !Array.isArray(resObjM)
                                      ? (resObjM as Record<string, unknown>)._neutral
                                      : null;
                                    const tieneSplit = esNeutral && m.jugado && Array.isArray(rawN) && rawN.length >= 4;
                                    return (
                                      <div
                                        key={String(m.id || `${rk}-${idx}`)}
                                        className={`rounded-lg border px-2.5 py-2 space-y-1 ${
                                          empPend ? 'border-amber-400/60 bg-amber-950/20' : 'border-white/10 bg-black/25'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <div className="min-w-0 flex-1 space-y-0.5">
                                            <p className={`text-[10px] truncate ${esNeutral ? 'text-sky-300 font-semibold' : 'text-slate-400'}`}>
                                              {esNeutral ? 'Estadio neutral' : `Local: ${locNom}`}
                                            </p>
                                            <p className={`truncate ${gan === String(m.local_id) ? 'text-emerald-300 font-bold' : 'text-white'}`}>{locNom}</p>
                                            <p className={`truncate ${gan === String(m.visitante_id) ? 'text-emerald-300 font-bold' : 'text-white'}`}>{visNom}</p>
                                          </div>
                                          <div className="text-right font-mono shrink-0 tabular-nums">
                                            {m.jugado ? (
                                              <>
                                                <p className="font-bold text-emerald-300">{String(m.goles_local ?? 0)}-{String(m.goles_visitante ?? 0)}</p>
                                                {m.penales_local != null && m.penales_visitante != null ? (
                                                  <p className="text-[10px] text-amber-300">Pen: {String(m.penales_local)}-{String(m.penales_visitante)}</p>
                                                ) : empPend ? (
                                                  <p className="text-[10px] text-amber-300 font-sans">Pen. pend.</p>
                                                ) : null}
                                              </>
                                            ) : (
                                              <span className="text-slate-400">Pend.</span>
                                            )}
                                          </div>
                                        </div>
                                        {tieneSplit ? (
                                          <div className="pt-1 border-t border-white/10 space-y-0.5">
                                            <div className="flex flex-wrap justify-between gap-1 text-[9px] text-slate-300 tabular-nums">
                                              <span className="truncate"><strong className="text-emerald-300">{locNom}</strong>: {Math.round(Number(rawN[0] || 0)).toLocaleString('es-AR')} ({Math.round(Number(rawN[2] || 50))} %)</span>
                                              <span className="truncate"><strong className="text-sky-300">{visNom}</strong>: {Math.round(Number(rawN[1] || 0)).toLocaleString('es-AR')} ({Math.round(Number(rawN[3] || 50))} %)</span>
                                            </div>
                                            <div className="h-1 w-full rounded-full overflow-hidden bg-slate-800 flex">
                                              <div className="h-full bg-emerald-500" style={{ width: `${Math.round(Number(rawN[2] || 50))}%` }} />
                                              <div className="h-full bg-sky-500" style={{ width: `${Math.round(Number(rawN[3] || 50))}%` }} />
                                            </div>
                                          </div>
                                        ) : null}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                };

                if (compSubTab === 'llaves') {
                  return renderBloqueLlaves();
                }
                if (compSubTab === 'tabla') {
                  return (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-white/10 bg-[#141d2b] p-3 space-y-1.5 text-xs">
                        <p className="font-bold text-emerald-400">
                          Tabla · {competicionSeleccionadaMemo?.nombre || 'Primera División'}
                        </p>
                        {torneosTablaMemo.length === 0 ? (
                          <p className="text-slate-400">Sin datos de tabla disponibles todavía.</p>
                        ) : (
                          torneosTablaMemo.map((row, idx) => (
                            <div key={row?.club_id || row?.nombre || idx} className="flex items-center justify-between border-b border-white/5 py-1.5">
                              <span className="text-white truncate">{idx + 1}. {row?.nombre || 'Club'}</span>
                              <span className="font-mono font-bold text-emerald-300">{row?.pts ?? 0} pts</span>
                            </div>
                          ))
                        )}
                      </div>
                      {postPartidos.length > 0 ? renderBloqueLlaves() : null}
                    </div>
                  );
                }
                if (compSubTab === 'fixture') {
                  return (
                    <div className="rounded-xl border border-white/10 bg-[#141d2b] p-3 space-y-1.5 text-xs">
                      <p className="font-bold text-emerald-400">
                        Fixture · {competicionSeleccionadaMemo?.nombre || 'Primera División'}
                      </p>
                      {torneosFixtureMemo.length === 0 ? (
                        <p className="text-slate-400">Sin partidos programados para esta competición.</p>
                      ) : (
                        torneosFixtureMemo.map((item, idx) => {
                          const itRec = item as unknown as Record<string, unknown>;
                          const esNeutFix = esPartidoEstadioNeutralTs(itRec, compNombre);
                          const resObjF = itRec.resumen_estadisticas;
                          const rawNF = resObjF && typeof resObjF === 'object' && !Array.isArray(resObjF)
                            ? (resObjF as Record<string, unknown>)._neutral
                            : null;
                          const tieneSplitF = esNeutFix && Array.isArray(rawNF) && rawNF.length >= 4;
                          return (
                            <div key={item?.id || `${item?.comp_nombre || 'c'}-${item?.jornada || idx}-${idx}`} className="border-b border-white/5 py-1.5 space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <div className="min-w-0">
                                  <span className="text-white truncate block">J{item?.jornada ?? '-'} · {item?.rival_nombre || 'Rival'}</span>
                                  {esNeutFix ? <span className="text-[10px] text-sky-300 font-semibold">Estadio neutral</span> : null}
                                </div>
                                <span className="font-mono text-slate-400 shrink-0">{item?.marcador || item?.estado || 'Pend.'}</span>
                              </div>
                              {tieneSplitF ? (
                                <div className="h-1 w-full rounded-full overflow-hidden bg-slate-800 flex">
                                  <div className="h-full bg-emerald-500" style={{ width: `${Math.round(Number(rawNF[2] || 50))}%` }} />
                                  <div className="h-full bg-sky-500" style={{ width: `${Math.round(Number(rawNF[3] || 50))}%` }} />
                                </div>
                              ) : null}
                            </div>
                          );
                        })
                      )}
                    </div>
                  );
                }
                return null;
              })()}
              {compSubTab === 'estadisticas' ? (
                <div className="rounded-xl border border-white/10 bg-[#141d2b] p-3 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-emerald-400">
                      Estadísticas · {competicionSeleccionadaMemo?.nombre || 'Primera División'}
                    </p>
                    <div className="flex flex-wrap gap-1 rounded-lg bg-black/25 p-1">
                      {([
                        { k: 'goleadores', lbl: 'Goleadores' },
                        { k: 'asistencias', lbl: 'Asistencias' },
                        { k: 'mvp', lbl: 'Figura del Torneo (MVP)' },
                        { k: 'valoracion', lbl: 'Mejor valoración' },
                        { k: 'tarjetas', lbl: 'Tarjetas' },
                      ] as const).map((st) => (
                        <button
                          key={st.k}
                          type="button"
                          onClick={() => startTransition(() => setCompStatsSubTab(st.k))}
                          className={`min-h-[30px] rounded-md px-2 text-[11px] font-semibold transition-colors ${
                            compStatsSubTab === st.k
                              ? 'bg-emerald-600 text-white'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {st.lbl}
                        </button>
                      ))}
                    </div>
                  </div>
                  {torneosEstadisticasMemo.length === 0 ? (
                    <p className="text-slate-400">Sin registros estadísticos todavía.</p>
                  ) : (
                    torneosEstadisticasMemo.map((est, idx) => (
                      <div key={`${est?.id || est?.clubId || 'c'}-${est?.nombre || 'j'}-${idx}`} className="flex items-center justify-between gap-2 border-b border-white/5 py-1.5">
                        <div className="min-w-0">
                          <span data-jugador-id={est?.id || ''} data-jugador-nombre={est?.nombre || ''} className="text-white truncate cursor-pointer hover:text-emerald-300 underline decoration-white/15 underline-offset-2">
                            {idx + 1}. {est?.nombre || 'Jugador'}
                          </span>
                          {est?.clubNombre ? (
                            <span className="ml-1.5 text-[10px] text-slate-400">{est.clubNombre}</span>
                          ) : null}
                        </div>
                        <div className="flex items-center gap-2 shrink-0 font-mono">
                          <span className="text-[10px] text-slate-400">{est?.pj || est?.pjVal || '—'} PJ</span>
                          {compStatsSubTab === 'goleadores' ? (
                            <span className="font-bold text-emerald-300">{est?.goles ?? 0} G</span>
                          ) : compStatsSubTab === 'asistencias' ? (
                            <span className="font-bold text-sky-300">{est?.asistencias ?? 0} A</span>
                          ) : compStatsSubTab === 'mvp' ? (
                            <span className="font-bold text-amber-300">
                              {Number(est?.puntajeMvp || 0).toFixed(2)} pts ({est?.goles ?? 0}G·{est?.asistencias ?? 0}A·{Number(est?.promedioValoracion || 0).toFixed(2)})
                            </span>
                          ) : compStatsSubTab === 'valoracion' ? (
                            <span className="font-bold text-amber-300">{Number(est?.promedioValoracion || 0).toFixed(2)}</span>
                          ) : (
                            <span>
                              <span className="text-amber-300">{est?.amarillas ?? 0}A</span>{' '}
                              <span className="text-rose-400">{est?.rojas ?? 0}R</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-white/10 bg-[#141d2b] p-3 space-y-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold text-amber-300">Salón de la Fama</p>
                    <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/25 p-1">
                      {([
                        { k: 'podios', lbl: 'Podios' },
                        { k: 'historial_primera', lbl: 'Historial Primera' },
                        { k: 'records', lbl: 'Récords' },
                      ] as const).map((hs) => (
                        <button
                          key={hs.k}
                          type="button"
                          onClick={() => startTransition(() => setHallSubTab(hs.k))}
                          className={`min-h-[32px] rounded-md px-2 text-[11px] font-semibold transition-colors ${
                            hallSubTab === hs.k ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {hs.lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  {hallSubTab === 'podios' ? (
                    <div className="space-y-3">
                      {(() => {
                        const porComp = salonFamaCompactoMemo?.por_competicion || {};
                        const idsComp = Array.from(
                          new Set([
                            ...Object.keys(porComp),
                            ...competicionesDisponiblesMemo.map((c) => c.id),
                          ])
                        ).filter(Boolean);
                        const compSelId =
                          hallPalmaresCompId && idsComp.includes(hallPalmaresCompId)
                            ? hallPalmaresCompId
                            : idsComp[0] || '';
                        const listaPalmares = (compSelId ? porComp[compSelId] || [] : [])
                          .slice()
                          .sort((a, b) => Number(b.temporada || 0) - Number(a.temporada || 0));
                        const nombreCompSel = (id: string) =>
                          competicionesDisponiblesMemo.find((c) => c.id === id)?.nombre || id;
                        const resolverEscudoPorNombre = (nombre: string, fallback: string) => {
                          if (fallback && !fallback.startsWith('data:')) return fallback;
                          const clubesArr = Array.isArray(inicioDatos?.clubes)
                            ? (inicioDatos.clubes as Array<Record<string, unknown>>)
                            : [];
                          const hit = clubesArr.find(
                            (cl) =>
                              String(cl?.nombre || '').trim().toLowerCase() ===
                              String(nombre || '').trim().toLowerCase()
                          );
                          return String(hit?.escudo_base64 || hit?.escudo_url || fallback || '');
                        };
                        return (
                          <div className="rounded-xl border border-amber-500/25 bg-black/25 p-2.5 space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                                Palmarés por competición
                              </span>
                              {idsComp.length > 0 ? (
                                <select
                                  value={compSelId}
                                  onChange={(e) => setHallPalmaresCompId(e.target.value)}
                                  className="min-h-[32px] rounded-lg border border-white/15 bg-[#0f1724] px-2 text-[11px] text-white"
                                >
                                  {idsComp.map((id) => (
                                    <option key={id} value={id}>
                                      {nombreCompSel(id)}
                                    </option>
                                  ))}
                                </select>
                              ) : null}
                            </div>
                            {listaPalmares.length === 0 ? (
                              <p className="text-[11px] text-slate-400">
                                Aún no hay campeones registrados para esta competición.
                              </p>
                            ) : (
                              <div className="space-y-1.5 tabular-nums">
                                {listaPalmares.map((row) => {
                                  const escCamp = resolverEscudoPorNombre(
                                    row.campeon_nombre,
                                    row.campeon_escudo
                                  );
                                  const escSub = resolverEscudoPorNombre(
                                    row.subcampeon_nombre,
                                    row.subcampeon_escudo
                                  );
                                  return (
                                    <div
                                      key={`${compSelId}-${row.temporada}`}
                                      className="grid grid-cols-[54px_1fr_1fr] items-center gap-2 border-b border-white/5 py-1.5 text-[11px]"
                                    >
                                      <span className="font-bold text-amber-300">
                                        T{row.temporada}
                                      </span>
                                      <span className="flex items-center gap-1.5 min-w-0 text-emerald-300 font-semibold">
                                        {escCamp ? (
                                          <img
                                            src={escCamp}
                                            alt=""
                                            className="w-4 h-4 object-contain shrink-0"
                                          />
                                        ) : null}
                                        <span className="truncate">{row.campeon_nombre || '—'}</span>
                                      </span>
                                      <span className="flex items-center gap-1.5 min-w-0 text-slate-300">
                                        {escSub ? (
                                          <img
                                            src={escSub}
                                            alt=""
                                            className="w-4 h-4 object-contain shrink-0"
                                          />
                                        ) : null}
                                        <span className="truncate">
                                          {row.subcampeon_nombre || '—'}
                                        </span>
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      <div className="space-y-1.5">
                        {(salonFamaCompactoMemo?.podios_argentinos || []).length === 0 ? (
                          <p className="text-slate-400">Aún no hay podios argentinos registrados.</p>
                        ) : (
                          (salonFamaCompactoMemo?.podios_argentinos || []).map((p, idx) => (
                            <div key={`${p.temporada}-${p.competicion}-${idx}`} className="border-b border-white/5 py-1.5 space-y-0.5 tabular-nums">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-white truncate">
                                  <strong className="text-amber-300">T{p.temporada}</strong> · {p.competicion}
                                </span>
                                <span className="font-bold text-emerald-300 shrink-0">{p.campeon || '—'}</span>
                              </div>
                              <p className="text-[11px] text-slate-400">
                                {p.subcampeon ? `Sub: ${p.subcampeon}` : ''}
                                {p.tercero ? ` · 3°: ${p.tercero}` : ''}
                                {p.goleador ? ` · Gol: ${p.goleador}` : ''}
                                {p.mvp ? ` · MVP: ${p.mvp}` : ''}
                              </p>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  ) : hallSubTab === 'historial_primera' ? (
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-300 font-semibold">Temporada</span>
                        <select
                          aria-label="Seleccionar temporada de Historial Primera"
                          value={histPrimeraTempSel}
                          onChange={(e) => setHistPrimeraTempSel(e.target.value)}
                          className="min-h-[34px] rounded-lg border border-white/15 bg-black/30 px-2.5 text-xs text-white"
                        >
                          <option value="ACUMULADO">Acumulado histórico</option>
                          {temporadasHistorialPrimeraMemo.map((t) => (
                            <option key={t} value={String(t)}>
                              T{t}
                            </option>
                          ))}
                        </select>
                      </div>
                      {filasHistorialPrimeraMemo.length === 0 ? (
                        <p className="text-slate-400">Sin cierres de tabla anual de Primera División todavía.</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left tabular-nums">
                            <thead>
                              <tr className="border-b border-white/10 text-slate-400">
                                <th className="py-1 pr-2">#</th>
                                <th className="py-1 pr-2">Club</th>
                                <th className="py-1 px-1.5 text-right">Pts</th>
                                <th className="py-1 px-1.5 text-right">PJ</th>
                                <th className="py-1 px-1.5 text-right">DG</th>
                                {histPrimeraTempSel === 'ACUMULADO' ? (
                                  <th className="py-1 pl-1.5 text-right">Temp.</th>
                                ) : null}
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-white/5 text-white">
                              {filasHistorialPrimeraMemo.map((r, idx) => (
                                <tr key={r.nombre}>
                                  <td className="py-1 pr-2 font-mono text-amber-300">{idx + 1}</td>
                                  <td className="py-1 pr-2 truncate max-w-[160px]">{r.nombre}</td>
                                  <td className="py-1 px-1.5 text-right font-mono font-bold text-emerald-300">{r.pts}</td>
                                  <td className="py-1 px-1.5 text-right font-mono text-slate-300">{r.pj}</td>
                                  <td className={`py-1 px-1.5 text-right font-mono ${r.dg >= 0 ? 'text-sky-300' : 'text-rose-300'}`}>
                                    {r.dg >= 0 ? '+' : ''}
                                    {r.dg}
                                  </td>
                                  {histPrimeraTempSel === 'ACUMULADO' ? (
                                    <td className="py-1 pl-1.5 text-right font-mono text-slate-400">{r.temporadas}</td>
                                  ) : null}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 tabular-nums">
                      {([
                        { titulo: 'Top 10 Goles', items: salonFamaCompactoMemo?.records_historicos.goles || [], color: 'text-emerald-400' },
                        { titulo: 'Top 10 Asistencias', items: salonFamaCompactoMemo?.records_historicos.asistencias || [], color: 'text-sky-300' },
                        { titulo: 'Top 10 Presencias', items: salonFamaCompactoMemo?.records_historicos.presencias || [], color: 'text-amber-300' },
                      ] as const).map((blq) => (
                        <div key={blq.titulo} className="rounded-lg border border-white/10 bg-black/20 p-2.5 space-y-1">
                          <p className={`font-bold ${blq.color}`}>{blq.titulo}</p>
                          {blq.items.length === 0 ? (
                            <p className="text-slate-400">Sin registros aún.</p>
                          ) : (
                            blq.items.map(([nom, val], idx) => (
                              <div key={`${blq.titulo}-${nom}-${idx}`} className="flex items-center justify-between gap-2 border-b border-white/5 py-1">
                                <span data-jugador-nombre={nom} className="text-white truncate cursor-pointer hover:text-emerald-300">
                                  {idx + 1}. {nom}
                                </span>
                                <span className={`font-mono font-bold ${blq.color}`}>{val}</span>
                              </div>
                            ))
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </ErrorBoundary>
      </main>
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0b111a]/95 border-t border-white/10 grid grid-cols-5 items-center">
        {([
          { id: 'plantilla', label: 'Plantel' },
          { id: 'mercado', label: 'Mercado' },
          { id: 'resumen', label: 'Partido' },
          { id: 'club', label: 'Club' },
          { id: 'competiciones', label: 'Torneos' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => startTransition(() => setTab(t.id))}
            className={`h-full flex items-center justify-center text-[11px] font-semibold transition-colors ${
              tab === t.id ? 'text-[var(--club-primario)] border-t-2 border-[var(--club-primario)]' : 'text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>
      <button type="button" onClick={() => setModo(modo === 'login' ? 'signup' : 'login')}>
        FutCel Auth
      </button>
      {fichaActiva ? (() => {
        const detCes = obtenerDetalleCabeceraCesion(fichaActiva);
        const insFicha = obtenerInsigniasCesionCoprop(fichaActiva);
        const infoContrato = obtenerInfoVencimientoContrato(fichaActiva, calFechaIsoKey || '2026-04-15');
        const dorsalFicha = fichaActiva.dorsal && fichaActiva.dorsal >= 1 && fichaActiva.dorsal <= 99 ? `#${fichaActiva.dorsal}` : '—';
        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={() => setFichaActiva(null)}>
            <div className="w-full max-w-md rounded-2xl border border-white/15 bg-[#141d2b] p-4 space-y-2.5 text-xs text-slate-200" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] text-emerald-300 font-semibold">
                    {dorsalFicha} · {fichaActiva.posicion} · {fichaActiva.edad} años · MED {fichaActiva.media}
                    {detCes.enPrestamo && detCes.lineaClubs ? ` · ${detCes.lineaClubs}` : fichaActiva.club_nombre ? ` · ${fichaActiva.club_nombre}` : ''}
                  </p>
                  <h4 className="text-lg font-bold text-white truncate">{fichaActiva.nombre}</h4>
                </div>
                <button type="button" onClick={() => setFichaActiva(null)} className="rounded-lg bg-white/10 px-2.5 py-1 text-slate-200">✕</button>
              </div>
              <div className="grid grid-cols-4 gap-1 rounded-xl border border-white/10 bg-black/25 p-1" role="tablist">
                {([
                  { k: 'perfil', l: 'Perfil' },
                  { k: 'juego', l: 'Juego' },
                  { k: 'estado', l: 'Estado' },
                  { k: 'contrato', l: 'Contrato' },
                ] as const).map((st) => (
                  <button
                    key={st.k}
                    type="button"
                    role="tab"
                    aria-selected={fichaSubtab === st.k}
                    onClick={() => setFichaSubtab(st.k)}
                    className={`min-h-[34px] rounded-lg text-[11px] font-semibold transition-colors ${
                      fichaSubtab === st.k ? 'bg-[var(--club-primario)] text-white' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {st.l}
                  </button>
                ))}
              </div>
              <div className={`space-y-2 ${fichaSubtab !== 'perfil' ? 'hidden' : ''}`}>
                <p className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-[11px] text-slate-300">
                  Dorsal: <strong className="font-mono text-white">{dorsalFicha}</strong> · Posición: <strong className="text-white">{fichaActiva.posicion}</strong> · Edad: <strong className="text-white">{fichaActiva.edad} años</strong>
                </p>
              </div>
              <div className={`space-y-2 ${fichaSubtab !== 'juego' ? 'hidden' : ''}`}>
                <p className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-[11px] text-slate-300">
                  Media general: <strong className="font-mono text-emerald-300">{fichaActiva.media}</strong>
                </p>
              </div>
              <div className={`space-y-2 ${fichaSubtab !== 'estado' ? 'hidden' : ''}`}>
                {carreraFichaMemo.filas.length > 0 ? (
                  <div className="rounded-xl border border-white/10 bg-black/25 p-3 space-y-1.5 tabular-nums">
                    <p className="text-[11px] font-bold text-emerald-300">Carrera</p>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] text-left">
                        <thead>
                          <tr className="border-b border-white/10 text-slate-400">
                            <th className="py-1 pr-2">Temp.</th>
                            <th className="py-1 pr-2">Club</th>
                            <th className="py-1 px-1.5 text-right">PJ</th>
                            <th className="py-1 px-1.5 text-right">G</th>
                            <th className="py-1 pl-1.5 text-right">Asist.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5 text-slate-200">
                          {carreraFichaMemo.filas.map(([t, clubNom, pj, g, a]) => (
                            <tr key={`${t}-${clubNom}`}>
                              <td className="py-1 pr-2 font-mono text-amber-300">T{t}</td>
                              <td className="py-1 pr-2 truncate max-w-[140px]">{clubNom}</td>
                              <td className="py-1 px-1.5 text-right font-mono">{pj}</td>
                              <td className="py-1 px-1.5 text-right font-mono text-emerald-300">{g}</td>
                              <td className="py-1 pl-1.5 text-right font-mono text-sky-300">{a}</td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot>
                          <tr className="border-t border-white/15 font-bold text-white">
                            <td className="pt-1.5 pr-2" colSpan={2}>Total carrera</td>
                            <td className="pt-1.5 px-1.5 text-right font-mono">{carreraFichaMemo.total.pj}</td>
                            <td className="pt-1.5 px-1.5 text-right font-mono text-emerald-400">{carreraFichaMemo.total.goles}</td>
                            <td className="pt-1.5 pl-1.5 text-right font-mono text-sky-300">{carreraFichaMemo.total.asistencias}</td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </div>
                ) : (
                  <p className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-[11px] text-slate-400">Sin historial registrado aún.</p>
                )}
              </div>
              <div className={`space-y-2 ${fichaSubtab !== 'contrato' ? 'hidden' : ''}`}>
                {detCes.enPrestamo && detCes.clausulaLinea ? (
                  <p className="inline-block rounded-lg border border-sky-400/40 bg-sky-950/60 px-2 py-1 text-[11px] font-semibold text-sky-100">{detCes.clausulaLinea}</p>
                ) : null}
                {insFicha.copropiedadTexto ? (
                  <p className="inline-block rounded-lg border border-amber-400/40 bg-amber-950/60 px-2 py-1 text-[11px] font-semibold text-amber-200">{insFicha.copropiedadTexto}</p>
                ) : null}
                <div className="rounded-xl border border-white/10 bg-black/25 px-3 py-2 text-[11px] space-y-0.5 tabular-nums">
                  <p className="font-semibold text-slate-200">
                    Contrato hasta: <span className="font-mono text-emerald-300">{infoContrato.fechaLabel}</span>
                  </p>
                  <p className={infoContrato.enUltimos6Meses ? 'font-semibold text-amber-300' : 'text-slate-400'}>
                    Faltan: {infoContrato.restanteTxt}
                    {infoContrato.enUltimos6Meses ? ' · Últimos 6 meses: habilitado para precontrato libre' : ''}
                  </p>
                </div>
                {fichaActiva.es_respaldo ? (
                  <p className="rounded-lg border border-emerald-500/35 bg-emerald-950/40 px-3 py-2 text-[11px] text-emerald-200">
                    Traspaso acordado · Llegada: {fichaActiva.fecha_llegada || 'Próxima ventana'} · {Number(fichaActiva.monto_acordado || 0) > 0 ? `$${Number(fichaActiva.monto_acordado || 0).toLocaleString('es-AR')}` : 'Libre ($0)'} ({fichaActiva.porcentaje_adquirido || 100}% pase)
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        );
      })() : null}
      {ofertaEmergente && !(vivoEnPantallaRef.current && !vivoEnPantallaRef.current.cerradoPorUsuario) ? (
        <ModalOfertaEmergente
          oferta={ofertaEmergente}
          vivoActivo={Boolean(vivoEnPantallaRef.current && !vivoEnPantallaRef.current.cerradoPorUsuario)}
          onAceptar={() => {
            marcarOfertaVistaStorage(ofertaEmergente);
            setOfertaEmergente(null);
          }}
          onRechazar={() => {
            marcarOfertaVistaStorage(ofertaEmergente);
            setOfertaEmergente(null);
          }}
          onIrANegociar={() => {
            marcarOfertaVistaStorage(ofertaEmergente);
            setOfertaEmergente(null);
            startTransition(() => {
              setTab('mercado');
              setMercadoSubtab('pujas');
            });
          }}
          onVerDespues={() => {
            marcarOfertaVistaStorage(ofertaEmergente);
            setOfertaEmergente(null);
          }}
        />
      ) : null}
      {toastPresencia ? (
        <div
          role="status"
          onClick={() => setToastPresencia(null)}
          className="fixed bottom-20 right-4 z-50 max-w-xs cursor-pointer rounded-xl border border-emerald-500/45 bg-[#141d2b]/95 px-3.5 py-2.5 text-xs font-medium text-slate-100 shadow-xl backdrop-blur-md"
        >
          {toastPresencia}
        </div>
      ) : null}
    </div>
  );
}

export interface ContextoVencimientoFichaje {
  temporadaActual: number;
  jornadaActual: number;
  fechaActualIso?: string | null;
  mitadTemporadaSuperada?: boolean;
  esRecesoOMini?: boolean;
  forzarTodosVentana?: boolean;
  soloVencidos?: boolean;
}

export interface ResultadoPlanFichajesFuturos<T extends TraspasoPendienteResumen = TraspasoPendienteResumen> {
  ejecutar: T[];
  pendientesRestantes: T[];
  precontratosRestantes: T[];
  ejecutadosIds: string[];
}

export function construirClaveIdempotenciaFichaje(tr: TraspasoPendienteResumen): string {
  if (tr.id) return `ID:${String(tr.id)}`;
  const tipo = String(tr.tipo || (tr.cat_jugador ? 'CATALOGO' : 'JUGADOR'));
  const jugKey = String(tr.jugador_id || tr.cat_jugador?.id || tr.nombre_deseado || tr.jugador_nombre || tr.nombre || '');
  const buyerKey = String(tr.club_destino_id || tr.club_comprador_id || '');
  const tempKey = String(tr.temporada_llegada || '');
  const jorKey = String(tr.jornada_llegada || '');
  const fechaKey = tr.fecha_llegada ? String(tr.fecha_llegada).slice(0, 10) : '';
  return `${tipo}:${jugKey}:${buyerKey}:${tempKey}:${jorKey}:${fechaKey}`;
}

function esFichajeMitadTemporadaTs(tr: TraspasoPendienteResumen): boolean {
  if (tr.es_mitad_temporada === true) return true;
  const vent = String(tr.ventana_llegada || tr.momento_llegada || '').toUpperCase();
  if (vent === 'MITAD_TEMPORADA' || vent === 'MINI_PRETEMPORADA' || vent === 'RECESO_APERTURA') return true;
  return /mitad|apertura|mini\s*pretemporada/i.test(String(tr.etiqueta_ventana || ''));
}

export function evaluarVencimientoFichajeFuturo(
  tr: TraspasoPendienteResumen,
  ctx: ContextoVencimientoFichaje
): boolean {
  const temporadaActual = Math.max(1, Number(ctx.temporadaActual || 1));
  const jornadaActual = Math.max(1, Number(ctx.jornadaActual || 1));
  const fechaActualIso = ctx.fechaActualIso ? String(ctx.fechaActualIso).slice(0, 10) : '';
  const mitadSuperada = Boolean(ctx.mitadTemporadaSuperada);
  const esRecesoOMini = Boolean(ctx.esRecesoOMini);
  const forzarTodosVentana = Boolean(ctx.forzarTodosVentana);

  const tempLleg = Number(tr.temporada_llegada || 0);
  const jorLleg = Number(tr.jornada_llegada || 0);
  const fechaLleg = tr.fecha_llegada ? String(tr.fecha_llegada).slice(0, 10) : '';
  const marcadoMitad = esFichajeMitadTemporadaTs(tr);

  if (
    fechaLleg &&
    /^\d{4}-\d{2}-\d{2}$/.test(fechaLleg) &&
    fechaActualIso &&
    /^\d{4}-\d{2}-\d{2}$/.test(fechaActualIso) &&
    fechaActualIso >= fechaLleg
  ) {
    return true;
  }
  if (tempLleg > 0 && temporadaActual > tempLleg) return true;
  if (jorLleg > 0 && (tempLleg === 0 || temporadaActual >= tempLleg) && jornadaActual >= jorLleg) {
    return true;
  }
  if (marcadoMitad && (tempLleg === 0 || temporadaActual >= tempLleg) && (esRecesoOMini || mitadSuperada)) {
    return true;
  }
  if (tempLleg > 0 && temporadaActual === tempLleg && !marcadoMitad && jorLleg === 0) {
    if (!fechaLleg || forzarTodosVentana || (fechaActualIso && fechaActualIso >= fechaLleg)) {
      return true;
    }
    return false;
  }
  if (tempLleg > temporadaActual) return false;
  if (!fechaLleg && jorLleg === 0 && tempLleg === 0 && !marcadoMitad) {
    return Boolean(esRecesoOMini || forzarTodosVentana || ctx.soloVencidos === false);
  }
  return Boolean(forzarTodosVentana && !marcadoMitad && (!fechaLleg || (fechaActualIso && fechaActualIso >= fechaLleg)));
}

export function planificarEjecucionFichajesFuturosIdempotente<
  T extends TraspasoPendienteResumen = TraspasoPendienteResumen,
>(
  pendientesRaw: T[],
  precontratosRaw: T[],
  ejecutadosPrevios: string[],
  ctx: ContextoVencimientoFichaje,
  opciones: {
    clubActualPorJugador?: Map<string, string | null>;
    fichadosCatalogoIds?: Set<string>;
  } = {}
): ResultadoPlanFichajesFuturos<T> {
  const ejecutadosSet = new Set(ejecutadosPrevios || []);
  const clavesCola = new Set<string>();
  for (const t of pendientesRaw || []) {
    const buyer = t.club_destino_id || t.club_comprador_id;
    if (t.jugador_id && buyer) clavesCola.add(`${String(t.jugador_id)}::${String(buyer)}`);
  }
  const candidatos: T[] = [...(pendientesRaw || [])];
  for (const pc of precontratosRaw || []) {
    const buyer = pc.club_destino_id || pc.club_comprador_id;
    if (!pc.jugador_id || !buyer) continue;
    const par = `${String(pc.jugador_id)}::${String(buyer)}`;
    if (!clavesCola.has(par)) {
      clavesCola.add(par);
      candidatos.push({ ...pc, es_precontrato: true } as T);
    }
  }

  const ejecutar: T[] = [];
  const pendientesRestantes: T[] = [];
  const paresConsumidos = new Set<string>();
  const clubPorJug = opciones.clubActualPorJugador;
  const fichadosCat = opciones.fichadosCatalogoIds;

  for (const tr of candidatos) {
    const buyer = tr.club_destino_id || tr.club_comprador_id || '';
    const clave = construirClaveIdempotenciaFichaje(tr);
    if (clave && ejecutadosSet.has(clave)) {
      if (tr.jugador_id && buyer) paresConsumidos.add(`${String(tr.jugador_id)}::${String(buyer)}`);
      continue;
    }
    if (!evaluarVencimientoFichajeFuturo(tr, ctx)) {
      if (pendientesRaw.includes(tr)) pendientesRestantes.push(tr);
      continue;
    }
    if (tr.tipo === 'CATALOGO' && tr.cat_jugador?.id && fichadosCat?.has(tr.cat_jugador.id)) {
      if (clave) ejecutadosSet.add(clave);
      continue;
    }
    if (tr.jugador_id && buyer && clubPorJug && String(clubPorJug.get(tr.jugador_id) || '') === String(buyer)) {
      if (clave) ejecutadosSet.add(clave);
      paresConsumidos.add(`${String(tr.jugador_id)}::${String(buyer)}`);
      continue;
    }
    ejecutar.push(tr);
    if (clave) ejecutadosSet.add(clave);
    if (tr.jugador_id && buyer) paresConsumidos.add(`${String(tr.jugador_id)}::${String(buyer)}`);
  }

  const precontratosRestantes = (precontratosRaw || []).filter((pc) => {
    const buyer = pc.club_destino_id || pc.club_comprador_id;
    if (!pc.jugador_id || !buyer) return false;
    return !paresConsumidos.has(`${String(pc.jugador_id)}::${String(buyer)}`);
  });

  return {
    ejecutar,
    pendientesRestantes,
    precontratosRestantes,
    ejecutadosIds: Array.from(ejecutadosSet).slice(-500),
  };
}

export interface ResultadoChequeoMiniPretemporada {
  abrir: boolean;
  marcarHechaSinAbrir: boolean;
  motivo:
    | 'YA_REALIZADA_ESTA_TEMP'
    | 'TEMPORADA_EN_CURSO_POST_MITAD'
    | 'FINAL_APERTURA_RECIEN_CERRADA'
    | 'APERTURA_CERRADO_Y_PN_J17_COMPLETADO'
    | 'PENDIENTE';
}

export function evaluarAperturaMiniPretemporada(params: {
  temporadaActual: number;
  jornadaActual: number;
  miniPretemporadaHechaTemporada?: number | null;
  recesoAperturaTempSellado?: number | null;
  miniPretemporadaActivaOCompletadaTemp?: number | null;
  aperturaRecienTermino?: boolean;
  aperturaFinalizada?: boolean;
  pnJ17Completado?: boolean;
  clausuraYaEmpezo?: boolean;
  pnJ18YaEmpezo?: boolean;
}): ResultadoChequeoMiniPretemporada {
  const tempInt = Math.max(1, Number(params.temporadaActual || 1));
  const jornadaInt = Math.max(1, Number(params.jornadaActual || 1));

  if (
    Number(params.miniPretemporadaHechaTemporada || 0) >= tempInt ||
    Number(params.recesoAperturaTempSellado || 0) === tempInt ||
    Number(params.miniPretemporadaActivaOCompletadaTemp || 0) === tempInt
  ) {
    return { abrir: false, marcarHechaSinAbrir: false, motivo: 'YA_REALIZADA_ESTA_TEMP' };
  }

  if (
    !params.aperturaRecienTermino &&
    (params.clausuraYaEmpezo || params.pnJ18YaEmpezo || jornadaInt >= 19)
  ) {
    return { abrir: false, marcarHechaSinAbrir: true, motivo: 'TEMPORADA_EN_CURSO_POST_MITAD' };
  }

  if (params.aperturaRecienTermino) {
    return { abrir: true, marcarHechaSinAbrir: false, motivo: 'FINAL_APERTURA_RECIEN_CERRADA' };
  }

  if (params.aperturaFinalizada && params.pnJ17Completado !== false) {
    return { abrir: true, marcarHechaSinAbrir: false, motivo: 'APERTURA_CERRADO_Y_PN_J17_COMPLETADO' };
  }

  return { abrir: false, marcarHechaSinAbrir: false, motivo: 'PENDIENTE' };
}

export function fusionarJsonObjetoSeguro<T extends Record<string, unknown>>(
  base?: T | null,
  patch?: Partial<T> | Record<string, unknown> | null
): Record<string, unknown> {
  const b = base && typeof base === 'object' && !Array.isArray(base) ? base : {};
  const p = patch && typeof patch === 'object' && !Array.isArray(patch) ? patch : {};
  return { ...b, ...p };
}

export interface ResultadoAplicacionFichajeFuturo {
  clubIdDestino: string;
  clubVendedorId: string | null;
  debeDebitarComprador: boolean;
  montoDebito: number;
  porcentajeAdquirido: number;
  atributosActualizados: Record<string, unknown>;
}

export function prepararAplicacionFichajeFuturo(
  tr: TraspasoPendienteResumen,
  jugadorActual: {
    club_id?: string | null;
    atributos?: Record<string, unknown> | null;
    condiciones_publicacion?: Record<string, unknown> | null;
    afecto_clubes?: Record<string, number> | null;
  }
): ResultadoAplicacionFichajeFuturo | null {
  const clubIdDestino = String(tr.club_destino_id || tr.club_comprador_id || '').trim();
  if (!clubIdDestino) return null;
  const clubVendedorId = (tr.club_vendedor_id ?? tr.club_origen_id ?? jugadorActual.club_id ?? null) || null;
  const montoRaw = tr.monto_total ?? tr.monto ?? 0;
  const montoDebito = Math.max(0, Math.round(Number(montoRaw || 0)));
  const debeDebitarComprador = tr.pago_procesado !== true && montoDebito > 0;
  const porcentajeAdquirido = Math.max(
    1,
    Math.min(100, Math.round(Number(tr.porcentaje_adquirido ?? tr.pct_pase ?? tr.porcentaje ?? 100)))
  );

  const atrBase =
    jugadorActual.atributos && typeof jugadorActual.atributos === 'object'
      ? { ...jugadorActual.atributos }
      : {};
  const condFusionada = fusionarJsonObjetoSeguro(
    (jugadorActual.condiciones_publicacion ?? atrBase.condiciones_publicacion) as Record<string, unknown> | null,
    tr.condiciones_publicacion ?? null
  );
  const afectoFusionado = fusionarJsonObjetoSeguro(
    (jugadorActual.afecto_clubes ?? atrBase.afecto_clubes) as Record<string, unknown> | null,
    tr.afecto_clubes ?? null
  );

  const atributosActualizados: Record<string, unknown> = {
    ...atrBase,
    ...(Object.keys(condFusionada).length > 0 ? { condiciones_publicacion: condFusionada } : {}),
    ...(Object.keys(afectoFusionado).length > 0 ? { afecto_clubes: afectoFusionado } : {}),
    porcentaje_pase: porcentajeAdquirido,
    ...(porcentajeAdquirido < 100 && clubVendedorId && clubVendedorId !== clubIdDestino
      ? {
          copropiedad: {
            club_federativo_id: clubIdDestino,
            socio_id: clubVendedorId,
            pct_federativo: porcentajeAdquirido,
            pct_socio: 100 - porcentajeAdquirido,
          },
        }
      : {}),
  };

  return {
    clubIdDestino,
    clubVendedorId,
    debeDebitarComprador,
    montoDebito,
    porcentajeAdquirido,
    atributosActualizados,
  };
}

// ============================================================================
// SEPARACIÓN PRETEMPORADA / LIGA, INSCRIPCIÓN DE PRETEMPORADA Y MODAL OFERTAS
// ============================================================================

export function hayPretemporadaOMiniPendiente(params: {
  faseEstado?: string;
  pretemporadaActiva?: boolean;
  pretemporadaCompletada?: boolean;
  pretemporadaFase?: string;
  pretemporadaPartidos?: Array<{ jugado?: boolean } | null>;
  miniPretemporadaActiva?: boolean;
  miniPretemporadaCompletada?: boolean;
  miniPretemporadaFase?: string;
  miniPretemporadaPartidos?: Array<{ jugado?: boolean } | null>;
}): boolean {
  if (params.faseEstado && params.faseEstado !== 'EN_CURSO') return false;
  if (
    params.pretemporadaActiva &&
    !params.pretemporadaCompletada &&
    params.pretemporadaFase !== 'FINALIZADA'
  ) {
    return true;
  }
  if (
    params.miniPretemporadaActiva &&
    !params.miniPretemporadaCompletada &&
    params.miniPretemporadaFase !== 'FINALIZADA'
  ) {
    return true;
  }
  if (
    Array.isArray(params.pretemporadaPartidos) &&
    params.pretemporadaPartidos.some((p) => p && !p.jugado)
  ) {
    return true;
  }
  if (
    Array.isArray(params.miniPretemporadaPartidos) &&
    params.miniPretemporadaPartidos.some((p) => p && !p.jugado)
  ) {
    return true;
  }
  return false;
}

export interface OpcionInscripcionPretemporada {
  key: string;
  nombre: string;
  tipo: 'COPA' | 'AMISTOSOS';
}

export const OPCIONES_INSCRIPCION_PRETEMPORADA: OpcionInscripcionPretemporada[] = [
  { key: 'COPA_INKORPO', nombre: 'Copa Inkorpo Servicios', tipo: 'COPA' },
  { key: 'COPA_REPAIRALOT', nombre: 'Copa Repairalot', tipo: 'COPA' },
  { key: 'COPA_LURATI', nombre: 'Copa Lurati Consultora', tipo: 'COPA' },
  { key: 'COPA_CERCOS', nombre: 'Copa Cercos Banroso', tipo: 'COPA' },
  { key: 'COPA_LIGA_REYES', nombre: 'Copa Liga de Reyes', tipo: 'COPA' },
  { key: 'SOLO_AMISTOSOS', nombre: 'Solo amistosos de ajuste', tipo: 'AMISTOSOS' },
];

export type FasePostemporada = 'PLAYOFF' | 'REDUCIDO' | 'ASCENSO' | 'FINAL';

const FASES_POSTEMPORADA_TS = new Set<string>([
  'PLAYOFF',
  'REDUCIDO',
  'ASCENSO',
  'PROMOCION',
  'FINAL',
  'FINAL_PRIMER_ASCENSO',
  'REPECHAJE',
  'DIECISEISAVOS',
  'OCTAVOS',
  'CUARTOS',
  'SEMIFINAL',
]);

export function esFasePostemporadaTs(fase: unknown): boolean {
  const f = String(fase || '').trim().toUpperCase();
  if (!f || f === 'LIGA' || f === 'REGULAR' || f.startsWith('GRUPO_')) return false;
  return true;
}

export function esEmpateSinPenalesTs(p: Record<string, unknown> | null | undefined): boolean {
  if (!p || !p.jugado) return false;
  if (!esFasePostemporadaTs(p.fase)) return false;
  const gl = Number(p.goles_local);
  const gv = Number(p.goles_visitante);
  if (!Number.isFinite(gl) || !Number.isFinite(gv) || gl !== gv) return false;
  const pl = p.penales_local;
  const pv = p.penales_visitante;
  if (pl == null || pv == null) return true;
  if (!Number.isFinite(Number(pl)) || !Number.isFinite(Number(pv))) return true;
  return Number(pl) === Number(pv);
}

export function esPartidoEstadioNeutralTs(
  partido: Record<string, unknown> | null | undefined,
  compCodigoONombre?: string | null
): boolean {
  if (!partido && !compCodigoONombre) return false;
  if (partido && partido.neutral === true) return true;
  const compNorm = String(compCodigoONombre || partido?.comp_nombre || '').toUpperCase();
  if (
    compNorm.includes('COPA_ARGENTINA') ||
    compNorm.includes('COPA ARGENTINA') ||
    compNorm.includes('SUPERCOPA') ||
    compNorm.includes('TROFEO') ||
    compNorm.includes('RECOPA')
  ) {
    return true;
  }
  const faseUp = String(partido?.fase || '').trim().toUpperCase();
  if (!faseUp || faseUp === 'SEMIFINAL' || faseUp === 'SEMIFINALES') return false;
  return faseUp === 'FINAL' || faseUp === 'FINAL_PRIMER_ASCENSO' || faseUp === 'PRE_FINAL' || faseUp.startsWith('FINAL_');
}

export function calcularRepartoPublicoNeutralTs(
  clubA: { reputacion?: number; estadio_config?: { socios?: number } | null; moral_hinchada?: number; acompanamiento?: number; moral?: number } | null | undefined,
  clubB: { reputacion?: number; estadio_config?: { socios?: number } | null; moral_hinchada?: number; acompanamiento?: number; moral?: number } | null | undefined,
  totalPublico: number
): [number, number, number, number] {
  const tot = Math.max(0, Math.round(Number(totalPublico || 0)));
  const repA = Math.max(1, Number(clubA?.reputacion ?? 50));
  const repB = Math.max(1, Number(clubB?.reputacion ?? 50));
  const socA = Math.max(1, Number(clubA?.estadio_config?.socios ?? 5000));
  const socB = Math.max(1, Number(clubB?.estadio_config?.socios ?? 5000));
  const morA = Math.max(1, Number(clubA?.moral_hinchada ?? clubA?.acompanamiento ?? clubA?.moral ?? 55));
  const morB = Math.max(1, Number(clubB?.moral_hinchada ?? clubB?.acompanamiento ?? clubB?.moral ?? 55));
  const pesoA = (repA / (repA + repB)) * 0.45 + (socA / (socA + socB)) * 0.3 + (morA / (morA + morB)) * 0.25;
  const pctA = Math.max(25, Math.min(75, Math.round(pesoA * 100)));
  const pctB = 100 - pctA;
  const publicoA = Math.round((tot * pctA) / 100);
  const publicoB = Math.max(0, tot - publicoA);
  return [publicoA, publicoB, pctA, pctB];
}

export function ordenarCrucePorSemillaTs(
  seedMap: Map<string, { pos: number; pts: number; dg: number; gf?: number }>,
  idA: string,
  idB: string,
  fase?: string | null
): { local_id: string; visitante_id: string; neutral: boolean } {
  const faseUp = String(fase || '').trim().toUpperCase();
  if (faseUp === 'FINAL' || faseUp === 'FINAL_PRIMER_ASCENSO' || faseUp.startsWith('FINAL_')) {
    return { local_id: idA, visitante_id: idB, neutral: true };
  }
  const sA = seedMap.get(String(idA)) || { pos: 99, pts: -1, dg: -999, gf: -999 };
  const sB = seedMap.get(String(idB)) || { pos: 99, pts: -1, dg: -999, gf: -999 };
  const bMejor =
    sB.pos < sA.pos ||
    (sB.pos === sA.pos && sB.pts > sA.pts) ||
    (sB.pos === sA.pos && sB.pts === sA.pts && sB.dg > sA.dg) ||
    (sB.pos === sA.pos && sB.pts === sA.pts && sB.dg === sA.dg && (sB.gf ?? 0) > (sA.gf ?? 0));
  return bMejor
    ? { local_id: idB, visitante_id: idA, neutral: false }
    : { local_id: idA, visitante_id: idB, neutral: false };
}

export function construirCrucesPrimeraNacionalTs(
  tablaA: Array<{ club_id: string }>,
  tablaB: Array<{ club_id: string }>
): { finalPrimerAscenso: [string, string] | null; reducidoPrimeraRonda: Array<[string, string]> } {
  const finalPrimerAscenso: [string, string] | null =
    tablaA[0]?.club_id && tablaB[0]?.club_id ? [tablaA[0].club_id, tablaB[0].club_id] : null;
  const redA = tablaA.slice(1, 9).map((r) => r.club_id).filter(Boolean);
  const redB = tablaB.slice(1, 9).map((r) => r.club_id).filter(Boolean);
  const k = Math.min(redA.length, redB.length);
  const mitad = Math.ceil(k / 2);
  const reducidoPrimeraRonda: Array<[string, string]> = [];
  for (let i = 0; i < mitad; i++) {
    if (redA[i] && redB[k - 1 - i]) reducidoPrimeraRonda.push([redA[i], redB[k - 1 - i]]);
  }
  for (let i = 0; i < k - mitad; i++) {
    if (redB[i] && redA[k - 1 - i]) reducidoPrimeraRonda.push([redB[i], redA[k - 1 - i]]);
  }
  return { finalPrimerAscenso, reducidoPrimeraRonda };
}

export function construirCrucesPlayoffsPrimeraTs(
  tablaA: Array<{ club_id: string }>,
  tablaB: Array<{ club_id: string }>,
  clasificanPorGrupo: number = 8
): Array<[string, string]> {
  const gA = tablaA.slice(0, clasificanPorGrupo).map((r) => r.club_id).filter(Boolean);
  const gB = tablaB.slice(0, clasificanPorGrupo).map((r) => r.club_id).filter(Boolean);
  const k = Math.min(gA.length, gB.length);
  const mitad = Math.ceil(k / 2);
  const pares: Array<[string, string]> = [];
  for (let i = 0; i < mitad; i++) {
    if (gA[i] && gB[k - 1 - i]) pares.push([gA[i], gB[k - 1 - i]]);
  }
  for (let i = 0; i < k - mitad; i++) {
    if (gB[i] && gA[k - 1 - i]) pares.push([gB[i], gA[k - 1 - i]]);
  }
  return pares;
}

export function evaluarPostemporadaPendienteTs(params: {
  temporadaActual: number;
  competiciones: Array<{ id: string; nombre?: string; tipo?: string; requiere_postemporada?: boolean; postemporada_generada?: boolean }>;
  partidos: Array<{
    competicion_id?: string;
    temporada?: number;
    fase?: string;
    jugado?: boolean;
    goles_local?: number | null;
    goles_visitante?: number | null;
    penales_local?: number | null;
    penales_visitante?: number | null;
  }>;
}): { listoParaCerrar: boolean; motivoBloqueo: string; fasesPendientes: string[] } {
  const tempStr = String(params.temporadaActual ?? 1);
  const fasesPendientes: string[] = [];
  for (const comp of params.competiciones || []) {
    const compIdStr = String(comp.id ?? '');
    const delTorneo = (params.partidos || []).filter(
      (p) => String(p.competicion_id ?? '') === compIdStr && String(p.temporada ?? 1) === tempStr
    );
    const regulares = delTorneo.filter((p) => !esFasePostemporadaTs(p.fase));
    const post = delTorneo.filter((p) => esFasePostemporadaTs(p.fase));
    if (regulares.some((p) => !p.jugado)) {
      fasesPendientes.push(`${comp.nombre || comp.id} (fase regular)`);
      continue;
    }
    const empatesSinPen = post.filter((p) => esEmpateSinPenalesTs(p as unknown as Record<string, unknown>));
    if (empatesSinPen.length > 0) {
      fasesPendientes.push(`${comp.nombre || comp.id} (desempate por penales pendiente)`);
      continue;
    }
    const pendientesPost = post.filter((p) => !p.jugado);
    if (pendientesPost.length > 0) {
      fasesPendientes.push(`${comp.nombre || comp.id} (${String(pendientesPost[0].fase || 'PLAYOFF')})`);
      continue;
    }
    if (comp.requiere_postemporada && !comp.postemporada_generada && post.length === 0) {
      fasesPendientes.push(`${comp.nombre || comp.id} (postemporada sin generar)`);
    }
  }
  const listoParaCerrar = fasesPendientes.length === 0;
  return {
    listoParaCerrar,
    motivoBloqueo: listoParaCerrar
      ? ''
      : `Pendiente definir: ${fasesPendientes.join(', ')}.`,
    fasesPendientes,
  };
}

export interface CuadroPremiosPretemporada {
  campeon: number;
  subcampeon: number;
  semifinalista: number;
  por_partido: number;
  cachet_base: number;
  victoria_bonus: number;
}

export function calcularCuadroPremiosPretemporadaTs(
  opcion?: Partial<OpcionInscripcionPretemporada> & {
    cachet_base?: number;
    premio_base?: number;
    bono_campeon?: number;
    victoria_bonus?: number;
  }
): CuadroPremiosPretemporada {
  if (opcion?.tipo === 'AMISTOSOS') {
    const porPartido = Math.max(0, Math.round(Number(opcion.cachet_base ?? 40000)));
    return {
      campeon: 0,
      subcampeon: 0,
      semifinalista: 0,
      por_partido: porPartido,
      cachet_base: 0,
      victoria_bonus: Math.max(0, Math.round(Number(opcion.victoria_bonus ?? 15000))),
    };
  }
  const cachet = Math.max(0, Math.round(Number(opcion?.cachet_base ?? opcion?.premio_base ?? 120000)));
  const campeon = Math.max(0, Math.round(Number(opcion?.bono_campeon ?? 350000)));
  return {
    campeon,
    subcampeon: Math.round(campeon * 0.5),
    semifinalista: Math.round(campeon * 0.25),
    por_partido: Math.round(cachet * 0.2),
    cachet_base: cachet,
    victoria_bonus: Math.max(0, Math.round(Number(opcion?.victoria_bonus ?? 35000))),
  };
}

export interface EstadioAsistenciaConfig {
  temporada_asistencia?: number;
  asistencia_temporada?: number;
  partidos_local_temporada?: number;
  ultimo_partido_asistencia_id?: string | null;
  capacidad?: number;
  ultima_conexion_utc?: string | null;
}

export function actualizarAsistenciaLocalClubTs(params: {
  estadioConfig?: EstadioAsistenciaConfig | null;
  temporadaActual: number;
  partidoId: string;
  capacidadReal: number;
  ocupacionEstimada: number;
}): EstadioAsistenciaConfig {
  const temp = Math.max(1, Math.round(Number(params.temporadaActual || 1)));
  const cap = Math.max(100, Math.round(Number(params.capacidadReal || params.estadioConfig?.capacidad || 10000)));
  const prev = params.estadioConfig || {};
  const mismaTemp = Number(prev.temporada_asistencia || 0) === temp;
  const baseAsist = mismaTemp ? Math.max(0, Math.round(Number(prev.asistencia_temporada || 0))) : 0;
  const basePj = mismaTemp ? Math.max(0, Math.round(Number(prev.partidos_local_temporada || 0))) : 0;
  const ultimoId = mismaTemp ? prev.ultimo_partido_asistencia_id || null : null;

  if (params.partidoId && ultimoId === params.partidoId) {
    return {
      ...prev,
      temporada_asistencia: temp,
      asistencia_temporada: baseAsist,
      partidos_local_temporada: basePj,
      ultimo_partido_asistencia_id: ultimoId,
    };
  }
  const asistenciaPartido = Math.max(
    Math.round(cap * 0.15),
    Math.min(cap, Math.round(Number(params.ocupacionEstimada || cap * 0.5)))
  );
  return {
    ...prev,
    temporada_asistencia: temp,
    asistencia_temporada: baseAsist + asistenciaPartido,
    partidos_local_temporada: basePj + 1,
    ultimo_partido_asistencia_id: params.partidoId || ultimoId,
  };
}

export function calcularRankingAsistenciaTs(
  clubes: Array<{ id: string; nombre: string; estadio_config?: EstadioAsistenciaConfig | null }>,
  temporadaActual: number
): Array<{ id: string; nombre: string; promedio: number; partidosLocal: number; total: number }> {
  const temp = Math.max(1, Math.round(Number(temporadaActual || 1)));
  return (clubes || [])
    .map((c) => {
      const est = c.estadio_config || {};
      if (Number(est.temporada_asistencia || 0) !== temp) return null;
      const pjLoc = Math.round(Number(est.partidos_local_temporada || 0));
      if (pjLoc < 1) return null;
      const total = Math.max(0, Math.round(Number(est.asistencia_temporada || 0)));
      return {
        id: c.id,
        nombre: c.nombre,
        promedio: Math.round(total / pjLoc),
        partidosLocal: pjLoc,
        total,
      };
    })
    .filter((x): x is { id: string; nombre: string; promedio: number; partidosLocal: number; total: number } => Boolean(x))
    .sort((a, b) => b.promedio - a.promedio);
}

export function estaEnVentanaEleccionPretemporada(params: {
  fasePretemporada?: string;
  jornadasRestantesLiga?: number;
  jornadasRestantesApertura?: number;
  miniPretemporadaHecha?: boolean;
  ligaOficialIniciada?: boolean;
  postemporadaPendiente?: boolean;
  quedanCuposPorElegir?: boolean;
  pretemporadaCompletada?: boolean;
}): { activa: boolean; tipo: 'INICIAL' | 'MINI' | null; motivo: string } {
  if (
    params.fasePretemporada === 'ELECCION' &&
    !params.ligaOficialIniciada &&
    !params.pretemporadaCompletada
  ) {
    return {
      activa: true,
      tipo: 'INICIAL',
      motivo:
        params.quedanCuposPorElegir === false
          ? 'Pretemporada inicial'
          : 'Pretemporada inicial (abierta hasta el debut de liga)',
    };
  }
  const jAp = Number(params.jornadasRestantesApertura ?? 99);
  if (!params.miniPretemporadaHecha && jAp > 0 && jAp <= 2) {
    return { activa: true, tipo: 'MINI', motivo: 'Mini Pretemporada de mitad de temporada' };
  }
  const jLiga = Number(params.jornadasRestantesLiga ?? 99);
  if (jLiga === 0 && !params.postemporadaPendiente && !params.pretemporadaCompletada) {
    return { activa: true, tipo: 'INICIAL', motivo: 'Próxima Pretemporada' };
  }
  return { activa: false, tipo: null, motivo: '' };
}

export function agruparHumanosPorInscripcionPretemporada<
  T extends { id: string; es_humano?: boolean },
>(
  humanos: T[],
  inscripciones: Record<string, { opcion?: string; nombre_torneo?: string } | undefined>
): Array<{ key: string; nombre: string; tipo: 'COPA' | 'AMISTOSOS'; humanos: T[] }> {
  const porKey = new Map<string, T[]>();
  const sinEleccion: T[] = [];
  for (const h of humanos) {
    const ins = inscripciones[String(h.id)];
    const rawKey = String(ins?.opcion || ins?.nombre_torneo || '').trim().toLowerCase();
    const opt = OPCIONES_INSCRIPCION_PRETEMPORADA.find(
      (o) => o.key.toLowerCase() === rawKey || o.nombre.toLowerCase() === rawKey
    );
    if (opt) {
      if (!porKey.has(opt.key)) porKey.set(opt.key, []);
      porKey.get(opt.key)!.push(h);
    } else {
      sinEleccion.push(h);
    }
  }
  const grupos: Array<{ key: string; nombre: string; tipo: 'COPA' | 'AMISTOSOS'; humanos: T[] }> = [];
  for (const [key, clubs] of porKey.entries()) {
    const opt = OPCIONES_INSCRIPCION_PRETEMPORADA.find((o) => o.key === key)!;
    grupos.push({ key: opt.key, nombre: opt.nombre, tipo: opt.tipo, humanos: clubs.slice() });
  }
  if (grupos.length === 0) {
    const def = OPCIONES_INSCRIPCION_PRETEMPORADA[0];
    return [{ key: def.key, nombre: def.nombre, tipo: def.tipo, humanos: sinEleccion.slice() }];
  }
  for (const h of sinEleccion) {
    const target =
      grupos
        .filter((g) => g.tipo === 'COPA')
        .sort((a, b) => b.humanos.length - a.humanos.length)[0] || grupos[0];
    target.humanos.push(h);
  }
  return grupos;
}

export const OFERTAS_VISTAS_STORAGE_KEY = 'pcf2001_ofertas_vistas_v1';

export interface OfertaEmergenteCardData {
  id: string;
  estado: string;
  ultimo_emisor_club_id?: string | null;
  club_contraparte_nombre: string;
  club_contraparte_escudo_url?: string | null;
  jugador_id?: string | null;
  jugador_nombre: string;
  jugador_posicion: string;
  jugador_edad: number;
  jugador_media: number;
  tipo_operacion: 'Compra' | 'Copropiedad' | 'Préstamo' | 'Contraoferta';
  monto: number;
  porcentaje_pase: number;
  rol_prometido?: string;
  incentivos_texto?: string;
  mensaje?: string;
  es_venta: boolean;
}

export function construirClaveOfertaEmergente(
  oferta: Pick<OfertaEmergenteCardData, 'id' | 'estado' | 'ultimo_emisor_club_id' | 'monto'>
): string {
  return `${oferta.id}:${oferta.estado}:${oferta.ultimo_emisor_club_id || ''}:${Number(oferta.monto || 0)}`;
}

export function estaOfertaVistaStorage(
  oferta: Pick<OfertaEmergenteCardData, 'id' | 'estado' | 'ultimo_emisor_club_id' | 'monto'>
): boolean {
  const key = construirClaveOfertaEmergente(oferta);
  if (!key || typeof localStorage === 'undefined') return false;
  try {
    const raw = localStorage.getItem(OFERTAS_VISTAS_STORAGE_KEY);
    if (!raw) return false;
    const arr = JSON.parse(raw);
    return Array.isArray(arr) && arr.includes(key);
  } catch {
    return false;
  }
}

export function marcarOfertaVistaStorage(
  oferta: Pick<OfertaEmergenteCardData, 'id' | 'estado' | 'ultimo_emisor_club_id' | 'monto'>
): void {
  const key = construirClaveOfertaEmergente(oferta);
  if (!key || typeof localStorage === 'undefined') return;
  try {
    const raw = localStorage.getItem(OFERTAS_VISTAS_STORAGE_KEY);
    const prev = raw ? JSON.parse(raw) : [];
    const set = new Set<string>(Array.isArray(prev) ? prev.map(String) : []);
    set.add(key);
    localStorage.setItem(OFERTAS_VISTAS_STORAGE_KEY, JSON.stringify(Array.from(set).slice(-300)));
  } catch {
    // ignore storage errors
  }
}

export function ModalOfertaEmergente({
  oferta,
  vivoActivo,
  onAceptar,
  onRechazar,
  onIrANegociar,
  onVerDespues,
}: {
  oferta: OfertaEmergenteCardData;
  vivoActivo?: boolean;
  onAceptar: () => void;
  onRechazar: () => void;
  onIrANegociar: () => void;
  onVerDespues: () => void;
}) {
  if (vivoActivo) return null;
  const badgeCls =
    oferta.tipo_operacion === 'Contraoferta'
      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
      : oferta.tipo_operacion === 'Préstamo'
      ? 'bg-sky-500/20 border-sky-400/50 text-sky-200'
      : oferta.tipo_operacion === 'Copropiedad'
      ? 'bg-violet-500/20 border-violet-400/50 text-violet-200'
      : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onVerDespues}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-white/15 bg-[#141d2b] p-4 space-y-4 text-xs text-slate-200 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-black/30 text-sm font-bold text-emerald-300 overflow-hidden">
              {oferta.club_contraparte_escudo_url ? (
                <img
                  src={oferta.club_contraparte_escudo_url}
                  alt={oferta.club_contraparte_nombre}
                  className="h-full w-full object-contain"
                />
              ) : (
                oferta.club_contraparte_nombre.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <span className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeCls}`}>
                {oferta.tipo_operacion}
              </span>
              <h3 className="mt-0.5 truncate text-lg font-bold text-white">
                {oferta.club_contraparte_nombre}
              </h3>
              <p className="text-[11px] text-slate-400">
                {oferta.es_venta ? 'Oferta recibida por tu futbolista' : 'Respuesta a tu negociación'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onVerDespues}
            className="rounded-lg bg-white/10 px-2.5 py-1 text-slate-200 hover:bg-white/20"
          >
            ✕
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-black/30 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p data-jugador-id={oferta.jugador_id || undefined} data-jugador-nombre={oferta.jugador_nombre} className="truncate text-lg font-bold text-white cursor-pointer hover:text-emerald-300 underline decoration-white/20 underline-offset-2">{oferta.jugador_nombre}</p>
              <p className="text-xs text-slate-300">
                {oferta.jugador_posicion} · {oferta.jugador_edad} años ·{' '}
                <strong className="text-emerald-300">MED {oferta.jugador_media}</strong>
              </p>
            </div>
            <div className="shrink-0 text-right">
              <p className="text-[10px] uppercase tracking-wider text-slate-400">Monto</p>
              <p className="font-mono text-lg font-bold text-emerald-300 tabular-nums">
                ${Number(oferta.monto || 0).toLocaleString('es-AR')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 border-t border-white/10 pt-2 text-[11px] text-slate-300">
            <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 font-semibold">
              {oferta.porcentaje_pase}% del pase
            </span>
            {oferta.rol_prometido ? (
              <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5">
                Rol: <strong className="text-white">{oferta.rol_prometido}</strong>
              </span>
            ) : null}
            {oferta.incentivos_texto ? (
              <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5">
                {oferta.incentivos_texto}
              </span>
            ) : null}
          </div>
          {oferta.mensaje ? (
            <p className="pt-1 text-xs italic text-slate-300">&ldquo;{oferta.mensaje}&rdquo;</p>
          ) : null}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onAceptar}
            className="min-h-[42px] rounded-xl bg-emerald-600 text-xs font-bold text-white hover:bg-emerald-500"
          >
            Aceptar
          </button>
          <button
            type="button"
            onClick={onRechazar}
            className="min-h-[42px] rounded-xl bg-rose-600/85 text-xs font-bold text-white hover:bg-rose-500"
          >
            Rechazar
          </button>
          <button
            type="button"
            onClick={onIrANegociar}
            className="min-h-[40px] rounded-xl bg-sky-600 text-xs font-semibold text-white hover:bg-sky-500"
          >
            Ir a negociar
          </button>
          <button
            type="button"
            onClick={onVerDespues}
            className="min-h-[40px] rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-slate-200 hover:bg-white/10"
          >
            Ver después
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// VIVO SOLO CON CLUBES HUMANOS & INCORPORACIÓN POR ID / NOMBRE NORMALIZADO
// ============================================================================

export function normalizarNombreJugadorClave(nombre?: string | null): string {
  return String(nombre || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

export interface PartidoHumanoCheck {
  local_id?: string | number | null;
  visitante_id?: string | number | null;
  local?: string | null;
  visitante?: string | null;
  local_nombre?: string | null;
  visitante_nombre?: string | null;
  local_es_humano?: boolean;
  visitante_es_humano?: boolean;
  es_humano_local?: boolean;
  es_humano_visitante?: boolean;
}

export function partidoInvolucraClubHumano(
  partido: PartidoHumanoCheck | null | undefined,
  ctx: {
    clubes?: Array<{ id?: string | null; nombre?: string | null; es_humano?: boolean }>;
    miClubId?: string | null;
    miClubNombre?: string | null;
  } = {}
): boolean {
  if (!partido) return false;
  if (
    partido.local_es_humano === true ||
    partido.visitante_es_humano === true ||
    partido.es_humano_local === true ||
    partido.es_humano_visitante === true
  ) {
    return true;
  }
  const idsHumanos = new Set<string>();
  const nombresHumanos = new Set<string>();
  if (ctx.miClubId) idsHumanos.add(String(ctx.miClubId));
  if (ctx.miClubNombre) nombresHumanos.add(normalizarNombreJugadorClave(ctx.miClubNombre));
  for (const c of ctx.clubes || []) {
    if (!c?.es_humano) continue;
    if (c.id) idsHumanos.add(String(c.id));
    if (c.nombre) nombresHumanos.add(normalizarNombreJugadorClave(c.nombre));
  }
  if (idsHumanos.size === 0 && nombresHumanos.size === 0) return false;
  if (
    idsHumanos.has(String(partido.local_id ?? '')) ||
    idsHumanos.has(String(partido.visitante_id ?? ''))
  ) {
    return true;
  }
  const locNorm = normalizarNombreJugadorClave(partido.local_nombre || partido.local);
  const visNorm = normalizarNombreJugadorClave(partido.visitante_nombre || partido.visitante);
  return Boolean((locNorm && nombresHumanos.has(locNorm)) || (visNorm && nombresHumanos.has(visNorm)));
}

export function filtrarPartidosConHumanosParaVivo<T extends PartidoHumanoCheck>(
  partidos: T[],
  ctx: Parameters<typeof partidoInvolucraClubHumano>[1] = {}
): T[] {
  if (!Array.isArray(partidos)) return [];
  return partidos.filter((p) => partidoInvolucraClubHumano(p, ctx));
}

export interface ResultadoIncorporacionFichaje {
  accion: 'OMITIR_YA_INCORPORADO' | 'ACTUALIZAR_EXISTENTE' | 'CREAR_DESDE_CATALOGO' | 'SIN_COINCIDENCIA';
  jugadorId?: string;
  clubDestinoId: string;
  debeDebitar: boolean;
  incorporado: boolean;
  atributosFusionados?: Record<string, unknown>;
}

export function resolverIncorporacionFichajeIdempotente(params: {
  tr: {
    jugador_id?: string | null;
    nombre_deseado?: string | null;
    jugador_nombre?: string | null;
    nombre?: string | null;
    club_destino_id?: string | null;
    club_comprador_id?: string | null;
    pago_procesado?: boolean;
    incorporado?: boolean;
    cat_jugador?: Record<string, unknown> | null;
    condiciones_publicacion?: Record<string, unknown> | null;
    afecto_clubes?: Record<string, unknown> | null;
  };
  jugadoresSala: Array<{
    id: string;
    nombre: string;
    club_id?: string | null;
    retirado?: boolean;
    atributos?: Record<string, unknown> | null;
  }>;
  catalogoJugadores?: Array<{
    id?: string | null;
    nombre: string;
    posicion?: string;
    edad?: number;
    media?: number;
  }>;
}): ResultadoIncorporacionFichaje {
  const { tr, jugadoresSala, catalogoJugadores = [] } = params;
  const buyerId = String(tr.club_destino_id || tr.club_comprador_id || '').trim();
  if (!buyerId || tr.incorporado === true) {
    return { accion: 'OMITIR_YA_INCORPORADO', clubDestinoId: buyerId, debeDebitar: false, incorporado: true };
  }
  const nomCand = String(
    tr.nombre_deseado ||
      tr.jugador_nombre ||
      tr.nombre ||
      (tr.cat_jugador?.nombre as string | undefined) ||
      ''
  ).trim();
  const normNom = normalizarNombreJugadorClave(nomCand);

  let existente = tr.jugador_id ? jugadoresSala.find((j) => j.id === tr.jugador_id && !j.retirado) : undefined;
  if (!existente && normNom) {
    existente = jugadoresSala.find(
      (j) => !j.retirado && normalizarNombreJugadorClave(j.nombre) === normNom
    );
  }
  if (existente) {
    if (String(existente.club_id || '') === buyerId) {
      return {
        accion: 'OMITIR_YA_INCORPORADO',
        jugadorId: existente.id,
        clubDestinoId: buyerId,
        debeDebitar: false,
        incorporado: true,
      };
    }
    const atrBase = existente.atributos && typeof existente.atributos === 'object' ? existente.atributos : {};
    return {
      accion: 'ACTUALIZAR_EXISTENTE',
      jugadorId: existente.id,
      clubDestinoId: buyerId,
      debeDebitar: tr.pago_procesado !== true,
      incorporado: true,
      atributosFusionados: {
        ...atrBase,
        ...(tr.condiciones_publicacion
          ? {
              condiciones_publicacion: fusionarJsonObjetoSeguro(
                atrBase.condiciones_publicacion as Record<string, unknown> | null,
                tr.condiciones_publicacion
              ),
            }
          : {}),
        ...(tr.afecto_clubes
          ? {
              afecto_clubes: fusionarJsonObjetoSeguro(
                atrBase.afecto_clubes as Record<string, unknown> | null,
                tr.afecto_clubes
              ),
            }
          : {}),
        incorporado: true,
      },
    };
  }

  const catMatch =
    (tr.cat_jugador && typeof tr.cat_jugador === 'object' ? tr.cat_jugador : null) ||
    catalogoJugadores.find(
      (c) =>
        (tr.jugador_id && c.id && String(c.id) === String(tr.jugador_id)) ||
        (normNom && normalizarNombreJugadorClave(c.nombre) === normNom)
    ) ||
    null;

  if (catMatch) {
    const nomCat = normalizarNombreJugadorClave((catMatch.nombre as string | undefined) || nomCand);
    const yaEnClub = jugadoresSala.some(
      (j) => !j.retirado && String(j.club_id || '') === buyerId && normalizarNombreJugadorClave(j.nombre) === nomCat
    );
    if (yaEnClub) {
      return {
        accion: 'OMITIR_YA_INCORPORADO',
        clubDestinoId: buyerId,
        debeDebitar: false,
        incorporado: true,
      };
    }
    return {
      accion: 'CREAR_DESDE_CATALOGO',
      clubDestinoId: buyerId,
      debeDebitar: tr.pago_procesado !== true,
      incorporado: true,
      atributosFusionados: {
        ...(tr.condiciones_publicacion ? { condiciones_publicacion: { ...tr.condiciones_publicacion } } : {}),
        ...(tr.afecto_clubes ? { afecto_clubes: { ...tr.afecto_clubes } } : {}),
        incorporado: true,
      },
    };
  }

  return { accion: 'SIN_COINCIDENCIA', clubDestinoId: buyerId, debeDebitar: false, incorporado: false };
}



