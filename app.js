'use strict';

/**
 * ============================================================================
 * PC FÚTBOL 2001 · MANAGER ASÍNCRONO (FÚTBOL ARGENTINO 2026)
 * ============================================================================
 * Flujo asíncrono:
 * 1. Los usuarios crean salas y fundan clubes nuevos estándar ($7.5M, Estadio Nv. 1, 18 jugadores).
 * 2. Al iniciar la liga, se identifican los N peor rankeados de Primera Nacional
 *    y se reemplazan por los N clubes humanos creados en la sala.
 * 3. Pantalla dedicada de Táctica y Formaciones (4-4-2, 4-3-3, 3-5-2, 5-3-2, 4-2-3-1),
 *    asignación de titulares/suplentes y estilo de juego con impacto real en partidos.
 */
const SUPABASE_URL = 'https://baveakdlsrzcthskymfv.supabase.co/rest/v1/';
const SUPABASE_ANON_KEY = 'sb_publishable_CXu_7E4W5hDfqiMtD9bhEA_UocWQ8Yw';

const USAR_SUPABASE =
  SUPABASE_URL !== 'TU_SUPABASE_URL' &&
  SUPABASE_ANON_KEY !== 'TU_SUPABASE_ANON_KEY' &&
  typeof window.supabase !== 'undefined';

const sbClient = USAR_SUPABASE
  ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

const PRESUPUESTO_INICIAL_HUMANO = 7500000;
const ESTADIO_NIVEL_INICIAL = 1;

const ESTADIO_AREAS = {
  tribunas: {
    nombre: 'Tribunas y Capacidad',
    descripcion: 'Amplía el aforo para recaudar más en cada partido de local.',
    niveles: [
      { nivel: 1, etiqueta: '8.000 esp.', capacidad: 8000, costo: 0, fechas: 0 },
      { nivel: 2, etiqueta: '14.000 esp.', capacidad: 14000, costo: 950000, fechas: 2 },
      { nivel: 3, etiqueta: '22.000 esp.', capacidad: 22000, costo: 1850000, fechas: 3 },
      { nivel: 4, etiqueta: '32.000 esp.', capacidad: 32000, costo: 3200000, fechas: 4 },
      { nivel: 5, etiqueta: '45.000 esp.', capacidad: 45000, costo: 5000000, fechas: 5 },
    ],
  },
  cesped: {
    nombre: 'Césped y Drenaje',
    descripcion: 'Mejora el juego local en cancha y atrae mayor asistencia.',
    niveles: [
      { nivel: 1, etiqueta: 'Natural estándar', bonusLocal: 0.35, costo: 0, fechas: 0 },
      { nivel: 2, etiqueta: 'Drenaje pluvial', bonusLocal: 0.7, costo: 450000, fechas: 2 },
      { nivel: 3, etiqueta: 'Híbrido profesional', bonusLocal: 1.05, costo: 950000, fechas: 3 },
      { nivel: 4, etiqueta: 'Híbrido FIFA Pro', bonusLocal: 1.4, costo: 1750000, fechas: 3 },
      { nivel: 5, etiqueta: 'Calefaccionado Elite', bonusLocal: 1.8, costo: 2800000, fechas: 4 },
    ],
  },
  comercio: {
    nombre: 'Estacionamiento y Tiendas',
    descripcion: 'Genera ingresos comerciales extra cada partido jugado en casa.',
    niveles: [
      { nivel: 1, etiqueta: 'Kioscos básicos', ingresoLocal: 45000, costo: 0, fechas: 0 },
      { nivel: 2, etiqueta: 'Estacionamiento Sur', ingresoLocal: 95000, costo: 550000, fechas: 2 },
      { nivel: 3, etiqueta: 'Patio Gastronómico', ingresoLocal: 155000, costo: 1150000, fechas: 3 },
      { nivel: 4, etiqueta: 'Tienda Oficial y VIP', ingresoLocal: 230000, costo: 2100000, fechas: 4 },
      { nivel: 5, etiqueta: 'Complejo Comercial Total', ingresoLocal: 320000, costo: 3400000, fechas: 5 },
    ],
  },
};

const SPONSORS_CATALOGO = [
  { nombre: 'Banco Austral', rubro: 'Banca Nacional' },
  { nombre: 'Aerolíneas del Sur', rubro: 'Transporte' },
  { nombre: 'Cerveza Pampeana', rubro: 'Bebidas' },
  { nombre: 'Energía Federal', rubro: 'Energía' },
  { nombre: 'TechPampa', rubro: 'Tecnología' },
  { nombre: 'Seguros Río de la Plata', rubro: 'Aseguradora' },
  { nombre: 'Motor Patagónico', rubro: 'Automotriz' },
  { nombre: 'Red Cordobesa', rubro: 'Telecomunicaciones' },
];

const PREMIOS_COPA_CONFIG = {
  COPA_ARGENTINA: {
    OCTAVOS: 350000,
    CUARTOS: 550000,
    SEMIFINAL: 850000,
    FINAL: 1300000,
    CAMPEON: 2500000,
  },
  COPA_LIBERTADORES: {
    CUARTOS: 1800000,
    SEMIFINAL: 2400000,
    FINAL: 3500000,
    CAMPEON: 6500000,
  },
  COPA_SUDAMERICANA: {
    CUARTOS: 950000,
    SEMIFINAL: 1350000,
    FINAL: 2000000,
    CAMPEON: 3800000,
  },
  LIGA_PROFESIONAL: {
    CUARTOS: 650000,
    SEMIFINAL: 1000000,
    FINAL: 1500000,
    CAMPEON: 2500000,
  },
  PRIMERA_NACIONAL: {
    SEMIFINAL: 450000,
    FINAL: 800000,
    CAMPEON: 1500000,
  },
  MUNDIAL_DE_CLUBES: {
    OCTAVOS: 1500000,
    CUARTOS: 2500000,
    SEMIFINAL: 4000000,
    FINAL: 6000000,
    CAMPEON: 10000000,
  },
};

function esTemporadaMundial(temporada) {
  const t = Number(temporada || 1);
  return t > 0 && t % 4 === 0;
}

function proximaTemporadaMundial(temporada) {
  const t = Math.max(1, Number(temporada || 1));
  return t % 4 === 0 ? t : t + (4 - (t % 4));
}

const FORMACIONES = {
  '4-4-2': {
    nombre: '4-4-2 Clásico',
    cupos: { POR: 1, DEF: 4, MED: 4, DEL: 2 },
    coords: [
      { pos: 'POR', x: 50, y: 90 },
      { pos: 'DEF', x: 16, y: 72 },
      { pos: 'DEF', x: 38, y: 74 },
      { pos: 'DEF', x: 62, y: 74 },
      { pos: 'DEF', x: 84, y: 72 },
      { pos: 'MED', x: 16, y: 46 },
      { pos: 'MED', x: 39, y: 50 },
      { pos: 'MED', x: 61, y: 50 },
      { pos: 'MED', x: 84, y: 46 },
      { pos: 'DEL', x: 37, y: 20 },
      { pos: 'DEL', x: 63, y: 20 },
    ],
  },
  '4-3-3': {
    nombre: '4-3-3 Ofensivo',
    cupos: { POR: 1, DEF: 4, MED: 3, DEL: 3 },
    coords: [
      { pos: 'POR', x: 50, y: 90 },
      { pos: 'DEF', x: 16, y: 72 },
      { pos: 'DEF', x: 38, y: 74 },
      { pos: 'DEF', x: 62, y: 74 },
      { pos: 'DEF', x: 84, y: 72 },
      { pos: 'MED', x: 26, y: 49 },
      { pos: 'MED', x: 50, y: 53 },
      { pos: 'MED', x: 74, y: 49 },
      { pos: 'DEL', x: 20, y: 22 },
      { pos: 'DEL', x: 50, y: 17 },
      { pos: 'DEL', x: 80, y: 22 },
    ],
  },
  '3-5-2': {
    nombre: '3-5-2 Carrileros',
    cupos: { POR: 1, DEF: 3, MED: 5, DEL: 2 },
    coords: [
      { pos: 'POR', x: 50, y: 90 },
      { pos: 'DEF', x: 26, y: 74 },
      { pos: 'DEF', x: 50, y: 75 },
      { pos: 'DEF', x: 74, y: 74 },
      { pos: 'MED', x: 13, y: 46 },
      { pos: 'MED', x: 34, y: 53 },
      { pos: 'MED', x: 50, y: 42 },
      { pos: 'MED', x: 66, y: 53 },
      { pos: 'MED', x: 87, y: 46 },
      { pos: 'DEL', x: 37, y: 19 },
      { pos: 'DEL', x: 63, y: 19 },
    ],
  },
  '5-3-2': {
    nombre: '5-3-2 Defensivo',
    cupos: { POR: 1, DEF: 5, MED: 3, DEL: 2 },
    coords: [
      { pos: 'POR', x: 50, y: 90 },
      { pos: 'DEF', x: 12, y: 69 },
      { pos: 'DEF', x: 31, y: 75 },
      { pos: 'DEF', x: 50, y: 76 },
      { pos: 'DEF', x: 69, y: 75 },
      { pos: 'DEF', x: 88, y: 69 },
      { pos: 'MED', x: 28, y: 48 },
      { pos: 'MED', x: 50, y: 51 },
      { pos: 'MED', x: 72, y: 48 },
      { pos: 'DEL', x: 37, y: 20 },
      { pos: 'DEL', x: 63, y: 20 },
    ],
  },
  '4-2-3-1': {
    nombre: '4-2-3-1 Moderno',
    cupos: { POR: 1, DEF: 4, MED: 5, DEL: 1 },
    coords: [
      { pos: 'POR', x: 50, y: 90 },
      { pos: 'DEF', x: 16, y: 73 },
      { pos: 'DEF', x: 38, y: 75 },
      { pos: 'DEF', x: 62, y: 75 },
      { pos: 'DEF', x: 84, y: 73 },
      { pos: 'MED', x: 36, y: 55 },
      { pos: 'MED', x: 64, y: 55 },
      { pos: 'MED', x: 20, y: 36 },
      { pos: 'MED', x: 50, y: 36 },
      { pos: 'MED', x: 80, y: 36 },
      { pos: 'DEL', x: 50, y: 16 },
    ],
  },
};

const ESTILOS_JUEGO = {
  DEFENSIVO: {
    nombre: 'Defensivo',
    atributoClave: null,
    resumen: 'Bloque bajo y marca firme (+18% defensa, -14% ataque).',
    multAtaque: 0.86,
    multDefensa: 1.18,
    multMedio: 1.04,
  },
  EQUILIBRADO: {
    nombre: 'Equilibrado',
    atributoClave: null,
    resumen: 'Control de espacios y transiciones ordenadas sin asumir riesgos.',
    multAtaque: 1.0,
    multDefensa: 1.0,
    multMedio: 1.0,
  },
  OFENSIVO: {
    nombre: 'Ofensivo',
    atributoClave: null,
    resumen: 'Presión alta y volumen ofensivo (+20% ataque, -14% defensa).',
    multAtaque: 1.2,
    multDefensa: 0.86,
    multMedio: 1.05,
  },
  CONTRAGOLPE: {
    nombre: 'Contragolpe',
    atributoClave: 'velocidad',
    resumen: 'Repliegue ordenado y transiciones explosivas. Potencia a los jugadores con alta Velocidad.',
    multAtaque: 1.03,
    multDefensa: 1.08,
    multMedio: 0.96,
  },
  TOQUE: {
    nombre: 'Juego de Toque',
    atributoClave: 'tecnica',
    resumen: 'Posesión asociativa y pases filtrados. Favorece a futbolistas con mayor Técnica.',
    multAtaque: 1.06,
    multDefensa: 0.98,
    multMedio: 1.12,
  },
  JUEGO_DIRECTO: {
    nombre: 'Juego Directo / Centros',
    atributoClave: 'altura',
    resumen: 'Balones largos al área y juego aéreo. Aprovecha la Altura (cm) en ataque y defensa.',
    multAtaque: 1.04,
    multDefensa: 1.05,
    multMedio: 0.94,
  },
};

const ENTRENADOR_BONOS = {
  1: { rendimiento: 0.0, canteraExtraFijo: 0, canteraBonusProb: 0.0, costoBase: 150000, etiqueta: 'Formador Básico' },
  2: { rendimiento: 0.8, canteraExtraFijo: 0, canteraBonusProb: 0.35, costoBase: 450000, etiqueta: 'DT Ascenso' },
  3: { rendimiento: 1.6, canteraExtraFijo: 1, canteraBonusProb: 0.35, costoBase: 950000, etiqueta: 'DT Consolidado' },
  4: { rendimiento: 2.6, canteraExtraFijo: 1, canteraBonusProb: 0.65, costoBase: 1850000, etiqueta: 'Estratega Élite' },
  5: { rendimiento: 3.8, canteraExtraFijo: 2, canteraBonusProb: 0.50, costoBase: 3200000, etiqueta: 'DT Campeón Mundial' },
};

const ESTILO_AFINIDAD_BONO = 0.8;

const ENTRENADORES_CATALOGO = [
  { nombre: 'Carlos Bianchi Jr.', nacionalidad: 'Argentina', estrellas: 5, estilo_preferido: 'EQUILIBRADO', costo_fichaje: 3250000 },
  { nombre: 'Marcelo Gallardo (Modelo)', nacionalidad: 'Argentina', estrellas: 5, estilo_preferido: 'OFENSIVO', costo_fichaje: 3400000 },
  { nombre: 'Gustavo Alfaro (Táctico)', nacionalidad: 'Argentina', estrellas: 4, estilo_preferido: 'DEFENSIVO', costo_fichaje: 1850000 },
  { nombre: 'Eduardo Domínguez', nacionalidad: 'Argentina', estrellas: 4, estilo_preferido: 'EQUILIBRADO', costo_fichaje: 1950000 },
  { nombre: 'Jorge Almirón', nacionalidad: 'Argentina', estrellas: 4, estilo_preferido: 'OFENSIVO', costo_fichaje: 1750000 },
  { nombre: 'Pedro Troglio', nacionalidad: 'Argentina', estrellas: 3, estilo_preferido: 'EQUILIBRADO', costo_fichaje: 950000 },
  { nombre: 'Ricardo Zielinski', nacionalidad: 'Argentina', estrellas: 3, estilo_preferido: 'DEFENSIVO', costo_fichaje: 900000 },
  { nombre: 'Julio Vaccari', nacionalidad: 'Argentina', estrellas: 3, estilo_preferido: 'OFENSIVO', costo_fichaje: 1050000 },
  { nombre: 'Cristian Fabbiani', nacionalidad: 'Argentina', estrellas: 2, estilo_preferido: 'OFENSIVO', costo_fichaje: 450000 },
  { nombre: 'Alfredo Berti', nacionalidad: 'Argentina', estrellas: 2, estilo_preferido: 'EQUILIBRADO', costo_fichaje: 420000 },
  { nombre: 'Walter Otta', nacionalidad: 'Argentina', estrellas: 2, estilo_preferido: 'DEFENSIVO', costo_fichaje: 400000 },
  { nombre: 'Pablo Frontini', nacionalidad: 'Argentina', estrellas: 1, estilo_preferido: 'DEFENSIVO', costo_fichaje: 150000 },
  { nombre: 'Diego Pozo', nacionalidad: 'Argentina', estrellas: 1, estilo_preferido: 'EQUILIBRADO', costo_fichaje: 150000 },
  { nombre: 'Lucas Bovaglio', nacionalidad: 'Argentina', estrellas: 1, estilo_preferido: 'OFENSIVO', costo_fichaje: 175000 },
];

function obtenerManagerToken() {
  let token = localStorage.getItem('pcf2001_manager_token');
  if (!token) {
    token = crypto.randomUUID ? crypto.randomUUID() : 'mgr_' + Math.random().toString(36).slice(2);
    localStorage.setItem('pcf2001_manager_token', token);
  }
  return token;
}

const MANAGER_TOKEN = obtenerManagerToken();

const state = {
  tab: 'resumen',
  sala: null,
  competiciones: [],
  clubes: [],
  participantes: [],
  jugadores: [],
  partidos: [],
  historial: [],
  movimientos: [],
  entrenadores: [],
  ofertas: [],
  catalogo: { paises: [], clubes: [] },
  miClubId: localStorage.getItem('pcf2001_mi_club_id') || null,
  competicionActivaId: null,
  compFiltroSoloMio: false,
  compJornadaFiltro: 'ACTUAL',
  tacticaSeleccionadoId: null,
  plantillaSubtab: 'equipo',
  mercadoSubtab: 'jugadores',
  mercadoFiltroOrigen: 'TODOS',
  mercadoFiltroPais: 'TODOS',
  mercadoFiltroPos: 'TODOS',
  mercadoFiltroDisponibilidad: 'TODOS',
  mercadoFiltroEdad: 'TODAS',
  mercadoFiltroMediaMin: 0,
  mercadoBusqueda: '',
  mercadoOrden: 'media_desc',
  editorDraft: null,
  realtimeChannel: null,
  chatMensajes: [],
  chatAbierto: false,
  chatNoLeidos: 0,
  chatTipo: 'MENSAJE',
  chatDraft: '',
  chatSalaId: null,
};

// ============================================================================
// UTILIDADES GENERALES Y SEGURIDAD
// ============================================================================
function esc(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escudoSeguro(dataUrl) {
  if (typeof dataUrl === 'string' && /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(dataUrl)) {
    return dataUrl;
  }
  return null;
}

function formatoDinero(valor) {
  const num = Number(valor || 0);
  if (num >= 1000000) return `$${(num / 1000000).toFixed(2)}M`;
  if (num >= 1000) return `$${Math.round(num / 1000)}K`;
  return `$${num}`;
}

function calcularValorJugador(media, edad) {
  const base = Math.pow(Math.max(1, media - 48), 2.35) * 3200;
  let factorEdad = 1.0;
  if (edad <= 21) factorEdad = 1.35;
  else if (edad <= 25) factorEdad = 1.2;
  else if (edad <= 29) factorEdad = 1.0;
  else if (edad <= 32) factorEdad = 0.72;
  else factorEdad = 0.42;
  return Math.max(150000, Math.round((base * factorEdad) / 50000) * 50000);
}

function hashTextoUnidad(texto) {
  const str = String(texto || 'jugador');
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967296;
}

function clampNum(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function calcularSalarioEsperado(media, edad) {
  const m = Number(media || 65);
  const e = Number(edad || 24);
  const factorEdad = e <= 20 ? 0.85 : e >= 33 ? 0.82 : 1.0;
  return Math.max(10000, Math.round((Math.pow(Math.max(1, m - 50), 2.1) * 110 * factorEdad) / 1000) * 1000);
}

function generarAtributosSecundarios(j) {
  const pos = j?.posicion || 'MED';
  const media = Number(j?.media || 68);
  const seedBase = `${j?.nombre || ''}|${pos}|${j?.dorsal || 1}`;
  const r1 = hashTextoUnidad(`${seedBase}|vel`);
  const r2 = hashTextoUnidad(`${seedBase}|alt`);
  const r3 = hashTextoUnidad(`${seedBase}|tec`);

  let velocidad;
  let altura;
  let tecnica;

  if (pos === 'POR') {
    velocidad = clampNum(Math.round(40 + r1 * 18 + (media - 68) * 0.25), 35, 68);
    altura = clampNum(Math.round(183 + r2 * 16), 180, 202);
    tecnica = clampNum(Math.round(44 + r3 * 18 + (media - 68) * 0.35), 38, 72);
  } else if (pos === 'DEF') {
    velocidad = clampNum(Math.round(58 + r1 * 22 + (media - 68) * 0.4), 48, 92);
    altura = clampNum(Math.round(175 + r2 * 19), 172, 198);
    tecnica = clampNum(Math.round(media - 8 + r3 * 14), 45, 93);
  } else if (pos === 'MED') {
    velocidad = clampNum(Math.round(62 + r1 * 22 + (media - 68) * 0.38), 52, 94);
    altura = clampNum(Math.round(167 + r2 * 20), 165, 192);
    tecnica = clampNum(Math.round(media - 2 + r3 * 13), 50, 98);
  } else {
    velocidad = clampNum(Math.round(68 + r1 * 22 + (media - 68) * 0.38), 56, 97);
    altura = clampNum(Math.round(169 + r2 * 24), 166, 197);
    tecnica = clampNum(Math.round(media - 4 + r3 * 14), 48, 97);
  }

  return { velocidad, altura, tecnica };
}

const OJEADORES_NIVELES = {
  1: { nombre: 'Red Local', costoMejora: 450000, costoOjeo: 120000, mediaMin: 57, mediaMax: 65, potMin: 76, potMax: 84 },
  2: { nombre: 'Ojeadores Regionales', costoMejora: 900000, costoOjeo: 160000, mediaMin: 60, mediaMax: 68, potMin: 79, potMax: 87 },
  3: { nombre: 'Academia Nacional', costoMejora: 1550000, costoOjeo: 210000, mediaMin: 63, mediaMax: 71, potMin: 82, potMax: 90 },
  4: { nombre: 'Centro Alto Rendimiento', costoMejora: 2450000, costoOjeo: 270000, mediaMin: 66, mediaMax: 74, potMin: 84, potMax: 93 },
  5: { nombre: 'Cantera Élite Internacional', costoMejora: 0, costoOjeo: 340000, mediaMin: 69, mediaMax: 77, potMin: 87, potMax: 96 },
};

function calcularSalarioAgenteLibre(media, edad) {
  const base = calcularSalarioEsperado(media, edad);
  const recargo = media >= 76 ? 1.42 : 1.32;
  return Math.round((base * recargo) / 1000) * 1000;
}

function normalizarAtributosJugador(j) {
  if (!j) return null;
  const sec = generarAtributosSecundarios(j);
  const salarioEsperado = calcularSalarioEsperado(j.media, j.edad);
  const defaultContrato = j.club_id ? 1 + Math.floor(hashTextoUnidad(`${j.id || j.nombre}|cnt`) * 4) : 0;
  return {
    ...j,
    velocidad: clampNum(Number(j.velocidad ?? sec.velocidad), 1, 99),
    altura: clampNum(Number(j.altura ?? sec.altura), 155, 210),
    tecnica: clampNum(Number(j.tecnica ?? sec.tecnica), 1, 99),
    forma: clampNum(Number(j.forma ?? 3), 1, 5),
    animo: clampNum(Number(j.animo ?? 3), 1, 5),
    salario: Math.max(5000, Number(j.salario ?? salarioEsperado)),
    salarioEsperado,
    anios_contrato: j.club_id
      ? clampNum(Math.round(Number(j.anios_contrato ?? defaultContrato)), 0, 4)
      : 0,
    minutos_temporada: Math.max(0, Math.round(Number(j.minutos_temporada ?? 0))),
  };
}

function normalizarMoralHinchada(club) {
  return clampNum(Math.round(Number(club?.moral_hinchada ?? 65)), 0, 100);
}

function calcularReputacionClub(club) {
  if (!club) return 55;
  const liga = state.competiciones.find((c) => c.id === club.liga_id);
  const esPrimera = liga?.codigo_externo === 'LIGA_PROFESIONAL';
  let rep = esPrimera ? 74 : 56;

  const plantilla = state.jugadores.filter((j) => j.club_id === club.id && !j.retirado);
  if (plantilla.length > 0) {
    const top11 = plantilla
      .slice()
      .sort((a, b) => b.media - a.media)
      .slice(0, 11);
    const mediaXI = top11.reduce((s, p) => s + p.media, 0) / top11.length;
    rep += (mediaXI - (esPrimera ? 73 : 66)) * 0.65;
  }

  rep += Math.max(0, (club.estadio_nivel || 1) - 1) * 2.5;
  const titulos = state.historial.reduce(
    (s, h) => s + (h.resumen?.campeones || []).filter((x) => x.campeon === club.nombre).length,
    0
  );
  rep += Math.min(9, titulos * 3);

  const compIntIds = new Set(
    state.competiciones.filter((c) => c.tipo === 'COPA_INTERNACIONAL').map((c) => c.id)
  );
  if (state.participantes.some((p) => p.club_id === club.id && compIntIds.has(p.competicion_id))) {
    rep += 3;
  }
  return clampNum(Math.round(rep), 45, 96);
}

function evaluarReputacionFichaje(miClub, jug, { clubOrigen = null, catClub = null } = {}) {
  if (!miClub || !jug) return { aceptado: true, motivo: '', repClub: 60, repRequerida: 0 };
  if (clubOrigen?.es_humano) {
    return { aceptado: true, motivo: '', repClub: calcularReputacionClub(miClub), repRequerida: 0 };
  }

  const ligaMiClub = state.competiciones.find((c) => c.id === miClub.liga_id);
  const enSegunda = ligaMiClub?.codigo_externo !== 'LIGA_PROFESIONAL';
  const repMiClub = calcularReputacionClub(miClub);
  const esLibre = !clubOrigen && !catClub;

  if (esLibre) {
    if (enSegunda && jug.media >= 78) {
      return {
        aceptado: false,
        repClub: repMiClub,
        repRequerida: 72,
        motivo: `${jug.nombre} (${jug.media} MED) rechazó la propuesta: exige jugar en Primera División.`,
      };
    }
    if (jug.media >= 82 && repMiClub < 74) {
      return {
        aceptado: false,
        repClub: repMiClub,
        repRequerida: 74,
        motivo: `${jug.nombre} (${jug.media} MED) busca un proyecto de mayor prestigio (Reputación ≥ 74; tu club tiene ${repMiClub}).`,
      };
    }
    return { aceptado: true, motivo: '', repClub: repMiClub, repRequerida: 0 };
  }

  const repOrigen = catClub
    ? Number(catClub.reputacion || catClub.ranking || 76)
    : calcularReputacionClub(clubOrigen);
  const nombreOrigen = catClub?.nombre || clubOrigen?.nombre || 'su club';

  if (enSegunda && (jug.media >= 76 || repOrigen >= 78)) {
    return {
      aceptado: false,
      repClub: repMiClub,
      repRequerida: 72,
      motivo: `${jug.nombre} (${jug.media} MED) y ${nombreOrigen} rechazan ofertas de clubes en Segunda División.`,
    };
  }
  if (jug.media >= 80 && repMiClub < 75) {
    return {
      aceptado: false,
      repClub: repMiClub,
      repRequerida: 75,
      motivo: `${jug.nombre} es figura de élite y exige un club con Reputación ≥ 75 (tu club tiene ${repMiClub}).`,
    };
  }
  if (repOrigen >= 82 && repMiClub < repOrigen - 14) {
    const req = repOrigen - 14;
    return {
      aceptado: false,
      repClub: repMiClub,
      repRequerida: req,
      motivo: `${nombreOrigen} (Rep ${repOrigen}) no negocia estrellas con clubes de reputación menor a ${req}.`,
    };
  }
  return { aceptado: true, motivo: '', repClub: repMiClub, repRequerida: 0 };
}

function generarPromesasJuveniles(nivelOjeadores = 1, cantidad = 3) {
  const cfg = OJEADORES_NIVELES[clampNum(nivelOjeadores, 1, 5)] || OJEADORES_NIVELES[1];
  const posiciones = ['POR', 'DEF', 'MED', 'DEL'];
  const lista = [];
  for (let i = 0; i < cantidad; i++) {
    const pos = posiciones[(i + Math.floor(Math.random() * 4)) % 4];
    const edad = 16 + Math.floor(Math.random() * 3); // 16, 17 o 18 años
    const media = cfg.mediaMin + Math.floor(Math.random() * (cfg.mediaMax - cfg.mediaMin + 1));
    const potFloor = Math.max(media + 11, cfg.potMin);
    const potencial = clampNum(potFloor + Math.floor(Math.random() * Math.max(2, cfg.potMax - potFloor + 1)), media + 10, 96);
    const nombre = `${NOMBRES_ESTANDAR[Math.floor(Math.random() * NOMBRES_ESTANDAR.length)]} ${
      APELLIDOS_ESTANDAR[Math.floor(Math.random() * APELLIDOS_ESTANDAR.length)]
    }`;
    const sec = generarAtributosSecundarios({ nombre, posicion: pos, media, dorsal: 30 + i });
    const costoFichaje = Math.max(85000, Math.round((media * 3600 + (potencial - 75) * 8500) / 5000) * 5000);
    lista.push({
      id: uuid(),
      nombre,
      posicion: pos,
      edad,
      media,
      potencial,
      velocidad: sec.velocidad,
      altura: sec.altura,
      tecnica: sec.tecnica,
      costo_fichaje: costoFichaje,
    });
  }
  return lista;
}

function normalizarJuvenilesConfig(club) {
  const estCfg = club?.estadio_config && typeof club.estadio_config === 'object' ? club.estadio_config : {};
  const raw = estCfg.juveniles && typeof estCfg.juveniles === 'object' ? estCfg.juveniles : {};
  const nivel = clampNum(Math.round(Number(raw.nivel_ojeadores || 1)), 1, 5);
  return {
    nivel_ojeadores: nivel,
    ultima_busqueda_gratis_temp: Number(raw.ultima_busqueda_gratis_temp || 0),
    promesas: Array.isArray(raw.promesas) ? raw.promesas.map((p) => ({ ...p })) : [],
  };
}

function indicadorFlechaEstado(nivel, tipo = 'forma') {
  const n = clampNum(Math.round(Number(nivel || 3)), 1, 5);
  if (n === 5) return { nivel: 5, simbolo: '↑', color: 'text-emerald-400', etiqueta: tipo === 'forma' ? 'Óptima' : 'Radiante' };
  if (n === 4) return { nivel: 4, simbolo: '↗', color: 'text-teal-300', etiqueta: tipo === 'forma' ? 'Buena' : 'Motivado' };
  if (n === 3) return { nivel: 3, simbolo: '→', color: 'text-slate-300', etiqueta: tipo === 'forma' ? 'Normal' : 'Estable' };
  if (n === 2) return { nivel: 2, simbolo: '↘', color: 'text-amber-400', etiqueta: tipo === 'forma' ? 'Baja' : 'Inquieto' };
  return { nivel: 1, simbolo: '↓', color: 'text-rose-400', etiqueta: tipo === 'forma' ? 'Agotado' : 'Descontento' };
}

function describirMoralHinchada(moral) {
  const m = clampNum(Math.round(Number(moral ?? 65)), 0, 100);
  if (m >= 82) return { etiqueta: 'Eufórica', color: 'text-emerald-400', barra: 'bg-emerald-500' };
  if (m >= 65) return { etiqueta: 'Ilusionada', color: 'text-teal-300', barra: 'bg-teal-400' };
  if (m >= 45) return { etiqueta: 'Expectante', color: 'text-slate-300', barra: 'bg-slate-400' };
  if (m >= 28) return { etiqueta: 'Inquieta', color: 'text-amber-400', barra: 'bg-amber-500' };
  return { etiqueta: 'Molesta', color: 'text-rose-400', barra: 'bg-rose-500' };
}

function uuid() {
  return crypto.randomUUID
    ? crypto.randomUUID()
    : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === 'x' ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
}

function toast(mensaje, tipo = 'ok') {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  const borde =
    tipo === 'error'
      ? 'border-rose-500/50 bg-rose-950/90 text-rose-100'
      : 'border-emerald-500/40 bg-panel/95 text-slate-100';
  el.className = `pointer-events-auto px-3.5 py-2.5 rounded-xl border ${borde} text-xs font-medium shadow-xl backdrop-blur-md transition-opacity duration-200`;
  el.textContent = mensaje;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    setTimeout(() => el.remove(), 220);
  }, 3200);
}

function abrirModal(html, { ancho = 'normal' } = {}) {
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  card.classList.remove('sm:max-w-lg', 'sm:max-w-2xl');
  card.classList.add(ancho === 'wide' ? 'sm:max-w-2xl' : 'sm:max-w-lg');
  card.innerHTML = html;
  root.classList.remove('hidden');
}

function cerrarModal() {
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  root.classList.add('hidden');
  card.classList.remove('sm:max-w-2xl');
  card.classList.add('sm:max-w-lg');
  card.innerHTML = '';
}

// ============================================================================
// PERSISTENCIA DUAL (SUPABASE REAL + FALLBACK LOCAL EN LOCALSTORAGE)
// ============================================================================
const LOCAL_KEY = 'pcf2001_ar_2026_db_v2';

function leerLocalDB() {
  const base = {
    salas: [],
    competiciones: [],
    clubes: [],
    participantes_competicion: [],
    jugadores: [],
    partidos: [],
    historial_temporadas: [],
    movimientos_financieros: [],
    entrenadores: [],
    ofertas_fichajes: [],
    chat_liga: [],
  };
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) return { ...base, ...JSON.parse(raw) };
  } catch {
    // ignorar error de parseo
  }
  return base;
}

function guardarLocalDB(dbData) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(dbData));
}

const db = {
  async listarSalas() {
    if (USAR_SUPABASE) {
      const { data, error } = await sbClient.from('salas').select('*').order('created_at', { ascending: false }).limit(15);
      if (error) throw error;
      return data || [];
    }
    return leerLocalDB().salas.slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  },

  async buscarSalaPorCodigo(codigo) {
    const clean = codigo.trim().toUpperCase();
    if (USAR_SUPABASE) {
      const { data, error } = await sbClient.from('salas').select('*').eq('codigo', clean).maybeSingle();
      if (error) throw error;
      return data;
    }
    return leerLocalDB().salas.find((s) => s.codigo === clean) || null;
  },

  async cargarMundoCompleto(salaId) {
    if (USAR_SUPABASE) {
      const [
        { data: sala, error: e1 },
        { data: competiciones, error: e2 },
        { data: clubes, error: e3 },
        { data: jugadores, error: e4 },
        { data: partidos, error: e5 },
        { data: historial, error: e6 },
        { data: movimientos, error: e7 },
        { data: entrenadores, error: e8 },
        { data: ofertas_fichajes, error: e9 },
      ] = await Promise.all([
        sbClient.from('salas').select('*').eq('id', salaId).single(),
        sbClient.from('competiciones').select('*').eq('sala_id', salaId).order('orden', { ascending: true }),
        sbClient.from('clubes').select('*').eq('sala_id', salaId).order('nombre', { ascending: true }),
        sbClient.from('jugadores').select('*').eq('sala_id', salaId).eq('retirado', false),
        sbClient.from('partidos').select('*').eq('sala_id', salaId).order('jornada', { ascending: true }),
        sbClient.from('historial_temporadas').select('*').eq('sala_id', salaId).order('temporada', { ascending: false }),
        sbClient
          .from('movimientos_financieros')
          .select('*')
          .eq('sala_id', salaId)
          .order('created_at', { ascending: false })
          .limit(300),
        sbClient.from('entrenadores').select('*').eq('sala_id', salaId).order('estrellas', { ascending: false }),
        sbClient.from('ofertas_fichajes').select('*').eq('sala_id', salaId).order('created_at', { ascending: false }),
      ]);
      if (e1 || e2 || e3 || e4 || e5 || e6 || e7 || e8 || e9) throw e1 || e2 || e3 || e4 || e5 || e6 || e7 || e8 || e9;
      const compIds = (competiciones || []).map((c) => c.id);
      let participantes = [];
      if (compIds.length > 0) {
        const { data: pData, error: eP } = await sbClient
          .from('participantes_competicion')
          .select('*')
          .in('competicion_id', compIds);
        if (eP) throw eP;
        participantes = pData || [];
      }
      let chat_liga = [];
      try {
        const { data: chatData, error: eChat } = await sbClient
          .from('chat_liga')
          .select('*')
          .eq('sala_id', salaId)
          .order('created_at', { ascending: false })
          .limit(80);
        if (!eChat && Array.isArray(chatData)) {
          chat_liga = chatData.slice().reverse();
        }
      } catch {
        chat_liga = [];
      }
      return {
        sala,
        competiciones: competiciones || [],
        clubes: clubes || [],
        participantes,
        jugadores: jugadores || [],
        partidos: partidos || [],
        historial: historial || [],
        movimientos: movimientos || [],
        entrenadores: entrenadores || [],
        ofertas_fichajes: ofertas_fichajes || [],
        chat_liga,
      };
    }

    const store = leerLocalDB();
    const sala = store.salas.find((s) => s.id === salaId);
    if (!sala) return null;
    const competiciones = store.competiciones
      .filter((c) => c.sala_id === salaId)
      .sort((a, b) => a.orden - b.orden);
    const compIds = new Set(competiciones.map((c) => c.id));
    return {
      sala,
      competiciones,
      clubes: store.clubes.filter((c) => c.sala_id === salaId).sort((a, b) => a.nombre.localeCompare(b.nombre)),
      participantes: store.participantes_competicion.filter((p) => compIds.has(p.competicion_id)),
      jugadores: store.jugadores.filter((j) => j.sala_id === salaId && !j.retirado),
      partidos: store.partidos.filter((p) => p.sala_id === salaId).sort((a, b) => a.jornada - b.jornada),
      historial: store.historial_temporadas
        .filter((h) => h.sala_id === salaId)
        .sort((a, b) => b.temporada - a.temporada),
      movimientos: (store.movimientos_financieros || [])
        .filter((m) => m.sala_id === salaId)
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
        .slice(0, 300),
      entrenadores: (store.entrenadores || [])
        .filter((e) => e.sala_id === salaId)
        .sort((a, b) => b.estrellas - a.estrellas),
      ofertas_fichajes: (store.ofertas_fichajes || [])
        .filter((o) => o.sala_id === salaId)
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      chat_liga: (store.chat_liga || [])
        .filter((m) => m.sala_id === salaId)
        .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''))
        .slice(-80),
    };
  },

  async insertar(tabla, registros) {
    const rows = Array.isArray(registros) ? registros : [registros];
    if (rows.length === 0) return [];
    if (USAR_SUPABASE) {
      const resultado = [];
      const lote = 250;
      for (let i = 0; i < rows.length; i += lote) {
        const slice = rows.slice(i, i + lote);
        let { data, error } = await sbClient.from(tabla).insert(slice).select();
        if (error && (error.code === 'PGRST204' || error.code === '42703' || error.code === '23514')) {
          const sliceCompat = slice.map((r) => sanitizarCompatibilidadSupabase(tabla, r));
          const retry = await sbClient.from(tabla).insert(sliceCompat).select();
          data = retry.data;
          error = retry.error;
        }
        if (error) throw error;
        if (data) resultado.push(...data);
      }
      return resultado;
    }
    const store = leerLocalDB();
    if (!store[tabla]) store[tabla] = [];
    store[tabla].push(...rows);
    guardarLocalDB(store);
    return rows;
  },

  async actualizarPorId(tabla, id, cambios) {
    if (USAR_SUPABASE) {
      let { data, error } = await sbClient.from(tabla).update(cambios).eq('id', id).select().single();
      if (error && (error.code === 'PGRST204' || error.code === '42703' || error.code === '23514')) {
        const cambiosCompat = sanitizarCompatibilidadSupabase(tabla, cambios);
        if (Object.keys(cambiosCompat).length === 0) return null;
        const retry = await sbClient.from(tabla).update(cambiosCompat).eq('id', id).select().single();
        data = retry.data;
        error = retry.error;
      }
      if (error) throw error;
      return data;
    }
    const store = leerLocalDB();
    const idx = store[tabla].findIndex((r) => r.id === id);
    if (idx !== -1) {
      store[tabla][idx] = { ...store[tabla][idx], ...cambios };
      guardarLocalDB(store);
      return store[tabla][idx];
    }
    return null;
  },

  async actualizarLote(tabla, listaActualizaciones) {
    if (!listaActualizaciones || listaActualizaciones.length === 0) return;
    if (USAR_SUPABASE) {
      const lote = 40;
      for (let i = 0; i < listaActualizaciones.length; i += lote) {
        const slice = listaActualizaciones.slice(i, i + lote);
        await Promise.all(
          slice.map(async ({ id, ...cambios }) => {
            let { error } = await sbClient.from(tabla).update(cambios).eq('id', id);
            if (error && (error.code === 'PGRST204' || error.code === '42703' || error.code === '23514')) {
              const cambiosCompat = sanitizarCompatibilidadSupabase(tabla, cambios);
              if (Object.keys(cambiosCompat).length === 0) return;
              const retry = await sbClient.from(tabla).update(cambiosCompat).eq('id', id);
              error = retry.error;
            }
            if (error) throw error;
          })
        );
      }
      return;
    }
    const store = leerLocalDB();
    const mapa = new Map(listaActualizaciones.map((u) => [u.id, u]));
    store[tabla] = store[tabla].map((item) => (mapa.has(item.id) ? { ...item, ...mapa.get(item.id) } : item));
    guardarLocalDB(store);
  },

  async reemplazarParticipantesCompeticion(competicionIds, nuevosRegistros) {
    if (USAR_SUPABASE) {
      await sbClient.from('participantes_competicion').delete().in('competicion_id', competicionIds);
      await db.insertar('participantes_competicion', nuevosRegistros);
      return;
    }
    const store = leerLocalDB();
    const setIds = new Set(competicionIds);
    store.participantes_competicion = store.participantes_competicion.filter((p) => !setIds.has(p.competicion_id));
    store.participantes_competicion.push(...nuevosRegistros);
    guardarLocalDB(store);
  },

  async enviarChatMensaje(registro) {
    if (USAR_SUPABASE) {
      const { data, error } = await sbClient.from('chat_liga').insert(registro).select().single();
      if (error) throw error;
      return data;
    }
    const store = leerLocalDB();
    if (!store.chat_liga) store.chat_liga = [];
    store.chat_liga.push(registro);
    if (store.chat_liga.length > 400) store.chat_liga = store.chat_liga.slice(-400);
    guardarLocalDB(store);
    return registro;
  },
};

// ============================================================================
// COMPATIBILIDAD SUPABASE (SI EL ESQUEMA REMOTO AÚN NO SE ACTUALIZÓ)
// ============================================================================
function sanitizarCompatibilidadSupabase(tabla, registro) {
  const copia = { ...registro };
  if (tabla === 'jugadores') {
    delete copia.velocidad;
    delete copia.altura;
    delete copia.tecnica;
    delete copia.forma;
    delete copia.animo;
    delete copia.salario;
    delete copia.anios_contrato;
    delete copia.minutos_temporada;
  } else if (tabla === 'clubes') {
    delete copia.moral_hinchada;
    if (copia.estilo_juego && !['DEFENSIVO', 'EQUILIBRADO', 'OFENSIVO'].includes(copia.estilo_juego)) {
      copia.estilo_juego = 'EQUILIBRADO';
    }
  } else if (tabla === 'entrenadores') {
    if (copia.estilo_preferido && !['DEFENSIVO', 'EQUILIBRADO', 'OFENSIVO'].includes(copia.estilo_preferido)) {
      copia.estilo_preferido = 'EQUILIBRADO';
    }
  }
  return copia;
}

// ============================================================================
// GENERADORES DE PLANTILLA ESTÁNDAR DE 18 JUGADORES Y RANKING DE SEGUNDA DIVISIÓN
// ============================================================================
const NOMBRES_ESTANDAR = [
  'Lucas', 'Mateo', 'Thiago', 'Valentín', 'Julián', 'Enzo', 'Bautista', 'Franco',
  'Martín', 'Lautaro', 'Nicolás', 'Tomás', 'Ignacio', 'Santino', 'Gonzalo', 'Bruno',
  'Facundo', 'Agustín', 'Matías', 'Santiago', 'Nahuel', 'Federico', 'Ezequiel', 'Ramiro',
];
const APELLIDOS_ESTANDAR = [
  'Gómez', 'Fernández', 'Rojas', 'Serrano', 'Molina', 'Álvarez', 'Peralta', 'Ibarra',
  'Torres', 'Vázquez', 'Domínguez', 'Pereyra', 'Cabrera', 'Medina', 'Acosta', 'Godoy',
  'Romero', 'Sosa', 'Ruiz', 'Díaz', 'Suárez', 'Castro', 'Giménez', 'Benítez',
];

function generarPlantillaEstandar18(salaId, clubId) {
  // Plantilla equilibrada estándar de 18 jugadores: 2 POR, 6 DEF, 6 MED, 4 DEL
  const molde = [
    { pos: 'POR', media: 68, edad: 26, pot: 75, tit: true, dorsal: 1 },
    { pos: 'POR', media: 63, edad: 21, pot: 78, tit: false, dorsal: 12 },
    { pos: 'DEF', media: 69, edad: 25, pot: 76, tit: true, dorsal: 2 },
    { pos: 'DEF', media: 68, edad: 27, pot: 74, tit: true, dorsal: 6 },
    { pos: 'DEF', media: 67, edad: 23, pot: 79, tit: true, dorsal: 4 },
    { pos: 'DEF', media: 67, edad: 24, pot: 77, tit: true, dorsal: 3 },
    { pos: 'DEF', media: 64, edad: 20, pot: 80, tit: false, dorsal: 13 },
    { pos: 'DEF', media: 63, edad: 22, pot: 76, tit: false, dorsal: 14 },
    { pos: 'MED', media: 70, edad: 25, pot: 79, tit: true, dorsal: 5 },
    { pos: 'MED', media: 69, edad: 24, pot: 80, tit: true, dorsal: 8 },
    { pos: 'MED', media: 68, edad: 22, pot: 82, tit: true, dorsal: 10 },
    { pos: 'MED', media: 67, edad: 26, pot: 75, tit: true, dorsal: 11 },
    { pos: 'MED', media: 65, edad: 21, pot: 79, tit: false, dorsal: 15 },
    { pos: 'MED', media: 64, edad: 19, pot: 83, tit: false, dorsal: 16 },
    { pos: 'DEL', media: 70, edad: 24, pot: 81, tit: true, dorsal: 9 },
    { pos: 'DEL', media: 68, edad: 23, pot: 80, tit: true, dorsal: 7 },
    { pos: 'DEL', media: 65, edad: 20, pot: 82, tit: false, dorsal: 17 },
    { pos: 'DEL', media: 64, edad: 22, pot: 77, tit: false, dorsal: 18 },
  ];

  const usados = new Set();
  return molde.map((s, idx) => {
    let nombre = '';
    do {
      nombre = `${NOMBRES_ESTANDAR[Math.floor(Math.random() * NOMBRES_ESTANDAR.length)]} ${
        APELLIDOS_ESTANDAR[Math.floor(Math.random() * APELLIDOS_ESTANDAR.length)]
      }`;
    } while (usados.has(nombre));
    usados.add(nombre);

    const sec = generarAtributosSecundarios({ nombre, posicion: s.pos, media: s.media, dorsal: s.dorsal });
    const salarioEsp = calcularSalarioEsperado(s.media, s.edad);
    // Variedad realista inicial: algunos suplentes o jóvenes con contrato más bajo y ~4 jugadores con 1 año de contrato
    const salarioInicial = idx % 5 === 4 ? Math.round((salarioEsp * 0.72) / 1000) * 1000 : salarioEsp;
    const aniosContrato = idx % 4 === 0 ? 1 : idx % 4 === 1 ? 2 : idx % 4 === 2 ? 3 : 4;

    return {
      id: uuid(),
      sala_id: salaId,
      club_id: clubId,
      nombre,
      posicion: s.pos,
      edad: s.edad,
      media: s.media,
      potencial: s.pot,
      valor: calcularValorJugador(s.media, s.edad),
      dorsal: s.dorsal,
      titular: s.tit,
      en_mercado: false,
      es_canterano: false,
      retirado: false,
      velocidad: sec.velocidad,
      altura: sec.altura,
      tecnica: sec.tecnica,
      forma: s.tit ? 3 + (idx % 2) : 3,
      animo: idx % 5 === 4 ? 2 : 3,
      salario: salarioInicial,
      anios_contrato: aniosContrato,
      minutos_temporada: 0,
    };
  });
}

function calcularRankingClubRaw(rawClub) {
  const medias = (rawClub.plantilla || []).map((p) => p.media).sort((a, b) => b - a);
  const top11 = medias.slice(0, 11);
  if (top11.length === 0) return 0;
  return top11.reduce((acc, m) => acc + m, 0) / top11.length;
}

function obtenerPeoresSegundaDivision(pack, cantidad) {
  const clubesSegunda = pack.clubes
    .filter((c) => c.division === 'SEGUNDA')
    .map((c) => ({
      ...c,
      rating: calcularRankingClubRaw(c),
    }))
    .sort((a, b) => a.rating - b.rating);
  return clubesSegunda.slice(0, Math.min(cantidad, clubesSegunda.length));
}

// ============================================================================
// GENERADORES DE FIXTURES (ZONAS, PLAYOFFS, COPAS NACIONALES E INTERNACIONALES)
// ============================================================================
function generarRoundRobin(clubIds, dobleVuelta = false) {
  const equipos = clubIds.slice();
  if (equipos.length % 2 !== 0) equipos.push(null);
  const n = equipos.length;
  const mitad = n / 2;
  const jornadas = [];
  const rotacion = equipos.slice(1);

  for (let r = 0; r < n - 1; r++) {
    const lista = [equipos[0], ...rotacion];
    const partidosJornada = [];
    for (let i = 0; i < mitad; i++) {
      const a = lista[i];
      const b = lista[n - 1 - i];
      if (a && b) {
        partidosJornada.push(r % 2 === 0 ? { local: a, visitante: b } : { local: b, visitante: a });
      }
    }
    jornadas.push(partidosJornada);
    rotacion.unshift(rotacion.pop());
  }

  if (dobleVuelta) {
    const vuelta = jornadas.map((j) => j.map((m) => ({ local: m.visitante, visitante: m.local })));
    return [...jornadas, ...vuelta];
  }
  return jornadas;
}

function fasePorCantidad(cantidad) {
  if (cantidad <= 2) return 'FINAL';
  if (cantidad <= 4) return 'SEMIFINAL';
  if (cantidad <= 8) return 'CUARTOS';
  if (cantidad <= 16) return 'OCTAVOS';
  return 'DIECISEISAVOS';
}

function siguienteFaseEliminatoria(faseActual) {
  const mapa = {
    DIECISEISAVOS: 'OCTAVOS',
    OCTAVOS: 'CUARTOS',
    CUARTOS: 'SEMIFINAL',
    SEMIFINAL: 'FINAL',
  };
  return mapa[faseActual] || 'FINAL';
}

function crearPartidosEliminatoria(salaId, compId, temporada, jornadaBase, fase, clubIds, mantenerOrden = false) {
  const lista = mantenerOrden ? clubIds.slice() : clubIds.slice().sort(() => Math.random() - 0.5);
  const partidos = [];
  for (let i = 0; i + 1 < lista.length; i += 2) {
    partidos.push({
      id: uuid(),
      sala_id: salaId,
      competicion_id: compId,
      temporada,
      jornada: jornadaBase,
      fase,
      local_id: lista[i],
      visitante_id: lista[i + 1],
      goles_local: null,
      goles_visitante: null,
      penales_local: null,
      penales_visitante: null,
      jugado: false,
      cronica: [],
    });
  }
  return partidos;
}

function armarLlaveDesdeGrupos(tablasPorGrupo, clasificanPorGrupo) {
  const grupos = Object.keys(tablasPorGrupo).sort();
  if (grupos.length === 2) {
    const gA = tablasPorGrupo[grupos[0]].slice(0, clasificanPorGrupo).map((r) => r.club_id);
    const gB = tablasPorGrupo[grupos[1]].slice(0, clasificanPorGrupo).map((r) => r.club_id);
    const k = Math.min(gA.length, gB.length);
    const pares = [];
    for (let i = 0; i < k; i++) {
      pares.push([gA[i], gB[k - 1 - i]]);
    }
    const izq = [];
    const der = [];
    pares.forEach((par, idx) => {
      if (idx % 2 === 0) izq.push(par[0], par[1]);
      else der.push(par[1], par[0]);
    });
    return [...izq, ...der];
  }

  if (grupos.length === 4) {
    const [A, B, C, D] = grupos.map((g) => tablasPorGrupo[g].slice(0, 2).map((r) => r.club_id));
    if (A.length >= 2 && B.length >= 2 && C.length >= 2 && D.length >= 2) {
      return [A[0], B[1], C[0], D[1], B[0], A[1], D[0], C[1]];
    }
  }

  if (grupos.length === 8) {
    const [A, B, C, D, E, F, G, H] = grupos.map((g) => tablasPorGrupo[g].slice(0, 2).map((r) => r.club_id));
    if ([A, B, C, D, E, F, G, H].every((arr) => arr.length >= 2)) {
      return [
        A[0], B[1], C[0], D[1],
        E[0], F[1], G[0], H[1],
        B[0], A[1], D[0], C[1],
        F[0], E[1], H[0], G[1],
      ];
    }
  }

  const plano = [];
  for (const g of grupos) {
    plano.push(...tablasPorGrupo[g].slice(0, clasificanPorGrupo).map((r) => r.club_id));
  }
  return plano;
}

function construirCalendarioTemporada({ salaId, temporada, competiciones, clubes, participantes }) {
  const partidos = [];
  const clubPorId = new Map(clubes.map((c) => [c.id, c]));

  for (const comp of competiciones) {
    if (comp.codigo_externo === 'MUNDIAL_DE_CLUBES' && !esTemporadaMundial(temporada)) {
      continue;
    }
    const parts = participantes.filter((p) => p.competicion_id === comp.id);
    if (comp.formato === 'LIGA') {
      const ids = parts.map((p) => p.club_id).filter((id) => clubPorId.has(id));
      const rondas = generarRoundRobin(ids, true);
      rondas.forEach((lista, idx) => {
        for (const m of lista) {
          partidos.push({
            id: uuid(),
            sala_id: salaId,
            competicion_id: comp.id,
            temporada,
            jornada: idx + 1,
            fase: 'LIGA',
            local_id: m.local,
            visitante_id: m.visitante,
            goles_local: null,
            goles_visitante: null,
            penales_local: null,
            penales_visitante: null,
            jugado: false,
            cronica: [],
          });
        }
      });
    } else if (comp.formato === 'ELIMINATORIA') {
      const ids = parts.map((p) => p.club_id).filter((id) => clubPorId.has(id));
      const faseInicial = fasePorCantidad(ids.length);
      partidos.push(...crearPartidosEliminatoria(salaId, comp.id, temporada, 2, faseInicial, ids, false));
    } else if (comp.formato === 'GRUPOS_Y_ELIMINATORIA') {
      const gruposMap = new Map();
      for (const p of parts) {
        const g = p.grupo || 'A';
        if (!gruposMap.has(g)) gruposMap.set(g, []);
        gruposMap.get(g).push(p.club_id);
      }
      for (const [grupo, ids] of gruposMap.entries()) {
        const rondas = generarRoundRobin(ids, false);
        rondas.forEach((lista, idx) => {
          for (const m of lista) {
            partidos.push({
              id: uuid(),
              sala_id: salaId,
              competicion_id: comp.id,
              temporada,
              jornada: idx + 1,
              fase: `GRUPO_${grupo}`,
              local_id: m.local,
              visitante_id: m.visitante,
              goles_local: null,
              goles_visitante: null,
              penales_local: null,
              penales_visitante: null,
              jugado: false,
              cronica: [],
            });
          }
        });
      }
    }
  }
  return partidos;
}

// ============================================================================
// CREACIÓN DE SALAS ASÍNCRONAS CON CLUBES HUMANOS ESTÁNDAR + REEMPLAZO EN 2ª DIV
// ============================================================================
async function cargarBaseDatosExterna() {
  const res = await fetch('./base_datos.json', { cache: 'no-store' });
  if (!res.ok) throw new Error('No se pudo cargar base_datos.json');
  return res.json();
}

let catalogoMundialCache = null;
async function cargarCatalogoMundial() {
  if (catalogoMundialCache) return catalogoMundialCache;
  try {
    const res = await fetch('./catalogo_mundial.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('No se pudo cargar catalogo_mundial.json');
    catalogoMundialCache = await res.json();
    state.catalogo = catalogoMundialCache;
    return catalogoMundialCache;
  } catch (err) {
    console.warn('Catálogo mundial no disponible:', err);
    return { paises: [], clubes: [] };
  }
}

function catalogoClubPorCodigo(codigo) {
  if (!codigo) return null;
  const clubes = state.catalogo?.clubes?.length ? state.catalogo.clubes : catalogoMundialCache?.clubes || [];
  return clubes.find((c) => c.codigo === codigo) || null;
}

function obtenerConfigSalaCatalogo() {
  const cfg = state.sala?.config_competiciones && typeof state.sala.config_competiciones === 'object'
    ? state.sala.config_competiciones
    : {};
  return {
    fichados: new Set(Array.isArray(cfg.fichados_catalogo) ? cfg.fichados_catalogo : []),
    vendidos: Array.isArray(cfg.vendidos_catalogo) ? cfg.vendidos_catalogo : [],
  };
}

async function registrarCambioCatalogoSala({ agregarFichadoId = null, quitarVendidoId = null, agregarVendido = null } = {}) {
  if (!state.sala) return;
  const actual = state.sala.config_competiciones && typeof state.sala.config_competiciones === 'object'
    ? { ...state.sala.config_competiciones }
    : {};
  const fichadosSet = new Set(Array.isArray(actual.fichados_catalogo) ? actual.fichados_catalogo : []);
  let vendidosArr = Array.isArray(actual.vendidos_catalogo) ? actual.vendidos_catalogo.slice() : [];

  if (agregarFichadoId) fichadosSet.add(agregarFichadoId);
  if (quitarVendidoId) vendidosArr = vendidosArr.filter((v) => v.id !== quitarVendidoId);
  if (agregarVendido) {
    vendidosArr = [agregarVendido, ...vendidosArr.filter((v) => v.id !== agregarVendido.id)].slice(0, 60);
  }

  actual.fichados_catalogo = Array.from(fichadosSet);
  actual.vendidos_catalogo = vendidosArr;
  state.sala.config_competiciones = actual;
  await db.actualizarPorId('salas', state.sala.id, { config_competiciones: actual });
}

function crearMovimiento(salaId, clubId, temporada, tipo, concepto, monto) {
  return {
    id: uuid(),
    sala_id: salaId,
    club_id: clubId,
    temporada,
    tipo,
    concepto,
    monto: Math.round(monto),
    created_at: new Date().toISOString(),
  };
}

function normalizarEstadioConfig(club) {
  const baseNivel = Math.max(1, Math.min(5, club?.estadio_nivel || 1));
  const raw = club?.estadio_config && typeof club.estadio_config === 'object' ? club.estadio_config : {};
  const cfg = {
    tribunas: Math.max(1, Math.min(5, raw.tribunas || baseNivel)),
    cesped: Math.max(1, Math.min(5, raw.cesped || 1)),
    comercio: Math.max(1, Math.min(5, raw.comercio || 1)),
    obras: Array.isArray(raw.obras) ? raw.obras.map((o) => ({ ...o })) : [],
  };
  if (raw.juveniles && typeof raw.juveniles === 'object') {
    cfg.juveniles = raw.juveniles;
  }
  return cfg;
}

function capacidadEstadioClub(club) {
  const cfg = normalizarEstadioConfig(club);
  return ESTADIO_AREAS.tribunas.niveles[cfg.tribunas - 1]?.capacidad || 8000;
}

function generarOfertasPatrocinio(club, divisionCodigo, temporada) {
  const esPrimera = divisionCodigo === 'LIGA_PROFESIONAL' || divisionCodigo === 'PRIMERA';
  const multDiv = esPrimera ? 1.75 : 1.0;
  const nivelEst = Math.max(1, club?.estadio_nivel || 1);
  const multEst = 1 + (nivelEst - 1) * 0.14;
  const elegidos = SPONSORS_CATALOGO.slice()
    .sort(() => Math.random() - 0.5)
    .slice(0, 3);

  return [
    {
      id: uuid(),
      nombre: elegidos[0].nombre,
      rubro: elegidos[0].rubro,
      perfil: 'Seguro',
      pago_por_partido: Math.round((85000 * multDiv * multEst) / 5000) * 5000,
      objetivo_tipo: 'CLASIFICAR_PLAYOFFS',
      objetivo_texto: esPrimera ? 'Clasificar a Playoffs (Top 8 de Zona)' : 'Clasificar al Reducido (Top 4 de Zona)',
      objetivo_bono: Math.round((750000 * multDiv) / 50000) * 50000,
      temporada,
    },
    {
      id: uuid(),
      nombre: elegidos[1].nombre,
      rubro: elegidos[1].rubro,
      perfil: 'Equilibrado',
      pago_por_partido: Math.round((65000 * multDiv * multEst) / 5000) * 5000,
      objetivo_tipo: esPrimera ? 'CLASIFICAR_COPA' : 'ASCENDER',
      objetivo_texto: esPrimera ? 'Top 4 de Zona o Cuartos de Copa Int.' : 'Ascender a Primera División',
      objetivo_bono: Math.round((1650000 * (esPrimera ? 1.45 : 1.1)) / 50000) * 50000,
      temporada,
    },
    {
      id: uuid(),
      nombre: elegidos[2].nombre,
      rubro: elegidos[2].rubro,
      perfil: 'Ambicioso',
      pago_por_partido: Math.round((45000 * multDiv * multEst) / 5000) * 5000,
      objetivo_tipo: 'CAMPEON',
      objetivo_texto: 'Salir Campeón de Liga o Copa',
      objetivo_bono: Math.round((2600000 * multDiv) / 50000) * 50000,
      temporada,
    },
  ];
}

function normalizarPatrocinio(club, divisionCodigo = 'PRIMERA_NACIONAL', temporada = 1) {
  const raw = club?.patrocinio && typeof club.patrocinio === 'object' ? club.patrocinio : {};
  const activo = raw.activo || null;
  let ofertas = Array.isArray(raw.ofertas) ? raw.ofertas : [];
  if (!activo && ofertas.length === 0) {
    ofertas = generarOfertasPatrocinio(club, divisionCodigo, temporada);
  }
  return { activo, ofertas };
}

function normalizarEntrenadorClub(club) {
  const raw = club?.entrenador && typeof club.entrenador === 'object' ? club.entrenador : null;
  if (raw && raw.nombre) {
    return {
      id: raw.id || null,
      nombre: raw.nombre,
      nacionalidad: raw.nacionalidad || 'Argentina',
      estrellas: Math.max(1, Math.min(5, Number(raw.estrellas || 1))),
      estilo_preferido: ESTILOS_JUEGO[raw.estilo_preferido] ? raw.estilo_preferido : 'EQUILIBRADO',
    };
  }
  return {
    id: null,
    nombre: club?.manager_nombre ? `${club.manager_nombre} (Interino)` : 'DT Interino',
    nacionalidad: 'Argentina',
    estrellas: 1,
    estilo_preferido: ESTILOS_JUEGO[club?.estilo_juego] ? club.estilo_juego : 'EQUILIBRADO',
  };
}

function generarMercadoEntrenadores(salaId) {
  return ENTRENADORES_CATALOGO.map((c) => ({
    id: uuid(),
    sala_id: salaId,
    club_id: null,
    nombre: c.nombre,
    nacionalidad: c.nacionalidad,
    estrellas: c.estrellas,
    estilo_preferido: c.estilo_preferido,
    costo_fichaje: c.costo_fichaje,
    en_mercado: true,
    created_at: new Date().toISOString(),
  }));
}

let asegurandoEntrenadores = false;
async function asegurarMercadoEntrenadoresSala() {
  if (!state.sala || state.entrenadores.length > 0 || asegurandoEntrenadores) return;
  asegurandoEntrenadores = true;
  try {
    const nuevos = generarMercadoEntrenadores(state.sala.id);
    await db.insertar('entrenadores', nuevos);
    state.entrenadores = nuevos;
    if (state.tab === 'mercado' && state.mercadoSubtab === 'entrenadores') {
      renderMercado();
    }
  } finally {
    asegurandoEntrenadores = false;
  }
}

function estrellasTexto(n) {
  const cnt = Math.max(1, Math.min(5, Number(n || 1)));
  return '★'.repeat(cnt) + '☆'.repeat(5 - cnt);
}

function construirClubHumano({ salaId, nombreClub, estadio, apodoHinchada, nombreManager, colorPrimario, colorSecundario, asignarToken = true }) {
  const clubId = uuid();
  const p = colorPrimario || '#10b981';
  const s = colorSecundario || '#ffffff';
  const estCfg = {
    tribunas: 1,
    cesped: 1,
    comercio: 1,
    obras: [],
    juveniles: {
      nivel_ojeadores: 1,
      ultima_busqueda_gratis_temp: 1,
      promesas: generarPromesasJuveniles(1, 3),
    },
  };

  const club = {
    id: clubId,
    sala_id: salaId,
    liga_id: null,
    codigo_externo: 'HUM_' + clubId.slice(0, 6).toUpperCase(),
    nombre: nombreClub.trim() || 'Atlético Fundador',
    estadio: estadio.trim() || 'Estadio Municipal',
    apodo_hinchada: apodoHinchada.trim() || 'La Banda',
    pais: 'Argentina',
    escudo_base64: null,
    colores: {
      camiseta: { primario: p, secundario: s, diseno: 'franjas' },
      pantalon: { primario: '#111827', secundario: s },
      medias: { primario: p, secundario: s },
      arquero: { primario: '#f59e0b', secundario: '#111827' },
    },
    presupuesto: PRESUPUESTO_INICIAL_HUMANO,
    estadio_nivel: ESTADIO_NIVEL_INICIAL,
    estadio_config: estCfg,
    patrocinio: {
      activo: null,
      ofertas: generarOfertasPatrocinio({ estadio_nivel: ESTADIO_NIVEL_INICIAL }, 'PRIMERA_NACIONAL', 1),
    },
    entrenador: {
      id: null,
      nombre: `${nombreManager.trim() || 'DT'} (Inicial)`,
      nacionalidad: 'Argentina',
      estrellas: 1,
      estilo_preferido: 'EQUILIBRADO',
    },
    es_humano: true,
    tactica: '4-4-2',
    estilo_juego: 'EQUILIBRADO',
    moral_hinchada: 65,
    manager_token: asignarToken ? MANAGER_TOKEN : 'amigo_' + clubId.slice(0, 8),
    manager_nombre: nombreManager.trim() || 'DT',
    listo_siguiente_jornada: false,
    created_at: new Date().toISOString(),
  };

  const plantilla = generarPlantillaEstandar18(salaId, clubId);
  return { club, plantilla };
}

async function crearSalaConClubNuevo({ nombreSala, codigoSala, nombreClub, estadio, apodoHinchada, nombreManager, colorPrimario, colorSecundario }) {
  const pack = await cargarBaseDatosExterna();
  const salaId = uuid();
  const codigo =
    codigoSala.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '') ||
    'AFA-' + Math.floor(100 + Math.random() * 900);

  const existente = await db.buscarSalaPorCodigo(codigo);
  if (existente) {
    throw new Error(`Ya existe una sala con el código ${codigo}.`);
  }

  const nuevaSala = {
    id: salaId,
    codigo,
    nombre: nombreSala.trim() || 'Liga Argentina Asíncrona',
    temporada_actual: 1,
    jornada_actual: 1,
    fase_estado: 'LOBBY',
    config_competiciones: {
      pack_version: pack.version,
      nombre_pack: pack.nombre_pack,
      competiciones_meta: Object.fromEntries(
        pack.competiciones.map((c) => [
          c.codigo,
          { clasifican_por_grupo: c.clasifican_por_grupo || 2, division: c.division || null },
        ])
      ),
    },
    created_at: new Date().toISOString(),
  };

  const { club, plantilla } = construirClubHumano({
    salaId,
    nombreClub,
    estadio,
    apodoHinchada,
    nombreManager,
    colorPrimario,
    colorSecundario,
    asignarToken: true,
  });

  await db.insertar('salas', nuevaSala);
  await db.insertar('clubes', club);
  await db.insertar('jugadores', plantilla);

  localStorage.setItem('pcf2001_mi_club_id', club.id);
  localStorage.setItem('pcf2001_sala_id', salaId);
  state.miClubId = club.id;

  await abrirSala(salaId);
  toast(`Sala ${codigo} creada. Inscribe amigos o inicia la liga.`);
}

async function inscribirClubEnSalaLobby({ nombreClub, estadio, apodoHinchada, nombreManager, colorPrimario, colorSecundario, asignarToken = true }) {
  if (!state.sala || state.sala.fase_estado !== 'LOBBY') {
    toast('La sala ya inició la liga.', 'error');
    return;
  }

  const { club, plantilla } = construirClubHumano({
    salaId: state.sala.id,
    nombreClub,
    estadio,
    apodoHinchada,
    nombreManager,
    colorPrimario,
    colorSecundario,
    asignarToken,
  });

  await db.insertar('clubes', club);
  await db.insertar('jugadores', plantilla);

  if (asignarToken) {
    localStorage.setItem('pcf2001_mi_club_id', club.id);
    state.miClubId = club.id;
  }

  await abrirSala(state.sala.id);
  toast(`${club.nombre} inscrito en la sala`);
}

async function iniciarLigaDesdeLobby() {
  if (!state.sala || state.sala.fase_estado !== 'LOBBY') return;
  const [pack, catalogo] = await Promise.all([cargarBaseDatosExterna(), cargarCatalogoMundial()]);
  const salaId = state.sala.id;

  const clubesHumanos = state.clubes.filter((c) => c.es_humano);
  if (clubesHumanos.length === 0) {
    toast('Debe haber al menos 1 club humano inscrito.', 'error');
    return;
  }

  // 1. Identificar los N equipos peor rankeados de Segunda División (Primera Nacional)
  const peoresSegunda = obtenerPeoresSegundaDivision(pack, clubesHumanos.length);
  const reemplazoPorCodigo = new Map();
  peoresSegunda.forEach((rawClub, idx) => {
    reemplazoPorCodigo.set(rawClub.codigo, clubesHumanos[idx]);
  });

  // 2. Crear competiciones (solo ligas y copa de Argentina + copas internacionales vinculadas)
  const competiciones = pack.competiciones.map((c) => {
    const esMundial = c.codigo === 'MUNDIAL_DE_CLUBES';
    const activaEstaTemp = !esMundial || esTemporadaMundial(1);
    return {
      id: uuid(),
      sala_id: salaId,
      codigo_externo: c.codigo,
      nombre: c.nombre,
      pais: c.pais || null,
      tipo: c.tipo,
      formato: c.formato,
      fase_actual: !activaEstaTemp
        ? 'FINALIZADA'
        : c.formato === 'LIGA'
        ? 'REGULAR'
        : c.formato === 'GRUPOS_Y_ELIMINATORIA'
        ? 'GRUPOS'
        : fasePorCantidad(c.clubes_codigos.length),
      campeon_club_id: null,
      orden: c.orden || 1,
      config: {
        clasifican_por_grupo: c.clasifican_por_grupo || 2,
        division: c.division || null,
        cada_cuatro_temporadas: Boolean(c.cada_cuatro_temporadas || esMundial),
      },
    };
  });

  const compPorCodigo = new Map(competiciones.map((c) => [c.codigo_externo, c]));
  const ligaPrimera = compPorCodigo.get('LIGA_PROFESIONAL')?.id || null;
  const ligaSegunda = compPorCodigo.get('PRIMERA_NACIONAL')?.id || null;

  // 3. Asignar liga_id de Segunda División a los clubes humanos y crear clubes CPU argentinos
  const actualizacionesHumanos = clubesHumanos.map((ch) => ({
    id: ch.id,
    liga_id: ligaSegunda,
  }));

  const clubesCPU = [];
  const jugadoresNuevos = [];
  const clubPorCodigoFinal = new Map();

  for (const rawClub of pack.clubes) {
    if (reemplazoPorCodigo.has(rawClub.codigo)) {
      const humano = reemplazoPorCodigo.get(rawClub.codigo);
      clubPorCodigoFinal.set(rawClub.codigo, humano);
      continue;
    }

    const clubId = uuid();
    const ligaId =
      rawClub.division === 'PRIMERA' ? ligaPrimera : rawClub.division === 'SEGUNDA' ? ligaSegunda : null;
    const nivelEst = rawClub.division === 'PRIMERA' ? 2 : 1;
    const ofertasCpu = generarOfertasPatrocinio({ estadio_nivel: nivelEst }, rawClub.division, 1);

    const clubObj = {
      id: clubId,
      sala_id: salaId,
      liga_id: ligaId,
      codigo_externo: rawClub.codigo,
      nombre: rawClub.nombre,
      estadio: rawClub.estadio,
      apodo_hinchada: rawClub.apodo_hinchada,
      pais: rawClub.pais,
      escudo_base64: null,
      colores: rawClub.colores,
      presupuesto: rawClub.presupuesto || 12000000,
      estadio_nivel: nivelEst,
      estadio_config: { tribunas: nivelEst, cesped: nivelEst, comercio: nivelEst, obras: [] },
      patrocinio: { activo: ofertasCpu[0], ofertas: ofertasCpu },
      entrenador: {
        id: null,
        nombre: `DT ${rawClub.nombre.split(' ')[0]}`,
        nacionalidad: rawClub.pais || 'Argentina',
        estrellas: rawClub.division === 'PRIMERA' ? 2 : 1,
        estilo_preferido: 'EQUILIBRADO',
      },
      es_humano: false,
      tactica: '4-4-2',
      estilo_juego: 'EQUILIBRADO',
      moral_hinchada: rawClub.division === 'PRIMERA' ? 68 : 60,
      manager_token: null,
      manager_nombre: null,
      listo_siguiente_jornada: false,
      created_at: new Date().toISOString(),
    };

    clubesCPU.push(clubObj);
    clubPorCodigoFinal.set(rawClub.codigo, clubObj);

    for (const [pIdx, p] of rawClub.plantilla.entries()) {
      const sec = generarAtributosSecundarios({ nombre: p.nombre, posicion: p.posicion, media: p.media, dorsal: p.dorsal || 1 });
      jugadoresNuevos.push({
        id: uuid(),
        sala_id: salaId,
        club_id: clubId,
        nombre: p.nombre,
        posicion: p.posicion,
        edad: p.edad,
        media: p.media,
        potencial: p.potencial,
        valor: calcularValorJugador(p.media, p.edad),
        dorsal: p.dorsal || 1,
        titular: Boolean(p.titular),
        en_mercado: false,
        es_canterano: false,
        retirado: false,
        velocidad: sec.velocidad,
        altura: sec.altura,
        tecnica: sec.tecnica,
        forma: 3 + (Math.random() < 0.3 ? 1 : 0),
        animo: 3 + (Math.random() < 0.25 ? 1 : 0),
        salario: calcularSalarioEsperado(p.media, p.edad),
        anios_contrato: 1 + (pIdx % 4),
        minutos_temporada: 0,
      });
    }
  }

  // 3b. Instanciar clubes extranjeros livianos desde catalogo_mundial.json SOLO para copas internacionales (sin insertar sus jugadores en Supabase)
  const codigosInternacionales = new Set();
  for (const c of pack.competiciones) {
    if (c.tipo === 'COPA_INTERNACIONAL') {
      (c.clubes_codigos || []).forEach((cod) => codigosInternacionales.add(cod));
      if (c.grupos) {
        Object.values(c.grupos).forEach((arr) => arr.forEach((cod) => codigosInternacionales.add(cod)));
      }
    }
  }

  for (const cod of codigosInternacionales) {
    if (clubPorCodigoFinal.has(cod)) continue;
    const catClub = (catalogo.clubes || []).find((c) => c.codigo === cod);
    if (!catClub) continue;
    const ratingCat = catClub.media_general || catClub.ranking || 77;
    const nivelEst = ratingCat >= 84 ? 4 : ratingCat >= 79 ? 3 : 2;
    const clubExtObj = {
      id: uuid(),
      sala_id: salaId,
      liga_id: null,
      codigo_externo: catClub.codigo,
      nombre: catClub.nombre,
      estadio: catClub.estadio,
      apodo_hinchada: catClub.apodo_hinchada || catClub.nombre,
      pais: catClub.pais,
      escudo_base64: null,
      colores: catClub.colores,
      presupuesto: 0,
      estadio_nivel: nivelEst,
      estadio_config: { tribunas: nivelEst, cesped: nivelEst, comercio: nivelEst, obras: [] },
      patrocinio: { activo: null, ofertas: [] },
      entrenador: {
        id: null,
        nombre: catClub.entrenador?.nombre || `DT ${catClub.nombre}`,
        nacionalidad: catClub.entrenador?.nacionalidad || catClub.pais,
        estrellas: catClub.entrenador?.estrellas || 3,
        estilo_preferido: catClub.entrenador?.estilo_preferido || 'EQUILIBRADO',
        rating_catalogo: ratingCat,
      },
      es_humano: false,
      tactica: '4-4-2',
      estilo_juego: catClub.entrenador?.estilo_preferido || 'EQUILIBRADO',
      moral_hinchada: 72,
      manager_token: null,
      manager_nombre: null,
      listo_siguiente_jornada: false,
      created_at: new Date().toISOString(),
    };
    clubesCPU.push(clubExtObj);
    clubPorCodigoFinal.set(catClub.codigo, clubExtObj);
  }

  for (const mkt of pack.mercado_inicial || []) {
    const sec = generarAtributosSecundarios({ nombre: mkt.nombre, posicion: mkt.posicion, media: mkt.media, dorsal: 99 });
    jugadoresNuevos.push({
      id: uuid(),
      sala_id: salaId,
      club_id: null,
      nombre: mkt.nombre,
      posicion: mkt.posicion,
      edad: mkt.edad,
      media: mkt.media,
      potencial: mkt.potencial,
      valor: mkt.valor || calcularValorJugador(mkt.media, mkt.edad),
      dorsal: 99,
      titular: false,
      en_mercado: true,
      es_canterano: false,
      retirado: false,
      velocidad: sec.velocidad,
      altura: sec.altura,
      tecnica: sec.tecnica,
      forma: 3,
      animo: 3,
      salario: calcularSalarioAgenteLibre(mkt.media, mkt.edad),
      anios_contrato: 0,
      minutos_temporada: 0,
    });
  }

  // Sembrar agentes libres variados para nutrir la pestaña 'Jugadores Libres'
  const libresExtraMolde = [
    { pos: 'POR', media: 69, edad: 29, pot: 71 },
    { pos: 'DEF', media: 71, edad: 28, pot: 73 },
    { pos: 'DEF', media: 66, edad: 23, pot: 77 },
    { pos: 'MED', media: 72, edad: 27, pot: 75 },
    { pos: 'MED', media: 68, edad: 22, pot: 79 },
    { pos: 'MED', media: 79, edad: 30, pot: 79 },
    { pos: 'DEL', media: 71, edad: 26, pot: 75 },
    { pos: 'DEL', media: 81, edad: 29, pot: 81 },
  ];
  for (let i = 0; i < libresExtraMolde.length; i++) {
    const m = libresExtraMolde[i];
    const nom = `${NOMBRES_ESTANDAR[(i * 3 + 2) % NOMBRES_ESTANDAR.length]} ${APELLIDOS_ESTANDAR[(i * 5 + 1) % APELLIDOS_ESTANDAR.length]}`;
    const sec = generarAtributosSecundarios({ nombre: nom, posicion: m.pos, media: m.media, dorsal: 80 + i });
    jugadoresNuevos.push({
      id: uuid(),
      sala_id: salaId,
      club_id: null,
      nombre: nom,
      posicion: m.pos,
      edad: m.edad,
      media: m.media,
      potencial: m.pot,
      valor: calcularValorJugador(m.media, m.edad),
      dorsal: 99,
      titular: false,
      en_mercado: true,
      es_canterano: false,
      retirado: false,
      velocidad: sec.velocidad,
      altura: sec.altura,
      tecnica: sec.tecnica,
      forma: 3,
      animo: 3,
      salario: calcularSalarioAgenteLibre(m.media, m.edad),
      anios_contrato: 0,
      minutos_temporada: 0,
    });
  }

  // 4. Armar participantes de todas las competiciones (asegurando presencia humana en Primera Nacional y Copa Argentina si aplica)
  const participantes = [];
  for (const rawComp of pack.competiciones) {
    const compDb = compPorCodigo.get(rawComp.codigo);
    if (!compDb) continue;

    if (rawComp.grupos) {
      for (const [grupo, codigos] of Object.entries(rawComp.grupos)) {
        for (const cod of codigos) {
          const club = clubPorCodigoFinal.get(cod);
          if (!club) continue;
          participantes.push({
            id: uuid(),
            competicion_id: compDb.id,
            club_id: club.id,
            grupo,
            pj: 0,
            pg: 0,
            pe: 0,
            pp: 0,
            gf: 0,
            gc: 0,
            puntos: 0,
            eliminado: false,
          });
        }
      }
    } else {
      // En Copa Argentina, asegurar que los clubes humanos entren reemplazando los últimos cupos de PN si alguno no quedó en el corte
      let codigosComp = (rawComp.clubes_codigos || []).slice();
      if (rawComp.codigo === 'COPA_ARGENTINA') {
        const humanosYaIncluidos = new Set(
          codigosComp
            .map((cod) => clubPorCodigoFinal.get(cod))
            .filter((c) => c && c.es_humano)
            .map((c) => c.id)
        );
        const humanosFaltantes = clubesHumanos.filter((h) => !humanosYaIncluidos.has(h.id));
        const slotsPN = codigosComp.filter((cod) => {
          const club = clubPorCodigoFinal.get(cod);
          return club && !club.es_humano && club.liga_id === ligaSegunda;
        });
        const extraIds = new Set();
        humanosFaltantes.forEach((hum, idx) => {
          const codSacar = slotsPN[slotsPN.length - 1 - idx];
          if (codSacar) {
            codigosComp = codigosComp.filter((c) => c !== codSacar);
            extraIds.add(hum.id);
          }
        });
        for (const idExtra of extraIds) {
          participantes.push({
            id: uuid(),
            competicion_id: compDb.id,
            club_id: idExtra,
            grupo: null,
            pj: 0,
            pg: 0,
            pe: 0,
            pp: 0,
            gf: 0,
            gc: 0,
            puntos: 0,
            eliminado: false,
          });
        }
      }

      for (const cod of codigosComp) {
        const club = clubPorCodigoFinal.get(cod);
        if (!club) continue;
        participantes.push({
          id: uuid(),
          competicion_id: compDb.id,
          club_id: club.id,
          grupo: null,
          pj: 0,
          pg: 0,
          pe: 0,
          pp: 0,
          gf: 0,
          gc: 0,
          puntos: 0,
          eliminado: false,
        });
      }
    }
  }

  const todosClubes = [...clubesHumanos.map((c) => ({ ...c, liga_id: ligaSegunda })), ...clubesCPU];
  const partidos = construirCalendarioTemporada({
    salaId,
    temporada: 1,
    competiciones,
    clubes: todosClubes,
    participantes,
  });

  const entrenadoresIniciales = generarMercadoEntrenadores(salaId);

  await db.insertar('competiciones', competiciones);
  await db.actualizarLote('clubes', actualizacionesHumanos);
  await db.insertar('clubes', clubesCPU);
  await db.insertar('participantes_competicion', participantes);
  await db.insertar('jugadores', jugadoresNuevos);
  await db.insertar('entrenadores', entrenadoresIniciales);
  await db.insertar('partidos', partidos);
  await db.actualizarPorId('salas', salaId, {
    fase_estado: 'EN_CURSO',
    temporada_actual: 1,
    jornada_actual: 1,
  });

  await abrirSala(salaId);
  toast(`¡Liga iniciada! Reemplazados ${peoresSegunda.length} equipos de Primera Nacional.`);
}

async function abrirSala(salaId) {
  const [mundo, catalogo] = await Promise.all([db.cargarMundoCompleto(salaId), cargarCatalogoMundial()]);
  if (!mundo || !mundo.sala) {
    localStorage.removeItem('pcf2001_sala_id');
    state.sala = null;
    renderizarTodo();
    return;
  }

  state.catalogo = catalogo || { paises: [], directores_tecnicos_por_pais: {}, clubes: [] };
  state.sala = mundo.sala;
  state.competiciones = mundo.competiciones;
  state.clubes = mundo.clubes;
  state.participantes = mundo.participantes;
  state.jugadores = mundo.jugadores;
  state.partidos = mundo.partidos;
  state.historial = mundo.historial;
  state.movimientos = mundo.movimientos || [];
  state.entrenadores = mundo.entrenadores || [];
  state.ofertas = mundo.ofertas_fichajes || [];

  const cambioSala = state.chatSalaId !== salaId;
  state.chatSalaId = salaId;
  state.chatMensajes = mundo.chat_liga || [];
  if (cambioSala) {
    state.chatNoLeidos = 0;
    state.chatAbierto = false;
    state.chatDraft = '';
    const drawer = document.getElementById('chat-drawer');
    if (drawer) drawer.classList.add('hidden');
  }

  const clubPorToken = state.clubes.find((c) => c.manager_token === MANAGER_TOKEN);
  if (clubPorToken) {
    state.miClubId = clubPorToken.id;
    localStorage.setItem('pcf2001_mi_club_id', clubPorToken.id);
  } else if (!state.clubes.some((c) => c.id === state.miClubId)) {
    state.miClubId = state.clubes.find((c) => c.es_humano)?.id || state.clubes.find((c) => c.liga_id)?.id || state.clubes[0]?.id || null;
  }

  if (!state.competiciones.some((c) => c.id === state.competicionActivaId)) {
    state.competicionActivaId = state.competiciones[0]?.id || null;
  }

  state.editorDraft = null;
  state.tacticaSeleccionadoId = null;
  localStorage.setItem('pcf2001_sala_id', salaId);
  suscribirRealtimeSala(salaId);
  renderizarTodo();
  if (state.chatAbierto) renderChatDrawer();
}

function suscribirRealtimeSala(salaId) {
  if (!USAR_SUPABASE || !sbClient) return;
  if (state.realtimeChannel) sbClient.removeChannel(state.realtimeChannel);
  state.realtimeChannel = sbClient
    .channel(`sala_${salaId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'salas', filter: `id=eq.${salaId}` }, () => abrirSala(salaId))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'partidos', filter: `sala_id=eq.${salaId}` }, () => abrirSala(salaId))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'clubes', filter: `sala_id=eq.${salaId}` }, () => abrirSala(salaId))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'jugadores', filter: `sala_id=eq.${salaId}` }, () => abrirSala(salaId))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'movimientos_financieros', filter: `sala_id=eq.${salaId}` }, () => abrirSala(salaId))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'entrenadores', filter: `sala_id=eq.${salaId}` }, () => abrirSala(salaId))
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ofertas_fichajes', filter: `sala_id=eq.${salaId}` }, () => abrirSala(salaId))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_liga', filter: `sala_id=eq.${salaId}` }, (payload) => {
      recibirMensajeChatRealtime(payload?.new);
    })
    .subscribe();
}

async function reclamarClub(clubId, nombreManager) {
  await db.actualizarPorId('clubes', clubId, {
    manager_token: MANAGER_TOKEN,
    manager_nombre: nombreManager.trim() || 'DT',
  });
  state.miClubId = clubId;
  localStorage.setItem('pcf2001_mi_club_id', clubId);
  await abrirSala(state.sala.id);
  toast('Club asignado a tu perfil asíncrono');
}

// ============================================================================
// CÁLCULO TÁCTICO, FORMACIONES Y SIMULACIÓN DE PARTIDOS
// ============================================================================
function calcularBalanceLineas(clubId) {
  const club = state.clubes.find((c) => c.id === clubId);
  const formKey = FORMACIONES[club?.tactica] ? club.tactica : '4-4-2';
  const form = FORMACIONES[formKey];
  const estiloKey = ESTILOS_JUEGO[club?.estilo_juego] ? club.estilo_juego : 'EQUILIBRADO';
  const estilo = ESTILOS_JUEGO[estiloKey];

  const plantilla = state.jugadores.filter((j) => j.club_id === clubId && !j.retirado);
  let base = [];
  let ratingFallback = 64;

  if (plantilla.length > 0) {
    const titulares = plantilla.filter((j) => j.titular).slice(0, 11);
    base = titulares.length >= 7 ? titulares : plantilla.slice(0, 11);
  } else if (club) {
    const catClub = catalogoClubPorCodigo(club.codigo_externo);
    const { fichados, vendidos } = obtenerConfigSalaCatalogo();
    ratingFallback = club.entrenador?.rating_catalogo || catClub?.media_general || catClub?.ranking || 76;
    const propiosCat = (catClub?.jugadores || []).filter((p) => !fichados.has(p.id));
    const llegadosCat = vendidos.filter((v) => v.club_codigo === club.codigo_externo);
    base = [...llegadosCat, ...propiosCat].sort((a, b) => b.media - a.media).slice(0, 11);
  }

  const baseNorm = base.map(normalizarAtributosJugador);
  const mediaEfectiva = (j) => j.media + (j.forma - 3) * 1.35 + (j.animo - 3) * 1.1;

  const avgEfectiva = (lista, fallback = ratingFallback) =>
    lista.length > 0 ? lista.reduce((s, j) => s + mediaEfectiva(j), 0) / lista.length : fallback;
  const avgBase = (lista, fallback = ratingFallback) =>
    lista.length > 0 ? lista.reduce((s, j) => s + j.media, 0) / lista.length : fallback;

  const por = avgEfectiva(baseNorm.filter((j) => j.posicion === 'POR'), ratingFallback - 2);
  const def = avgEfectiva(baseNorm.filter((j) => j.posicion === 'DEF'), ratingFallback);
  const med = avgEfectiva(baseNorm.filter((j) => j.posicion === 'MED'), ratingFallback);
  const del = avgEfectiva(baseNorm.filter((j) => j.posicion === 'DEL'), ratingFallback);

  const campo = baseNorm.filter((j) => j.posicion !== 'POR');
  const poolCampo = campo.length > 0 ? campo : baseNorm;
  const avgCampo = (prop, defVal) =>
    poolCampo.length > 0 ? poolCampo.reduce((s, j) => s + (j[prop] ?? defVal), 0) / poolCampo.length : defVal;

  const avgVelocidad = Math.round(avgCampo('velocidad', 72));
  const avgAltura = Math.round(avgCampo('altura', 178));
  const avgTecnica = Math.round(avgCampo('tecnica', 72));

  // Penalización si faltan jugadores en las líneas requeridas por la formación
  const conteo = { POR: 0, DEF: 0, MED: 0, DEL: 0 };
  baseNorm.forEach((j) => {
    conteo[j.posicion] = (conteo[j.posicion] || 0) + 1;
  });
  let desajuste = 0;
  for (const p of ['POR', 'DEF', 'MED', 'DEL']) {
    desajuste += Math.abs((form.cupos[p] || 0) - (conteo[p] || 0));
  }
  const factorQuimica = Math.max(0.84, 1 - desajuste * 0.025);

  const dt = normalizarEntrenadorClub(club);
  const dtInfo = ENTRENADOR_BONOS[dt.estrellas] || ENTRENADOR_BONOS[1];
  const afinidadDt = dt.estilo_preferido === estiloKey ? ESTILO_AFINIDAD_BONO : 0;
  const bonoDtTotal = dtInfo.rendimiento + afinidadDt;

  // Sinergia entre el estilo táctico elegido y los atributos secundarios del XI
  let bonoEstiloAtributo = 0;
  let bonoAtqAtrib = 0;
  let bonoDefAtrib = 0;
  let bonoMedAtrib = 0;
  if (estiloKey === 'CONTRAGOLPE') {
    bonoEstiloAtributo = clampNum((avgVelocidad - 70) * 0.24, -1.8, 5.2);
    bonoAtqAtrib = bonoEstiloAtributo;
    bonoDefAtrib = bonoEstiloAtributo * 0.45;
  } else if (estiloKey === 'JUEGO_DIRECTO') {
    bonoEstiloAtributo = clampNum((avgAltura - 177) * 0.36, -1.8, 5.0);
    bonoAtqAtrib = bonoEstiloAtributo * 0.9;
    bonoDefAtrib = bonoEstiloAtributo * 0.7;
  } else if (estiloKey === 'TOQUE') {
    bonoEstiloAtributo = clampNum((avgTecnica - 70) * 0.25, -1.8, 5.2);
    bonoMedAtrib = bonoEstiloAtributo;
    bonoAtqAtrib = bonoEstiloAtributo * 0.75;
  } else if (estiloKey === 'OFENSIVO') {
    bonoEstiloAtributo = clampNum(((avgVelocidad + avgTecnica) / 2 - 71) * 0.12, -1.0, 2.4);
    bonoAtqAtrib = bonoEstiloAtributo;
  } else if (estiloKey === 'DEFENSIVO') {
    bonoEstiloAtributo = clampNum((avgAltura - 177) * 0.14 + (avgVelocidad - 70) * 0.08, -1.0, 2.4);
    bonoDefAtrib = bonoEstiloAtributo;
  } else {
    bonoEstiloAtributo = clampNum(((avgVelocidad + avgTecnica) / 2 - 71) * 0.08, -0.8, 1.8);
    bonoAtqAtrib = bonoEstiloAtributo * 0.5;
    bonoDefAtrib = bonoEstiloAtributo * 0.5;
    bonoMedAtrib = bonoEstiloAtributo * 0.5;
  }

  const poderAtaque = ((del * 0.65 + med * 0.35) * factorQuimica) * estilo.multAtaque + bonoDtTotal + bonoAtqAtrib;
  const poderDefensa = ((def * 0.6 + por * 0.3 + med * 0.1) * factorQuimica) * estilo.multDefensa + bonoDtTotal + bonoDefAtrib;
  const poderMedio = med * factorQuimica * estilo.multMedio + bonoDtTotal * 0.8 + bonoMedAtrib;
  const mediaXI = avgBase(baseNorm, 64);

  const estCfg = normalizarEstadioConfig(club);
  const moralHinchada = normalizarMoralHinchada(club);

  return {
    formKey,
    estiloKey,
    por: Math.round(por),
    def: Math.round(def),
    med: Math.round(med),
    del: Math.round(del),
    media: mediaXI,
    poderAtaque,
    poderDefensa,
    poderMedio,
    factorQuimica,
    plantilla: baseNorm,
    estadioNivel: club?.estadio_nivel || 1,
    cespedNivel: estCfg.cesped || 1,
    moralHinchada,
    avgVelocidad,
    avgAltura,
    avgTecnica,
    bonoEstiloAtributo,
    entrenador: dt,
    bonoDtTotal,
    afinidadDt,
  };
}

function simularPartidoIndividual(partido) {
  const loc = calcularBalanceLineas(partido.local_id);
  const vis = calcularBalanceLineas(partido.visitante_id);

  const bonusCesped = ESTADIO_AREAS.cesped.niveles[Math.max(0, loc.cespedNivel - 1)]?.bonusLocal || 0.35;
  const bonoHinchada = clampNum(((loc.moralHinchada - 50) / 50) * 2.2, -1.5, 2.2);
  const bonoEstadio = 1.2 + loc.estadioNivel * 0.4 + bonusCesped + bonoHinchada;
  const difLocal = loc.poderAtaque + bonoEstadio - vis.poderDefensa + (loc.poderMedio - vis.poderMedio) * 0.35;
  const difVis = vis.poderAtaque - loc.poderDefensa + (vis.poderMedio - loc.poderMedio) * 0.35;

  const probLocal = Math.max(0.45, Math.min(3.4, 1.25 + difLocal * 0.055));
  const probVis = Math.max(0.4, Math.min(3.2, 1.12 + difVis * 0.055));

  const poisson = (lambda) => {
    const l = Math.exp(-lambda);
    let k = 0;
    let p = 1;
    do {
      k++;
      p *= Math.random();
    } while (p > l && k < 7);
    return k - 1;
  };

  const golesLocal = poisson(probLocal);
  const golesVis = poisson(probVis);

  const esEliminatoria = ['DIECISEISAVOS', 'OCTAVOS', 'CUARTOS', 'SEMIFINAL', 'FINAL'].includes(partido.fase);
  let penalesLocal = null;
  let penalesVis = null;
  if (esEliminatoria && golesLocal === golesVis) {
    penalesLocal = 3 + Math.floor(Math.random() * 3);
    penalesVis = 3 + Math.floor(Math.random() * 3);
    if (penalesLocal === penalesVis) {
      if (Math.random() >= 0.5) penalesLocal++;
      else penalesVis++;
    }
  }

  const elegirGoleador = (lista) => {
    const ofensivos = lista.filter((j) => j.posicion === 'DEL' || j.posicion === 'MED');
    const pool = ofensivos.length > 0 ? ofensivos : lista;
    if (pool.length === 0) return 'Autogol';
    return pool[Math.floor(Math.random() * pool.length)].nombre;
  };

  const elegirAsistente = (lista, goleadorNombre) => {
    if (Math.random() > 0.84) return null;
    const companeros = lista.filter((j) => j.nombre !== goleadorNombre && j.posicion !== 'POR');
    if (companeros.length === 0) return null;
    const ponderados = [];
    for (const c of companeros) {
      const peso = c.posicion === 'MED' ? 3 : c.posicion === 'DEL' ? 2 : 1;
      for (let i = 0; i < peso; i++) ponderados.push(c.nombre);
    }
    return ponderados[Math.floor(Math.random() * ponderados.length)] || null;
  };

  const cronica = [];
  for (let i = 0; i < golesLocal; i++) {
    const jugGol = elegirGoleador(loc.plantilla);
    cronica.push({
      min: 5 + Math.floor(Math.random() * 84),
      lado: 'L',
      jugador: jugGol,
      asistencia: elegirAsistente(loc.plantilla, jugGol),
    });
  }
  for (let i = 0; i < golesVis; i++) {
    const jugGol = elegirGoleador(vis.plantilla);
    cronica.push({
      min: 5 + Math.floor(Math.random() * 84),
      lado: 'V',
      jugador: jugGol,
      asistencia: elegirAsistente(vis.plantilla, jugGol),
    });
  }
  cronica.sort((a, b) => a.min - b.min);

  return {
    ...partido,
    goles_local: golesLocal,
    goles_visitante: golesVis,
    penales_local: penalesLocal,
    penales_visitante: penalesVis,
    jugado: true,
    cronica,
  };
}

function ganadorPartido(p) {
  if (p.goles_local > p.goles_visitante) return p.local_id;
  if (p.goles_visitante > p.goles_local) return p.visitante_id;
  if ((p.penales_local ?? 0) > (p.penales_visitante ?? 0)) return p.local_id;
  return p.visitante_id;
}

function perdedorPartido(p) {
  return ganadorPartido(p) === p.local_id ? p.visitante_id : p.local_id;
}

function ordenarTabla(filas) {
  return filas.slice().sort((a, b) => {
    if (b.puntos !== a.puntos) return b.puntos - a.puntos;
    const dgB = b.gf - b.gc;
    const dgA = a.gf - a.gc;
    if (dgB !== dgA) return dgB - dgA;
    return b.gf - a.gf;
  });
}

function clasificanPorGrupoComp(comp, sala) {
  if (comp.config?.clasifican_por_grupo) return comp.config.clasifican_por_grupo;
  const meta = sala?.config_competiciones?.competiciones_meta?.[comp.codigo_externo];
  if (meta?.clasifican_por_grupo) return meta.clasifican_por_grupo;
  if (comp.codigo_externo === 'LIGA_PROFESIONAL') return 8;
  if (comp.codigo_externo === 'PRIMERA_NACIONAL') return 4;
  return 2;
}

async function simularPartidosLote(partidosASimular, recargarUI = true) {
  if (!state.sala || partidosASimular.length === 0) return;

  const actualizadosPartidos = partidosASimular.map(simularPartidoIndividual);
  const compMap = new Map(state.competiciones.map((c) => [c.id, c]));
  const partMap = new Map(state.participantes.map((p) => [`${p.competicion_id}_${p.club_id}`, { ...p }]));
  const clubMap = new Map(state.clubes.map((c) => [c.id, { ...c }]));
  const deltasPresupuesto = new Map();
  const nuevosMovimientos = [];
  const obrasCompletadasMiClub = [];
  const premiosMiClub = [];

  const sumarCaja = (clubId, monto, tipo, concepto) => {
    if (!clubId || !monto) return;
    deltasPresupuesto.set(clubId, (deltasPresupuesto.get(clubId) || 0) + monto);
    const club = clubMap.get(clubId);
    if (club && (club.es_humano || club.id === state.miClubId)) {
      nuevosMovimientos.push(
        crearMovimiento(state.sala.id, clubId, state.sala.temporada_actual, tipo, concepto, monto)
      );
    }
  };

  const deltasMoral = new Map();
  const resultadoPorClub = new Map();
  const partidosPorClubCount = new Map();

  for (const m of actualizadosPartidos) {
    const comp = compMap.get(m.competicion_id);
    const locClub = clubMap.get(m.local_id);
    const visClub = clubMap.get(m.visitante_id);

    if (m.local_id) {
      partidosPorClubCount.set(m.local_id, (partidosPorClubCount.get(m.local_id) || 0) + 1);
      const dif = m.goles_local - m.goles_visitante;
      const g = dif > 0 ? 'G' : dif < 0 ? 'P' : 'E';
      resultadoPorClub.set(m.local_id, g);
      const dm = dif >= 2 ? 6 : dif > 0 ? 4 : dif === 0 ? -1 : dif <= -2 ? -8 : -5;
      deltasMoral.set(m.local_id, (deltasMoral.get(m.local_id) || 0) + dm);
    }
    if (m.visitante_id) {
      partidosPorClubCount.set(m.visitante_id, (partidosPorClubCount.get(m.visitante_id) || 0) + 1);
      const dif = m.goles_visitante - m.goles_local;
      const g = dif > 0 ? 'G' : dif < 0 ? 'P' : 'E';
      resultadoPorClub.set(m.visitante_id, g);
      const dm = dif > 0 ? 6 : dif === 0 ? 2 : -4;
      deltasMoral.set(m.visitante_id, (deltasMoral.get(m.visitante_id) || 0) + dm);
    }

    // 1. Taquilla, comercio del estadio y pago fijo por partido de patrocinador (solo clubes de Argentina / humanos)
    if (locClub && (locClub.pais === 'Argentina' || locClub.es_humano)) {
      const estCfg = normalizarEstadioConfig(locClub);
      const cap = ESTADIO_AREAS.tribunas.niveles[estCfg.tribunas - 1]?.capacidad || 8000;
      const comercio = ESTADIO_AREAS.comercio.niveles[estCfg.comercio - 1]?.ingresoLocal || 45000;
      const esPrimera = comp?.codigo_externo === 'LIGA_PROFESIONAL' || comp?.tipo === 'COPA_INTERNACIONAL';
      const moralAct = normalizarMoralHinchada(locClub);
      const ocupacion = clampNum(0.58 + estCfg.cesped * 0.05 + (locClub.es_humano ? 0.08 : 0) + (moralAct - 50) * 0.0028, 0.38, 0.98);
      const precioEntrada = esPrimera ? 16 : 11;
      const taquilla = Math.round((cap * ocupacion * precioEntrada) / 5000) * 5000;
      sumarCaja(
        locClub.id,
        taquilla + comercio,
        'TAQUILLA_ESTADIO',
        `Taquilla y comercios vs ${visClub?.nombre || 'Rival'} (${comp?.nombre || 'Torneo'})`
      );
    }

    for (const cItem of [locClub, visClub]) {
      if (!cItem || (cItem.pais !== 'Argentina' && !cItem.es_humano)) continue;
      const pat = cItem.patrocinio?.activo;
      if (pat && pat.pago_por_partido > 0) {
        sumarCaja(
          cItem.id,
          pat.pago_por_partido,
          'PATROCINIO_PARTIDO',
          `Sponsor ${pat.nombre} · Partido ${comp?.nombre || ''}`
        );
      }
    }

    if (!comp) continue;
    const cuentaTabla = comp.formato === 'LIGA' || (comp.formato === 'GRUPOS_Y_ELIMINATORIA' && m.fase.startsWith('GRUPO_'));
    if (!cuentaTabla) continue;

    const loc = partMap.get(`${comp.id}_${m.local_id}`);
    const vis = partMap.get(`${comp.id}_${m.visitante_id}`);
    if (loc && vis) {
      loc.pj += 1;
      vis.pj += 1;
      loc.gf += m.goles_local;
      loc.gc += m.goles_visitante;
      vis.gf += m.goles_visitante;
      vis.gc += m.goles_local;
      if (m.goles_local > m.goles_visitante) {
        loc.pg += 1;
        loc.puntos += 3;
        vis.pp += 1;
      } else if (m.goles_visitante > m.goles_local) {
        vis.pg += 1;
        vis.puntos += 3;
        loc.pp += 1;
      } else {
        loc.pe += 1;
        vis.pe += 1;
        loc.puntos += 1;
        vis.puntos += 1;
      }
    }
  }

  // Nómina salarial proporcional por partido jugado (impacta el mayor sueldo de agentes libres)
  for (const [cid, countPartidos] of partidosPorClubCount.entries()) {
    const club = clubMap.get(cid);
    if (!club || (!club.es_humano && club.pais !== 'Argentina')) continue;
    const masaSalarial = state.jugadores
      .filter((p) => p.club_id === cid && !p.retirado)
      .reduce((s, p) => s + normalizarAtributosJugador(p).salario, 0);
    const gastoFecha = Math.round((masaSalarial * 0.14 * countPartidos) / 1000) * 1000;
    if (gastoFecha > 0) {
      sumarCaja(cid, -gastoFecha, 'SALARIOS_PLANTILLA', `Nómina salarial (${countPartidos} fecha/s)`);
    }
  }

  // 2. Avance de obras del estadio y actualización de Moral de la Hinchada
  const clubesActualizados = [];
  for (const club of clubMap.values()) {
    if (club.pais !== 'Argentina' && !club.es_humano) continue;
    const estCfg = normalizarEstadioConfig(club);
    let cambioObra = false;
    let bonusMoralObra = 0;
    const obrasRestantes = [];

    for (const obra of estCfg.obras) {
      const rem = (obra.jornadas_restantes || 1) - 1;
      if (rem <= 0) {
        estCfg[obra.area] = obra.nivel_destino;
        cambioObra = true;
        bonusMoralObra += 5;
        if (club.id === state.miClubId) {
          obrasCompletadasMiClub.push(`${ESTADIO_AREAS[obra.area]?.nombre || obra.area} Nv.${obra.nivel_destino}`);
        }
      } else {
        obrasRestantes.push({ ...obra, jornadas_restantes: rem });
        cambioObra = true;
      }
    }

    const delta = deltasPresupuesto.get(club.id) || 0;
    const deltaMoral = (deltasMoral.get(club.id) || 0) + bonusMoralObra;
    const moralAnterior = normalizarMoralHinchada(club);
    const moralNueva = clampNum(moralAnterior + deltaMoral, 15, 100);

    if (cambioObra || delta !== 0 || moralNueva !== moralAnterior) {
      estCfg.obras = obrasRestantes;
      const nuevoNivel = Math.max(1, Math.min(5, Math.round((estCfg.tribunas + estCfg.cesped + estCfg.comercio) / 3)));
      clubesActualizados.push({
        id: club.id,
        presupuesto: Math.max(0, (club.presupuesto || 0) + delta),
        estadio_config: estCfg,
        estadio_nivel: nuevoNivel,
        moral_hinchada: moralNueva,
      });
    }
  }

  // 2b. Actualización de Forma Física, Estado de Ánimo y Minutos Jugados tras la fecha
  const jugadoresEstadoUpdates = [];
  for (const jRaw of state.jugadores) {
    if (!jRaw.club_id || jRaw.retirado) continue;
    const resClub = resultadoPorClub.get(jRaw.club_id);
    if (!resClub) continue;

    const j = normalizarAtributosJugador(jRaw);
    const clubDueno = clubMap.get(j.club_id);
    const cobraPoco = j.salario < j.salarioEsperado * 0.85 || ((clubDueno?.presupuesto || 0) < 350000 && j.media >= 68);
    const countP = partidosPorClubCount.get(j.club_id) || 1;

    let nuevaForma = j.forma;
    let nuevoAnimo = j.animo;
    let minutosGanados = 0;

    if (j.titular) {
      minutosGanados = 90 * countP;
      if (resClub === 'G' && Math.random() < 0.42) nuevaForma++;
      else if (j.edad >= 31 && Math.random() < 0.34) nuevaForma--;
      else if (resClub === 'P' && Math.random() < 0.28) nuevaForma--;

      if (cobraPoco && Math.random() < 0.34) nuevoAnimo--;
      else if (resClub === 'G' && !cobraPoco && Math.random() < 0.42) nuevoAnimo++;
      else if (resClub === 'P' && Math.random() < 0.2) nuevoAnimo--;
    } else {
      // Suplentes recuperan forma física, suman minutos ocasionales y pierden ánimo si no juegan o cobran poco
      if (Math.random() < 0.42) minutosGanados = 20 * countP;
      if (j.forma < 4 && Math.random() < 0.55) nuevaForma++;
      if (j.media >= 63 && Math.random() < 0.42) nuevoAnimo--;
      else if (cobraPoco && Math.random() < 0.32) nuevoAnimo--;
    }

    nuevaForma = clampNum(nuevaForma, 1, 5);
    nuevoAnimo = clampNum(nuevoAnimo, 1, 5);
    const nuevosMinutos = j.minutos_temporada + minutosGanados;

    if (nuevaForma !== jRaw.forma || nuevoAnimo !== jRaw.animo || minutosGanados > 0) {
      jugadoresEstadoUpdates.push({
        id: j.id,
        forma: nuevaForma,
        animo: nuevoAnimo,
        minutos_temporada: nuevosMinutos,
      });
    }
  }

  await db.actualizarLote('partidos', actualizadosPartidos);
  await db.actualizarLote('participantes_competicion', Array.from(partMap.values()));
  if (clubesActualizados.length > 0) await db.actualizarLote('clubes', clubesActualizados);
  if (jugadoresEstadoUpdates.length > 0) await db.actualizarLote('jugadores', jugadoresEstadoUpdates);

  const mundo = await db.cargarMundoCompleto(state.sala.id);
  const clubPostMap = new Map(mundo.clubes.map((c) => [c.id, c]));
  const nuevasCompeticiones = [];
  const nuevosPartidos = [];
  const premiosCopaDeltas = new Map();

  const otorgarPremioCopa = (clubIds, monto, concepto) => {
    if (!monto || !clubIds || clubIds.length === 0) return;
    for (const cid of clubIds) {
      if (!cid) continue;
      premiosCopaDeltas.set(cid, (premiosCopaDeltas.get(cid) || 0) + monto);
      const cObj = clubPostMap.get(cid);
      if (cObj && (cObj.es_humano || cObj.id === state.miClubId)) {
        nuevosMovimientos.push(
          crearMovimiento(mundo.sala.id, cid, mundo.sala.temporada_actual, 'PREMIO_COPA', concepto, monto)
        );
        if (cid === state.miClubId) premiosMiClub.push(`${concepto}: ${formatoDinero(monto)}`);
      }
    }
  };

  for (const comp of mundo.competiciones) {
    if (comp.codigo_externo === 'MUNDIAL_DE_CLUBES' && !esTemporadaMundial(mundo.sala.temporada_actual)) {
      continue;
    }
    const partidosComp = mundo.partidos.filter(
      (p) => p.competicion_id === comp.id && p.temporada === mundo.sala.temporada_actual
    );
    const pendientes = partidosComp.filter((p) => !p.jugado);
    if (pendientes.length > 0 || comp.fase_actual === 'FINALIZADA') continue;

    const tablaPremios = PREMIOS_COPA_CONFIG[comp.codigo_externo] || {};

    if (comp.formato === 'LIGA') {
      const tabla = ordenarTabla(mundo.participantes.filter((p) => p.competicion_id === comp.id));
      nuevasCompeticiones.push({
        id: comp.id,
        fase_actual: 'FINALIZADA',
        campeon_club_id: tabla[0]?.club_id || null,
      });
    } else if (comp.formato === 'ELIMINATORIA') {
      const ultimaFase = comp.fase_actual;
      const deFase = partidosComp.filter((p) => p.fase === ultimaFase);
      const ganadores = deFase.map(ganadorPartido);
      if (ultimaFase === 'FINAL' || ganadores.length <= 1) {
        const campId = ganadores[0] || null;
        if (campId && tablaPremios.CAMPEON) {
          otorgarPremioCopa([campId], tablaPremios.CAMPEON, `Campeón ${comp.nombre}`);
        }
        nuevasCompeticiones.push({
          id: comp.id,
          fase_actual: 'FINALIZADA',
          campeon_club_id: campId,
        });
      } else {
        const sigFase = siguienteFaseEliminatoria(ultimaFase);
        if (tablaPremios[sigFase]) {
          otorgarPremioCopa(ganadores, tablaPremios[sigFase], `Clasificación a ${sigFase} · ${comp.nombre}`);
        }
        const maxJ = Math.max(...partidosComp.map((p) => p.jornada), mundo.sala.jornada_actual);
        nuevosPartidos.push(
          ...crearPartidosEliminatoria(
            mundo.sala.id,
            comp.id,
            mundo.sala.temporada_actual,
            maxJ + 1,
            sigFase,
            ganadores,
            true
          )
        );
        nuevasCompeticiones.push({ id: comp.id, fase_actual: sigFase });
      }
    } else if (comp.formato === 'GRUPOS_Y_ELIMINATORIA') {
      if (comp.fase_actual === 'GRUPOS') {
        const partsComp = mundo.participantes.filter((p) => p.competicion_id === comp.id);
        const tablasPorGrupo = {};
        for (const p of partsComp) {
          const g = p.grupo || 'A';
          if (!tablasPorGrupo[g]) tablasPorGrupo[g] = [];
          tablasPorGrupo[g].push(p);
        }
        for (const g of Object.keys(tablasPorGrupo)) {
          tablasPorGrupo[g] = ordenarTabla(tablasPorGrupo[g]);
        }

        const cupo = clasificanPorGrupoComp(comp, mundo.sala);
        const clasificados = armarLlaveDesdeGrupos(tablasPorGrupo, cupo);
        const faseSig = fasePorCantidad(clasificados.length);
        const maxJ = Math.max(...partidosComp.map((p) => p.jornada), 3);

        if (clasificados.length >= 2) {
          if (tablaPremios[faseSig]) {
            otorgarPremioCopa(clasificados, tablaPremios[faseSig], `Clasificación a ${faseSig} · ${comp.nombre}`);
          }
          nuevosPartidos.push(
            ...crearPartidosEliminatoria(
              mundo.sala.id,
              comp.id,
              mundo.sala.temporada_actual,
              maxJ + 1,
              faseSig,
              clasificados,
              true
            )
          );
          nuevasCompeticiones.push({ id: comp.id, fase_actual: faseSig });
        } else {
          nuevasCompeticiones.push({
            id: comp.id,
            fase_actual: 'FINALIZADA',
            campeon_club_id: clasificados[0] || null,
          });
        }
      } else if (comp.fase_actual === 'FINAL') {
        const finalMatch = partidosComp.find((p) => p.fase === 'FINAL');
        const campId = finalMatch ? ganadorPartido(finalMatch) : null;
        if (campId && tablaPremios.CAMPEON) {
          otorgarPremioCopa([campId], tablaPremios.CAMPEON, `Campeón ${comp.nombre}`);
        }
        nuevasCompeticiones.push({
          id: comp.id,
          fase_actual: 'FINALIZADA',
          campeon_club_id: campId,
        });
      } else {
        const deFase = partidosComp.filter((p) => p.fase === comp.fase_actual);
        const ganadores = deFase.map(ganadorPartido);
        const sigFase = ganadores.length <= 2 ? 'FINAL' : siguienteFaseEliminatoria(comp.fase_actual);
        if (tablaPremios[sigFase]) {
          otorgarPremioCopa(ganadores, tablaPremios[sigFase], `Clasificación a ${sigFase} · ${comp.nombre}`);
        }
        const maxJ = Math.max(...partidosComp.map((p) => p.jornada), mundo.sala.jornada_actual);
        nuevosPartidos.push(
          ...crearPartidosEliminatoria(
            mundo.sala.id,
            comp.id,
            mundo.sala.temporada_actual,
            maxJ + 1,
            sigFase,
            ganadores,
            true
          )
        );
        nuevasCompeticiones.push({ id: comp.id, fase_actual: sigFase });
      }
    }
  }

  if (premiosCopaDeltas.size > 0) {
    const updatesPremio = [];
    for (const [cid, premio] of premiosCopaDeltas.entries()) {
      const cObj = clubPostMap.get(cid);
      if (cObj) {
        updatesPremio.push({ id: cid, presupuesto: (cObj.presupuesto || 0) + premio });
      }
    }
    if (updatesPremio.length > 0) await db.actualizarLote('clubes', updatesPremio);
  }

  if (nuevosMovimientos.length > 0) await db.insertar('movimientos_financieros', nuevosMovimientos);
  if (nuevosPartidos.length > 0) await db.insertar('partidos', nuevosPartidos);
  if (nuevasCompeticiones.length > 0) await db.actualizarLote('competiciones', nuevasCompeticiones);

  const mundoPost = await db.cargarMundoCompleto(state.sala.id);
  const partidosPendientesTotales = mundoPost.partidos.filter(
    (p) => p.temporada === mundoPost.sala.temporada_actual && !p.jugado
  );

  if (partidosPendientesTotales.length === 0) {
    await db.actualizarPorId('salas', mundoPost.sala.id, { fase_estado: 'FIN_TEMPORADA' });
  } else {
    const siguienteJornada = Math.min(...partidosPendientesTotales.map((p) => p.jornada));
    await db.actualizarPorId('salas', mundoPost.sala.id, {
      jornada_actual: siguienteJornada,
      fase_estado: 'EN_CURSO',
    });
  }

  if (recargarUI) {
    await abrirSala(state.sala.id);
    if (obrasCompletadasMiClub.length > 0) {
      toast(`Obra finalizada en estadio: ${obrasCompletadasMiClub.join(', ')}`);
    }
    if (premiosMiClub.length > 0) {
      toast(`Premio ganado: ${premiosMiClub[0]}`);
    }
  } else {
    const refrescado = await db.cargarMundoCompleto(state.sala.id);
    state.sala = refrescado.sala;
    state.competiciones = refrescado.competiciones;
    state.clubes = refrescado.clubes;
    state.participantes = refrescado.participantes;
    state.jugadores = refrescado.jugadores;
    state.partidos = refrescado.partidos;
    state.movimientos = refrescado.movimientos || [];
  }
}

async function jugarProximaJornada() {
  if (!state.sala) return;
  const pendientes = state.partidos.filter((p) => p.temporada === state.sala.temporada_actual && !p.jugado);
  if (pendientes.length === 0) {
    toast('Todos los partidos de la temporada ya finalizaron.');
    return;
  }
  const minJ = Math.min(...pendientes.map((p) => p.jornada));
  const deJornada = pendientes.filter((p) => p.jornada === minJ);
  await simularPartidosLote(deJornada, true);
  toast(`Jornada ${minJ} simulada (${deJornada.length} partidos)`);
}

async function simularTemporadaCompleta() {
  if (!state.sala) return;
  let pasos = 0;
  while (pasos < 40) {
    const pendientes = state.partidos.filter((p) => p.temporada === state.sala.temporada_actual && !p.jugado);
    if (pendientes.length === 0) break;
    const minJ = Math.min(...pendientes.map((p) => p.jornada));
    await simularPartidosLote(pendientes.filter((p) => p.jornada === minJ), false);
    pasos++;
  }
  await abrirSala(state.sala.id);
  toast('Temporada completada. Ya puedes avanzar de temporada.');
}

// ============================================================================
// SISTEMA DE TEMPORADAS, ASCENSOS/DESCENSOS, ENVEJECIMIENTO Y CANTERANOS
// ============================================================================
function generarCanterano(salaId, clubId, posicion, dorsal) {
  const edad = 16 + Math.floor(Math.random() * 3);
  const media = 59 + Math.floor(Math.random() * 11);
  const potencial = Math.min(94, media + 12 + Math.floor(Math.random() * 14));
  const nombre = `${NOMBRES_ESTANDAR[Math.floor(Math.random() * NOMBRES_ESTANDAR.length)]} ${
    APELLIDOS_ESTANDAR[Math.floor(Math.random() * APELLIDOS_ESTANDAR.length)]
  }`;
  const sec = generarAtributosSecundarios({ nombre, posicion, media, dorsal });
  return {
    id: uuid(),
    sala_id: salaId,
    club_id: clubId,
    nombre,
    posicion,
    edad,
    media,
    potencial,
    valor: calcularValorJugador(media, edad),
    dorsal,
    titular: false,
    en_mercado: false,
    es_canterano: true,
    retirado: false,
    velocidad: sec.velocidad,
    altura: sec.altura,
    tecnica: sec.tecnica,
    forma: 4,
    animo: 4,
    salario: calcularSalarioEsperado(media, edad),
    anios_contrato: 3,
    minutos_temporada: 0,
  };
}

function abrirModalRenovacionesFinTemporada() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  const renderLista = () => {
    const porVencer = state.jugadores
      .filter((j) => j.club_id === club.id && !j.retirado)
      .map(normalizarAtributosJugador)
      .filter((j) => j.anios_contrato <= 1)
      .sort((a, b) => b.media - a.media);

    const html = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p class="text-xs text-amber-400 font-semibold">Cierre de Temporada ${state.sala.temporada_actual}</p>
            <h3 class="font-display text-2xl font-bold text-white">Contratos por Vencer</h3>
          </div>
          <button id="cerrar-modal-ren-fin" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
        </div>

        <p class="text-xs text-slate-300">
          Los jugadores que no renueven antes de cambiar de temporada quedarán con <strong class="text-white">0 años de contrato</strong> y pasarán a ser <strong class="text-emerald-400">Agentes Libres</strong>. Caja: <strong class="font-mono text-emerald-400 tabular-nums">${formatoDinero(club.presupuesto)}</strong>
        </p>

        ${
          porVencer.length === 0
            ? `<div class="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-300">
                ¡Todos los contratos de tu plantel tienen más de 1 año vigente!
              </div>`
            : `<div class="space-y-2 max-h-[46vh] overflow-y-auto pr-1">
                ${porVencer
                  .map((j) => {
                    const nuevoSal = Math.max(j.salario, j.salarioEsperado);
                    const prima = Math.max(25000, Math.round((nuevoSal * 2) / 5000) * 5000);
                    return `
                      <div class="p-3 rounded-xl bg-panel/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div class="min-w-0">
                          <p class="text-sm font-semibold text-white truncate">${esc(j.nombre)} <span class="font-mono text-emerald-400">(${j.media})</span></p>
                          <p class="text-xs text-slate-400 tabular-nums">${j.posicion} · ${j.edad}a · Sueldo ${formatoDinero(nuevoSal)}/fecha · Prima ${formatoDinero(prima)}</p>
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          <button data-ren-id="${esc(j.id)}" data-ren-anios="2" class="btn-ren-rapido min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                            +2 años
                          </button>
                          <button data-ren-id="${esc(j.id)}" data-ren-anios="3" class="btn-ren-rapido min-h-[40px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                            +3 años
                          </button>
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>`
        }

        <div class="flex flex-col sm:flex-row gap-2 pt-1">
          <button id="btn-cancel-ren-fin" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-xs font-medium">Volver</button>
          <button id="btn-confirm-avanzar-fin" class="flex-1 min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm">
            ${porVencer.length > 0 ? `Avanzar (Liberar ${porVencer.length} rest.)` : 'Confirmar y Avanzar Temporada'}
          </button>
        </div>
      </div>
    `;

    abrirModal(html);
    document.getElementById('cerrar-modal-ren-fin').onclick = cerrarModal;
    document.getElementById('btn-cancel-ren-fin').onclick = cerrarModal;

    document.querySelectorAll('.btn-ren-rapido').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        await renovarContratoJugador(b.dataset.renId, {
          anios: Number(b.dataset.renAnios || 2),
          recargar: false,
        });
        const clubAct = state.clubes.find((c) => c.id === club.id);
        if (clubAct) club.presupuesto = clubAct.presupuesto;
        renderLista();
      };
    });

    document.getElementById('btn-confirm-avanzar-fin').onclick = async (e) => {
      const btn = e.currentTarget;
      btn.disabled = true;
      btn.textContent = 'Avanzando temporada...';
      cerrarModal();
      await avanzarTemporada(true);
    };
  };

  renderLista();
}

async function avanzarTemporada(confirmadoContratos = false) {
  if (!state.sala) return;
  const pendientes = state.partidos.filter((p) => p.temporada === state.sala.temporada_actual && !p.jugado);
  if (pendientes.length > 0) {
    toast('Aún quedan partidos pendientes en la temporada actual.', 'error');
    return;
  }

  const miClubObj = state.clubes.find((c) => c.id === state.miClubId);
  if (!confirmadoContratos && miClubObj) {
    const porVencer = state.jugadores
      .filter((j) => j.club_id === miClubObj.id && !j.retirado)
      .map(normalizarAtributosJugador)
      .filter((j) => j.anios_contrato <= 1);
    if (porVencer.length > 0) {
      abrirModalRenovacionesFinTemporada();
      return;
    }
  }

  const temporadaCerrada = state.sala.temporada_actual;
  const nuevaTemporada = temporadaCerrada + 1;

  const compPrimera = state.competiciones.find((c) => c.codigo_externo === 'LIGA_PROFESIONAL');
  const compSegunda = state.competiciones.find((c) => c.codigo_externo === 'PRIMERA_NACIONAL');

  // Calcular rendimiento liguero de cada club antes de reiniciar las tablas
  const rendimientoPorClub = new Map();
  for (const part of state.participantes) {
    if (part.competicion_id !== compPrimera?.id && part.competicion_id !== compSegunda?.id) continue;
    const pj = Number(part.pj || 0);
    const pct = pj > 0 ? Number(part.puntos || 0) / (pj * 3) : 0.45;
    rendimientoPorClub.set(part.club_id, {
      pj,
      puntos: Number(part.puntos || 0),
      pct,
    });
  }

  const campeonesSet = new Set(state.competiciones.map((c) => c.campeon_club_id).filter(Boolean));
  const ascendidosPreSet = new Set();
  const descendidosPreSet = new Set();
  if (compPrimera && compSegunda) {
    const pPrimA = ordenarTabla(state.participantes.filter((p) => p.competicion_id === compPrimera.id && p.grupo === 'A'));
    const pPrimB = ordenarTabla(state.participantes.filter((p) => p.competicion_id === compPrimera.id && p.grupo === 'B'));
    const pSegA = ordenarTabla(state.participantes.filter((p) => p.competicion_id === compSegunda.id && p.grupo === 'A'));
    const pSegB = ordenarTabla(state.participantes.filter((p) => p.competicion_id === compSegunda.id && p.grupo === 'B'));
    if (pPrimA[pPrimA.length - 1]) descendidosPreSet.add(pPrimA[pPrimA.length - 1].club_id);
    if (pPrimB[pPrimB.length - 1]) descendidosPreSet.add(pPrimB[pPrimB.length - 1].club_id);
    const finalPNPre = state.partidos.find(
      (m) => m.competicion_id === compSegunda.id && m.temporada === temporadaCerrada && m.fase === 'FINAL' && m.jugado
    );
    if (finalPNPre) {
      ascendidosPreSet.add(ganadorPartido(finalPNPre));
      ascendidosPreSet.add(perdedorPartido(finalPNPre));
    } else {
      if (pSegA[0]) ascendidosPreSet.add(pSegA[0].club_id);
      if (pSegB[0]) ascendidosPreSet.add(pSegB[0].club_id);
    }
  }

  const jugadoresActualizados = [];
  const retiradosLog = [];
  const liberadosLog = [];
  const progresionDestacada = [];
  const canteranosGenerados = [];

  const conteoPorClub = new Map();
  const estrellasDtPorClub = new Map();
  const clubEsHumanoMap = new Map();
  for (const club of state.clubes) {
    estrellasDtPorClub.set(club.id, normalizarEntrenadorClub(club).estrellas);
    clubEsHumanoMap.set(club.id, Boolean(club.es_humano));
  }
  for (const j of state.jugadores) {
    if (j.club_id) conteoPorClub.set(j.club_id, (conteoPorClub.get(j.club_id) || 0) + 1);
  }

  for (const jRaw of state.jugadores) {
    const j = normalizarAtributosJugador(jRaw);
    const nuevaEdad = j.edad + 1;
    const minutos = j.minutos_temporada || 0;
    const rendClub = j.club_id ? rendimientoPorClub.get(j.club_id)?.pct ?? 0.48 : 0.45;
    const clubGanoAlgo = j.club_id && (campeonesSet.has(j.club_id) || ascendidosPreSet.has(j.club_id));
    let delta = 0;

    if (nuevaEdad <= 21) {
      delta = minutos >= 900 ? 2 : 1;
      if (minutos >= 1600) delta += 1;
      if (rendClub >= 0.58 || clubGanoAlgo) delta += 1;
      else if (j.club_id && minutos < 250) delta = Math.min(1, delta);
    } else if (nuevaEdad <= 25) {
      delta = minutos >= 900 ? 1 : 0;
      if (minutos >= 1500 && rendClub >= 0.55) delta += 1;
    } else if (nuevaEdad <= 29) {
      delta = j.media < j.potencial && minutos >= 1300 && (rendClub >= 0.54 || Math.random() < 0.45) ? 1 : 0;
    } else if (nuevaEdad <= 32) {
      delta = minutos >= 1500 && rendClub >= 0.5 ? 0 : Math.random() < 0.55 ? -1 : 0;
    } else {
      delta = -(minutos >= 1400 ? 1 + Math.floor(Math.random() * 2) : 2 + Math.floor(Math.random() * 3));
    }

    // Aceleración del desarrollo juvenil (Sub-23) según estrellas del Director Técnico
    if (j.club_id && nuevaEdad <= 23 && delta > 0) {
      const stars = estrellasDtPorClub.get(j.club_id) || 1;
      const dtBono = ENTRENADOR_BONOS[stars] || ENTRENADOR_BONOS[1];
      delta += dtBono.canteraExtraFijo + (Math.random() < dtBono.canteraBonusProb ? 1 : 0);
    }

    let nuevaMedia = j.media + delta;
    if (delta > 0) nuevaMedia = Math.min(j.potencial, nuevaMedia);
    nuevaMedia = Math.max(45, Math.min(99, nuevaMedia));
    const cambioReal = nuevaMedia - j.media;

    let seRetira = false;
    if (nuevaEdad >= 37) seRetira = true;
    else if (nuevaEdad >= 35 && Math.random() < 0.55) seRetira = true;
    else if (nuevaEdad === 34 && Math.random() < 0.25) seRetira = true;

    if (seRetira && j.club_id) {
      const actuales = conteoPorClub.get(j.club_id) || 0;
      if (actuales <= 10) seRetira = false;
      else conteoPorClub.set(j.club_id, actuales - 1);
    }

    if (seRetira) {
      retiradosLog.push({
        nombre: j.nombre,
        edad: nuevaEdad,
        media: j.media,
        posicion: j.posicion,
        club_id: j.club_id,
      });
      jugadoresActualizados.push({
        id: j.id,
        edad: nuevaEdad,
        media: nuevaMedia,
        retirado: true,
        club_id: null,
        en_mercado: false,
        anios_contrato: 0,
        minutos_temporada: 0,
      });
    } else {
      let nuevoClubId = j.club_id;
      let nuevoEnMercado = j.en_mercado;
      let nuevoTitular = j.titular;
      let nuevoContrato = j.club_id ? Math.max(0, j.anios_contrato - 1) : 0;
      let nuevoSalario = j.salario;

      if (j.club_id && nuevoContrato <= 0) {
        const esClubHumano = clubEsHumanoMap.get(j.club_id);
        const actualesClub = conteoPorClub.get(j.club_id) || 0;
        const puedeLiberar = actualesClub > 12;

        if (esClubHumano && puedeLiberar) {
          // En clubes humanos, si no renovaron pasan automáticamente a Agentes Libres
          conteoPorClub.set(j.club_id, actualesClub - 1);
          nuevoClubId = null;
          nuevoEnMercado = true;
          nuevoTitular = false;
          nuevoContrato = 0;
          nuevoSalario = calcularSalarioAgenteLibre(nuevaMedia, nuevaEdad);
          if (j.club_id === state.miClubId) {
            liberadosLog.push({ nombre: j.nombre, posicion: j.posicion, media: nuevaMedia, edad: nuevaEdad });
          }
        } else if (!esClubHumano && actualesClub > 15 && Math.random() < 0.32) {
          // Algunos CPU terminan contrato y salen al mercado de Agentes Libres
          conteoPorClub.set(j.club_id, actualesClub - 1);
          nuevoClubId = null;
          nuevoEnMercado = true;
          nuevoTitular = false;
          nuevoContrato = 0;
          nuevoSalario = calcularSalarioAgenteLibre(nuevaMedia, nuevaEdad);
        } else {
          // Renovación automática de seguridad (CPU o mínimo de plantilla)
          nuevoContrato = 2 + (Math.random() < 0.4 ? 1 : 0);
        }
      }

      if (cambioReal !== 0 && j.club_id === state.miClubId && nuevoClubId === state.miClubId) {
        if (cambioReal >= 1 || cambioReal <= -1) {
          progresionDestacada.push({ nombre: j.nombre, de: j.media, a: nuevaMedia, edad: nuevaEdad, minutos });
        }
      }

      jugadoresActualizados.push({
        id: j.id,
        club_id: nuevoClubId,
        en_mercado: nuevoEnMercado,
        titular: nuevoTitular,
        edad: nuevaEdad,
        media: nuevaMedia,
        valor: calcularValorJugador(nuevaMedia, nuevaEdad),
        anios_contrato: nuevoContrato,
        salario: nuevoSalario,
        minutos_temporada: 0,
      });
    }
  }

  const posiciones = ['POR', 'DEF', 'MED', 'DEL'];
  for (const club of state.clubes) {
    if (club.pais !== 'Argentina' && !club.es_humano) continue;
    const retirosClub = retiradosLog.filter((r) => r.club_id === club.id);
    const cantidad = Math.min(3, 2 + (retirosClub.length > 0 ? 1 : 0));
    const plantillaClub = state.jugadores.filter((j) => j.club_id === club.id && !j.retirado);
    const tienePortero = plantillaClub.some(
      (j) => j.posicion === 'POR' && !retirosClub.some((r) => r.nombre === j.nombre)
    );

    for (let i = 0; i < cantidad; i++) {
      let pos = posiciones[(i + Math.floor(Math.random() * 4)) % 4];
      if (i === 0 && !tienePortero) pos = 'POR';
      else if (retirosClub[i]) pos = retirosClub[i].posicion;
      const dorsal = 25 + Math.floor(Math.random() * 20);
      canteranosGenerados.push(generarCanterano(state.sala.id, club.id, pos, dorsal));
    }
  }

  for (let i = 0; i < 5; i++) {
    const pos = posiciones[i % 4];
    const promesa = generarCanterano(state.sala.id, null, pos, 99);
    promesa.es_canterano = false;
    promesa.en_mercado = true;
    promesa.media = 68 + Math.floor(Math.random() * 12);
    promesa.potencial = 82 + Math.floor(Math.random() * 11);
    promesa.valor = calcularValorJugador(promesa.media, promesa.edad);
    promesa.anios_contrato = 0;
    promesa.salario = calcularSalarioAgenteLibre(promesa.media, promesa.edad);
    canteranosGenerados.push(promesa);
  }

  const clubNombre = (id) => state.clubes.find((c) => c.id === id)?.nombre || 'Sin definir';
  const campeones = state.competiciones
    .filter((c) => c.codigo_externo !== 'MUNDIAL_DE_CLUBES' || esTemporadaMundial(temporadaCerrada))
    .map((c) => ({
      competicion: c.nombre,
      campeon: clubNombre(c.campeon_club_id),
    }));

  const ascensosLog = [];
  const descensosLog = [];
  const clubesActualizadosMap = new Map(
    state.clubes.map((c) => [
      c.id,
      {
        id: c.id,
        presupuesto: c.presupuesto || 7500000,
        liga_id: c.liga_id,
        entrenador: normalizarEntrenadorClub(c),
        estadio_config: normalizarEstadioConfig(c),
      },
    ])
  );
  const movimientosCierre = [];
  const posicionPorClub = new Map();
  const clasificadosPlayoff = new Set();
  const topCopaInt = new Set();
  const ascendidosSet = new Set();

  const registrarPremioFin = (clubId, monto, tipo, concepto) => {
    if (!clubId || !monto) return;
    const entry = clubesActualizadosMap.get(clubId);
    const club = state.clubes.find((c) => c.id === clubId);
    if (!entry || !club) return;
    entry.presupuesto += monto;
    if (club.es_humano || club.id === state.miClubId) {
      movimientosCierre.push(crearMovimiento(state.sala.id, clubId, temporadaCerrada, tipo, concepto, monto));
    }
  };

  // Premios automáticos por posición final en tablas de Primera y Primera Nacional
  if (compPrimera) {
    for (const grp of ['A', 'B']) {
      const tabla = ordenarTabla(state.participantes.filter((p) => p.competicion_id === compPrimera.id && p.grupo === grp));
      tabla.forEach((row, idx) => {
        const pos = idx + 1;
        posicionPorClub.set(row.club_id, { pos, division: 'LIGA_PROFESIONAL' });
        if (pos <= 8) clasificadosPlayoff.add(row.club_id);
        if (pos <= 4) topCopaInt.add(row.club_id);
        const premio = Math.max(500000, 3000000 - idx * 175000);
        registrarPremioFin(row.club_id, premio, 'PREMIO_TABLA', `Premio Liga Profesional (${pos}° Zona ${grp})`);
      });
    }
  }

  if (compSegunda) {
    for (const grp of ['A', 'B']) {
      const tabla = ordenarTabla(state.participantes.filter((p) => p.competicion_id === compSegunda.id && p.grupo === grp));
      tabla.forEach((row, idx) => {
        const pos = idx + 1;
        posicionPorClub.set(row.club_id, { pos, division: 'PRIMERA_NACIONAL' });
        if (pos <= 4) clasificadosPlayoff.add(row.club_id);
        const premio = Math.max(250000, 1400000 - idx * 68000);
        registrarPremioFin(row.club_id, premio, 'PREMIO_TABLA', `Premio Primera Nacional (${pos}° Zona ${grp})`);
      });
    }
  }

  const participantesSiguientes = state.participantes.map((p) => ({
    ...p,
    pj: 0,
    pg: 0,
    pe: 0,
    pp: 0,
    gf: 0,
    gc: 0,
    puntos: 0,
    eliminado: false,
  }));

  if (compPrimera && compSegunda) {
    const pPrimA = ordenarTabla(participantesSiguientes.filter((p) => p.competicion_id === compPrimera.id && p.grupo === 'A'));
    const pPrimB = ordenarTabla(participantesSiguientes.filter((p) => p.competicion_id === compPrimera.id && p.grupo === 'B'));
    const pSegA = ordenarTabla(participantesSiguientes.filter((p) => p.competicion_id === compSegunda.id && p.grupo === 'A'));
    const pSegB = ordenarTabla(participantesSiguientes.filter((p) => p.competicion_id === compSegunda.id && p.grupo === 'B'));

    const descendidoA = pPrimA[pPrimA.length - 1];
    const descendidoB = pPrimB[pPrimB.length - 1];

    const finalPN = state.partidos.find(
      (m) => m.competicion_id === compSegunda.id && m.temporada === temporadaCerrada && m.fase === 'FINAL' && m.jugado
    );
    let asc1Id = pSegA[0]?.club_id;
    let asc2Id = pSegB[0]?.club_id;
    if (finalPN) {
      asc1Id = ganadorPartido(finalPN);
      asc2Id = perdedorPartido(finalPN);
    }

    const rowAsc1 = participantesSiguientes.find((p) => p.competicion_id === compSegunda.id && p.club_id === asc1Id);
    const rowAsc2 = participantesSiguientes.find((p) => p.competicion_id === compSegunda.id && p.club_id === asc2Id);

    if (descendidoA && descendidoB && rowAsc1 && rowAsc2 && asc1Id !== asc2Id) {
      const gAsc1 = rowAsc1.grupo;
      const gAsc2 = rowAsc2.grupo;

      descendidoA.competicion_id = compSegunda.id;
      descendidoA.grupo = gAsc1;
      descendidoB.competicion_id = compSegunda.id;
      descendidoB.grupo = gAsc2;

      rowAsc1.competicion_id = compPrimera.id;
      rowAsc1.grupo = 'A';
      rowAsc2.competicion_id = compPrimera.id;
      rowAsc2.grupo = 'B';

      descensosLog.push(clubNombre(descendidoA.club_id), clubNombre(descendidoB.club_id));
      ascensosLog.push(clubNombre(asc1Id), clubNombre(asc2Id));
      ascendidosSet.add(asc1Id);
      ascendidosSet.add(asc2Id);

      clubesActualizadosMap.get(descendidoA.club_id).liga_id = compSegunda.id;
      clubesActualizadosMap.get(descendidoB.club_id).liga_id = compSegunda.id;
      clubesActualizadosMap.get(asc1Id).liga_id = compPrimera.id;
      clubesActualizadosMap.get(asc2Id).liga_id = compPrimera.id;
      registrarPremioFin(asc1Id, 3500000, 'PREMIO_ASCENSO', 'Bono por ascenso a Liga Profesional');
      registrarPremioFin(asc2Id, 3500000, 'PREMIO_ASCENSO', 'Bono por ascenso a Liga Profesional');
    }
  }

  // Clasificación automática de campeones/clasificados humanos a Copas Internacionales y Mundial de Clubes
  const compMundial = state.competiciones.find((c) => c.codigo_externo === 'MUNDIAL_DE_CLUBES');
  const compLib = state.competiciones.find((c) => c.codigo_externo === 'COPA_LIBERTADORES');
  const clubEsArgNoHumano = (cid) => {
    const c = state.clubes.find((x) => x.id === cid);
    return c && c.pais === 'Argentina' && !c.es_humano;
  };

  if (compMundial) {
    const aspirantesMundial = [compLib?.campeon_club_id, compPrimera?.campeon_club_id].filter(Boolean);
    for (const candId of aspirantesMundial) {
      const cObj = state.clubes.find((c) => c.id === candId);
      if (!cObj || cObj.pais !== 'Argentina') continue;
      const yaEsta = participantesSiguientes.some((p) => p.competicion_id === compMundial.id && p.club_id === candId);
      if (!yaEsta) {
        const slotReemplazable = participantesSiguientes.find(
          (p) => p.competicion_id === compMundial.id && clubEsArgNoHumano(p.club_id)
        );
        if (slotReemplazable) slotReemplazable.club_id = candId;
      }
    }
  }

  if (compLib) {
    const aspirantesLib = state.clubes
      .filter((c) => c.es_humano && topCopaInt.has(c.id))
      .map((c) => c.id);
    for (const candId of aspirantesLib) {
      const yaEsta = participantesSiguientes.some((p) => p.competicion_id === compLib.id && p.club_id === candId);
      if (!yaEsta) {
        const slotReemplazable = participantesSiguientes.find(
          (p) => p.competicion_id === compLib.id && clubEsArgNoHumano(p.club_id)
        );
        if (slotReemplazable) slotReemplazable.club_id = candId;
      }
    }
  }

  // Evaluación de objetivos de patrocinio, evolución de nivel del DT según resultados y refresco de Juveniles
  let patrocinioResultadoMiClub = null;
  let dtEvolucionMiClub = null;
  for (const club of state.clubes) {
    if (club.pais !== 'Argentina' && !club.es_humano) continue;
    const entry = clubesActualizadosMap.get(club.id);
    const pat = club.patrocinio?.activo;
    if (pat) {
      let cumplido = false;
      if (pat.objetivo_tipo === 'ASCENDER') cumplido = ascendidosSet.has(club.id);
      else if (pat.objetivo_tipo === 'CLASIFICAR_PLAYOFFS') cumplido = clasificadosPlayoff.has(club.id);
      else if (pat.objetivo_tipo === 'CLASIFICAR_COPA') cumplido = topCopaInt.has(club.id);
      else if (pat.objetivo_tipo === 'CAMPEON') cumplido = campeonesSet.has(club.id);

      if (cumplido && pat.objetivo_bono > 0) {
        registrarPremioFin(
          club.id,
          pat.objetivo_bono,
          'PATROCINIO_BONO',
          `Bono objetivo cumplido (${pat.nombre}: ${pat.objetivo_texto})`
        );
      }

      if (club.id === state.miClubId) {
        patrocinioResultadoMiClub = {
          sponsor: pat.nombre,
          objetivo: pat.objetivo_texto,
          cumplido,
          bono: cumplido ? pat.objetivo_bono : 0,
        };
      }
    }

    // Evolución de estrellas del DT según rendimiento en la temporada
    const dt = normalizarEntrenadorClub(club);
    const rend = rendimientoPorClub.get(club.id)?.pct ?? 0.48;
    const fueCampeon = campeonesSet.has(club.id);
    const ascendio = ascendidosSet.has(club.id);
    const descendio = descendidosPreSet.has(club.id);

    let deltaDt = 0;
    let motivoDt = '';
    if (fueCampeon || ascendio) {
      deltaDt = 1;
      motivoDt = fueCampeon ? 'Título conseguido' : 'Ascenso de categoría';
    } else if (rend >= 0.62 && Math.random() < 0.85) {
      deltaDt = 1;
      motivoDt = `Gran campaña (${Math.round(rend * 100)}% puntos)`;
    } else if (rend >= 0.56 && dt.estrellas <= 2 && Math.random() < 0.55) {
      deltaDt = 1;
      motivoDt = `Buen rendimiento (${Math.round(rend * 100)}% puntos)`;
    } else if (descendio || (rend < 0.28 && Math.random() < 0.7)) {
      deltaDt = -1;
      motivoDt = descendio ? 'Descenso de categoría' : `Floja campaña (${Math.round(rend * 100)}% puntos)`;
    }

    const nuevasEstrellas = clampNum(dt.estrellas + deltaDt, 1, 5);
    entry.entrenador = {
      ...dt,
      estrellas: nuevasEstrellas,
    };
    if (club.id === state.miClubId && nuevasEstrellas !== dt.estrellas) {
      dtEvolucionMiClub = {
        nombre: dt.nombre,
        de: dt.estrellas,
        a: nuevasEstrellas,
        motivo: motivoDt,
      };
    }

    // Refrescar camada de juveniles ojeados para el club humano en la nueva temporada
    if (club.es_humano) {
      const juv = normalizarJuvenilesConfig(club);
      entry.estadio_config = {
        ...entry.estadio_config,
        juveniles: {
          ...juv,
          ultima_busqueda_gratis_temp: nuevaTemporada,
          promesas: generarPromesasJuveniles(juv.nivel_ojeadores, 3),
        },
      };
    }

    const divNueva = entry?.liga_id === compPrimera?.id ? 'LIGA_PROFESIONAL' : 'PRIMERA_NACIONAL';
    const nuevasOfertas = generarOfertasPatrocinio(club, divNueva, nuevaTemporada);
    entry.patrocinio = {
      activo: club.es_humano ? null : nuevasOfertas[0],
      ofertas: nuevasOfertas,
    };
  }

  const premiosMiClubLog = movimientosCierre
    .filter((m) => m.club_id === state.miClubId)
    .map((m) => ({ concepto: m.concepto, monto: m.monto }));

  const resumenTemporada = {
    campeones,
    ascensos: ascensosLog,
    descensos: descensosLog,
    total_retirados: retiradosLog.length,
    retirados_mi_club: retiradosLog.filter((r) => r.club_id === state.miClubId),
    liberados_mi_club: liberadosLog,
    canteranos_mi_club: canteranosGenerados.filter((c) => c.club_id === state.miClubId),
    progresion_mi_club: progresionDestacada,
    dt_evolucion_mi_club: dtEvolucionMiClub,
    premios_mi_club: premiosMiClubLog,
    patrocinio_mi_club: patrocinioResultadoMiClub,
  };

  const competicionesReset = state.competiciones.map((c) => {
    const esMundial = c.codigo_externo === 'MUNDIAL_DE_CLUBES';
    const activaProxima = !esMundial || esTemporadaMundial(nuevaTemporada);
    const count = participantesSiguientes.filter((p) => p.competicion_id === c.id).length;
    return {
      id: c.id,
      campeon_club_id: null,
      fase_actual: !activaProxima
        ? 'FINALIZADA'
        : c.formato === 'LIGA'
        ? 'REGULAR'
        : c.formato === 'GRUPOS_Y_ELIMINATORIA'
        ? 'GRUPOS'
        : fasePorCantidad(count),
    };
  });

  const nuevosPartidos = construirCalendarioTemporada({
    salaId: state.sala.id,
    temporada: nuevaTemporada,
    competiciones: state.competiciones,
    clubes: state.clubes,
    participantes: participantesSiguientes,
  });

  const clubsParaGuardar = Array.from(clubesActualizadosMap.values()).filter((entry) => {
    const orig = state.clubes.find((c) => c.id === entry.id);
    return orig && (orig.pais === 'Argentina' || orig.es_humano);
  });

  await db.actualizarLote('jugadores', jugadoresActualizados);
  await db.insertar('jugadores', canteranosGenerados);
  if (clubsParaGuardar.length > 0) await db.actualizarLote('clubes', clubsParaGuardar);
  if (movimientosCierre.length > 0) await db.insertar('movimientos_financieros', movimientosCierre);
  await db.reemplazarParticipantesCompeticion(
    state.competiciones.map((c) => c.id),
    participantesSiguientes
  );
  await db.actualizarLote('competiciones', competicionesReset);
  await db.insertar('partidos', nuevosPartidos);
  await db.insertar('historial_temporadas', {
    id: uuid(),
    sala_id: state.sala.id,
    temporada: temporadaCerrada,
    resumen: resumenTemporada,
    created_at: new Date().toISOString(),
  });
  await db.actualizarPorId('salas', state.sala.id, {
    temporada_actual: nuevaTemporada,
    jornada_actual: 1,
    fase_estado: 'EN_CURSO',
  });

  await abrirSala(state.sala.id);
  mostrarModalResumenTemporada(temporadaCerrada, resumenTemporada);
}

function mostrarModalResumenTemporada(temporada, res) {
  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Cambio de Temporada Completado</p>
          <h3 class="font-display text-2xl font-bold text-white">Balance Temporada ${temporada}</h3>
        </div>
        <button id="cerrar-modal-temp" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300 hover:text-white">✕</button>
      </div>

      <div>
        <h4 class="text-xs font-semibold text-slate-400 mb-2">Cuadro de Campeones</h4>
        <div class="space-y-1.5">
          ${res.campeones
            .map(
              (c) => `
              <div class="flex items-center justify-between px-3 py-2 rounded-xl bg-panel/70 text-sm">
                <span class="text-slate-300">${esc(c.competicion)}</span>
                <span class="font-semibold text-amber-400">${esc(c.campeon)}</span>
              </div>`
            )
            .join('')}
        </div>
      </div>

      ${
        res.ascensos?.length || res.descensos?.length
          ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div class="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/20">
                <p class="text-[11px] font-semibold text-emerald-400 mb-1">Ascienden a Primera</p>
                ${res.ascensos.map((n) => `<p class="text-xs text-white">${esc(n)}</p>`).join('')}
              </div>
              <div class="p-3 rounded-xl bg-rose-950/30 border border-rose-500/20">
                <p class="text-[11px] font-semibold text-rose-400 mb-1">Descienden a Nac.</p>
                ${res.descensos.map((n) => `<p class="text-xs text-white">${esc(n)}</p>`).join('')}
              </div>
            </div>`
          : ''
      }

      ${
        res.dt_evolucion_mi_club
          ? `<div class="p-3 rounded-xl ${res.dt_evolucion_mi_club.a > res.dt_evolucion_mi_club.de ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-rose-950/30 border-rose-500/30'} border flex items-center justify-between gap-2 text-xs">
              <div>
                <p class="font-semibold text-white">Director Técnico: ${esc(res.dt_evolucion_mi_club.nombre)}</p>
                <p class="text-[11px] text-slate-300">${esc(res.dt_evolucion_mi_club.motivo)}</p>
              </div>
              <span class="font-mono font-bold ${res.dt_evolucion_mi_club.a > res.dt_evolucion_mi_club.de ? 'text-emerald-400' : 'text-rose-400'} shrink-0">
                ${res.dt_evolucion_mi_club.de}★ → ${res.dt_evolucion_mi_club.a}★
              </span>
            </div>`
          : ''
      }

      ${
        res.progresion_mi_club?.length > 0
          ? `<div>
              <h4 class="text-xs font-semibold text-slate-400 mb-2">Evolución en tu Plantilla (Minutos y Resultados)</h4>
              <div class="space-y-1 max-h-40 overflow-y-auto pr-1">
                ${res.progresion_mi_club
                  .map(
                    (p) => `
                    <div class="flex justify-between text-xs px-3 py-1.5 rounded-lg bg-panel/50">
                      <span>${esc(p.nombre)} · ${p.edad}a${p.minutos ? ` · ${p.minutos}'` : ''}</span>
                      <span class="font-mono ${p.a >= p.de ? 'text-emerald-400' : 'text-rose-400'} tabular-nums">${p.de} → ${p.a} MED</span>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      ${
        res.liberados_mi_club?.length > 0
          ? `<div>
              <h4 class="text-xs font-semibold text-amber-300 mb-2">Contratos Finalizados (Agentes Libres)</h4>
              <div class="space-y-1">
                ${res.liberados_mi_club
                  .map(
                    (l) => `
                    <div class="flex justify-between text-xs px-3 py-1.5 rounded-lg bg-amber-950/25 border border-amber-500/20">
                      <span>${esc(l.nombre)} (${l.posicion})</span>
                      <span class="font-mono text-amber-300 tabular-nums">${l.edad}a · ${l.media} MED</span>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      ${
        res.retirados_mi_club.length > 0
          ? `<div>
              <h4 class="text-xs font-semibold text-slate-400 mb-2">Veteranos Retirados</h4>
              <div class="space-y-1">
                ${res.retirados_mi_club
                  .map(
                    (r) => `
                    <div class="flex justify-between text-xs px-3 py-1.5 rounded-lg bg-rose-950/30 border border-rose-500/20">
                      <span>${esc(r.nombre)} (${r.posicion})</span>
                      <span class="font-mono text-rose-300 tabular-nums">${r.edad} años · ${r.media} MED</span>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <div>
        <h4 class="text-xs font-semibold text-slate-400 mb-2">Nuevos Canteranos Ascendidos</h4>
        <div class="space-y-1">
          ${res.canteranos_mi_club
            .map(
              (c) => `
              <div class="flex justify-between text-xs px-3 py-2 rounded-lg bg-emerald-950/30 border border-emerald-500/20">
                <span>${esc(c.nombre)} · ${c.posicion} · ${c.edad} años</span>
                <span class="font-mono text-emerald-300 tabular-nums">${c.media} MED (Pot ${c.potencial})</span>
              </div>`
            )
            .join('')}
        </div>
      </div>

      ${
        res.patrocinio_mi_club
          ? `<div class="p-3 rounded-xl ${res.patrocinio_mi_club.cumplido ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-panel/60 border-white/10'} border space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-semibold text-white">Sponsor: ${esc(res.patrocinio_mi_club.sponsor)}</span>
                <span class="font-mono font-bold ${res.patrocinio_mi_club.cumplido ? 'text-emerald-400' : 'text-slate-400'} tabular-nums">
                  ${res.patrocinio_mi_club.cumplido ? `+${formatoDinero(res.patrocinio_mi_club.bono)}` : 'No cumplido'}
                </span>
              </div>
              <p class="text-[11px] text-slate-300">Objetivo: ${esc(res.patrocinio_mi_club.objetivo)}</p>
            </div>`
          : ''
      }

      ${
        res.premios_mi_club?.length > 0
          ? `<div>
              <h4 class="text-xs font-semibold text-slate-400 mb-2">Premios Económicos Recibidos</h4>
              <div class="space-y-1">
                ${res.premios_mi_club
                  .map(
                    (pr) => `
                    <div class="flex justify-between text-xs px-3 py-1.5 rounded-lg bg-emerald-950/30 border border-emerald-500/20">
                      <span class="text-slate-200 truncate pr-2">${esc(pr.concepto)}</span>
                      <span class="font-mono font-semibold text-emerald-400 shrink-0 tabular-nums">+${formatoDinero(pr.monto)}</span>
                    </div>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

      <button id="btn-ok-temp" class="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm">
        Comenzar Temporada ${temporada + 1}
      </button>
    </div>
  `;
  abrirModal(html);
  document.getElementById('cerrar-modal-temp').onclick = cerrarModal;
  document.getElementById('btn-ok-temp').onclick = cerrarModal;
}

// ============================================================================
// COMPRESIÓN DE ESCUDO EN CANVAS (100x100 PX BASE64) Y SVG DE EQUIPACIONES
// ============================================================================
function comprimirEscudoCanvas100(archivo) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Error leyendo la imagen'));
    reader.onload = (ev) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagen inválido'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 100;
        canvas.height = 100;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, 100, 100);

        const escala = Math.min(100 / img.width, 100 / img.height);
        const w = img.width * escala;
        const h = img.height * escala;
        const x = (100 - w) / 2;
        const y = (100 - h) / 2;
        ctx.drawImage(img, x, y, w, h);

        let dataUrl = canvas.toDataURL('image/webp', 0.78);
        if (!dataUrl.startsWith('data:image/webp')) {
          dataUrl = canvas.toDataURL('image/png');
        }
        resolve(dataUrl);
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(archivo);
  });
}

function renderEscudoHTML(club, sizeClass = 'w-8 h-8') {
  const safeSrc = escudoSeguro(club?.escudo_base64);
  if (safeSrc) {
    return `<img src="${safeSrc}" alt="${esc(club.nombre)}" class="${sizeClass} object-contain rounded" />`;
  }
  const p = club?.colores?.camiseta?.primario || '#10b981';
  const s = club?.colores?.camiseta?.secundario || '#ffffff';
  return `
    <svg viewBox="0 0 40 46" class="${sizeClass}">
      <path d="M4 5 L20 2 L36 5 L36 22 C36 33 20 43 20 43 C20 43 4 33 4 22 Z" fill="${esc(p)}" stroke="${esc(s)}" stroke-width="2.5" />
      <path d="M20 3 L20 42" stroke="${esc(s)}" stroke-width="2" opacity="0.7" />
    </svg>
  `;
}

function generarSVGEquipacion({ camiseta, pantalon, medias, escudoBase64, esArquero = false, diseno = 'lisa' }) {
  const uid = esArquero ? 'gk' : 'pl';
  const p = camiseta.primario || '#10b981';
  const s = camiseta.secundario || '#ffffff';
  const pantP = pantalon.primario || '#111827';
  const pantS = pantalon.secundario || '#ffffff';
  const medP = medias.primario || '#10b981';
  const medS = medias.secundario || '#ffffff';
  const safeEscudo = escudoSeguro(escudoBase64);

  let patronCamiseta = '';
  if (!esArquero && diseno === 'franjas') {
    patronCamiseta = `
      <rect x="44" y="20" width="9" height="62" fill="${esc(s)}" />
      <rect x="64" y="20" width="9" height="62" fill="${esc(s)}" />
      <rect x="84" y="20" width="9" height="62" fill="${esc(s)}" />
    `;
  } else if (!esArquero && diseno === 'mitad') {
    patronCamiseta = `<rect x="68" y="20" width="40" height="62" fill="${esc(s)}" />`;
  } else if (!esArquero && diseno === 'banda') {
    patronCamiseta = `<polygon points="36,20 50,20 102,75 88,75" fill="${esc(s)}" />`;
  }

  return `
    <svg viewBox="0 0 136 185" class="w-full max-w-[145px] h-auto mx-auto select-none">
      <defs>
        <clipPath id="clip-torso-${uid}">
          <path d="M40 20 L96 20 L102 82 L34 82 Z" />
        </clipPath>
      </defs>

      <path d="M40 20 L14 36 L22 54 L40 44 Z" fill="${esc(p)}" stroke="${esc(s)}" stroke-width="1.5" />
      <path d="M96 20 L122 36 L114 54 L96 44 Z" fill="${esc(p)}" stroke="${esc(s)}" stroke-width="1.5" />
      <path d="M14 36 L22 54 L26 52 L18 34 Z" fill="${esc(s)}" />
      <path d="M122 36 L114 54 L110 52 L118 34 Z" fill="${esc(s)}" />

      <path d="M40 20 L96 20 L102 82 L34 82 Z" fill="${esc(p)}" />
      <g clip-path="url(#clip-torso-${uid})">${patronCamiseta}</g>
      <path d="M40 20 L96 20 L102 82 L34 82 Z" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5" />

      <path d="M55 20 Q68 31 81 20" fill="none" stroke="${esc(s)}" stroke-width="4" stroke-linecap="round" />

      ${
        safeEscudo
          ? `<image href="${safeEscudo}" x="73" y="32" width="16" height="16" preserveAspectRatio="xMidYMid meet" />`
          : `<path d="M75 33 L81 31 L87 33 L87 41 C87 45 81 48 81 48 C81 48 75 45 75 41 Z" fill="${esc(s)}" stroke="#0b111a" stroke-width="1" />`
      }

      <path d="M35 86 L101 86 L108 124 L74 124 L68 103 L62 124 L28 124 Z" fill="${esc(pantP)}" stroke="rgba(255,255,255,0.18)" stroke-width="1.2" />
      <path d="M35 86 L39 86 L33 124 L28 124 Z" fill="${esc(pantS)}" />
      <path d="M97 86 L101 86 L108 124 L103 124 Z" fill="${esc(pantS)}" />

      <rect x="38" y="130" width="18" height="38" rx="3" fill="${esc(medP)}" />
      <rect x="80" y="130" width="18" height="38" rx="3" fill="${esc(medP)}" />
      <rect x="38" y="134" width="18" height="6" fill="${esc(medS)}" />
      <rect x="80" y="134" width="18" height="6" fill="${esc(medS)}" />
      <rect x="38" y="144" width="18" height="3" fill="${esc(medS)}" />
      <rect x="80" y="144" width="18" height="3" fill="${esc(medS)}" />

      <path d="M36 170 L58 170 L60 178 L34 178 Z" fill="#0f172a" stroke="#475569" stroke-width="1" />
      <path d="M78 170 L100 170 L102 178 L76 178 Z" fill="#0f172a" stroke="#475569" stroke-width="1" />
    </svg>
  `;
}

// ============================================================================
// MERCADO DE PASES, NEGOCIACIÓN CPU, PUJAS HUMANAS, DT Y EDICIÓN DE NOMBRE
// ============================================================================
function abrirModalCompraJugador(jugadorId) {
  const jug = state.jugadores.find((j) => j.id === jugadorId);
  if (!jug) return;
  const esLibre = !jug.club_id;
  abrirModalConcretarCompra({
    jugadorId: jug.id,
    clubOrigenId: jug.club_id || null,
    precio: esLibre ? 0 : jug.valor,
    ofertaId: null,
    titulo: esLibre ? 'Fichar Agente Libre ($0)' : 'Incorporar Jugador',
  });
}

function abrirModalConcretarCompra({ jugadorId, clubOrigenId = null, precio, ofertaId = null, titulo = 'Incorporar Jugador' }) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId);
  if (!club || !jugRaw) return;

  const jug = normalizarAtributosJugador(jugRaw);
  const clubOrigen = clubOrigenId ? state.clubes.find((c) => c.id === clubOrigenId) : null;
  const esLibre = !clubOrigen;

  const repEval = evaluarReputacionFichaje(club, jug, { clubOrigen });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  const montoFinal = esLibre ? 0 : Math.max(50000, Math.round(precio || jug.valor));
  const salarioAcordado = esLibre
    ? calcularSalarioAgenteLibre(jug.media, jug.edad)
    : calcularSalarioEsperado(jug.media, jug.edad);
  const puedePagar = club.presupuesto >= montoFinal;
  const restante = club.presupuesto - montoFinal;

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">${clubOrigen ? `Traspaso desde ${esc(clubOrigen.nombre)}` : 'Agente Libre · Traspaso $0'}</p>
          <h3 class="font-display text-2xl font-bold text-white">${esc(titulo)}</h3>
        </div>
        <button id="cerrar-modal-compra" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between gap-3">
        <div>
          <p class="font-semibold text-white">${esc(jug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad} años · ${jug.media} MED · Pot ${jug.potencial}</p>
        </div>
        <div class="text-right shrink-0">
          <p class="text-xs text-slate-400">${esLibre ? 'Costo Traspaso' : 'Precio Acordado'}</p>
          <p class="font-mono font-bold text-emerald-400 tabular-nums">${esLibre ? '$0 (Libre)' : formatoDinero(montoFinal)}</p>
        </div>
      </div>

      <div class="p-3 rounded-xl bg-canvas/80 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs tabular-nums">
        <span class="text-slate-300">
          Salario acordado: <strong class="${esLibre ? 'text-amber-300' : 'text-emerald-400'}">${formatoDinero(salarioAcordado)}/fecha</strong>
          ${esLibre ? '<span class="text-slate-400"> (prima por pase libre)</span>' : ''}
        </span>
        <span class="${puedePagar ? 'text-emerald-400' : 'text-rose-400'}">
          Saldo tras firma: <strong>${formatoDinero(restante)}</strong>
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="sm:col-span-2">
          <label for="input-nombre-fichaje" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Editar nombre del jugador al concretar
          </label>
          <input
            id="input-nombre-fichaje"
            type="text"
            maxlength="42"
            value="${esc(jug.nombre)}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500"
            placeholder="Nombre personalizado en tu club"
          />
        </div>
        <div>
          <label for="sel-contrato-fichaje" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Contrato
          </label>
          <select id="sel-contrato-fichaje" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="1">1 año</option>
            <option value="2">2 años</option>
            <option value="3" selected>3 años</option>
            <option value="4">4 años</option>
          </select>
        </div>
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancelar-compra" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button
          id="btn-confirmar-compra"
          ${puedePagar ? '' : 'disabled'}
          class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold"
        >
          ${puedePagar ? (esLibre ? 'Firmar Agente Libre' : 'Confirmar Fichaje') : 'Presupuesto Insuficiente'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-compra').onclick = cerrarModal;
  document.getElementById('btn-cancelar-compra').onclick = cerrarModal;

  const inputNombre = document.getElementById('input-nombre-fichaje');
  inputNombre.focus();
  inputNombre.select();

  document.getElementById('btn-confirmar-compra').onclick = async () => {
    if (!puedePagar) return;
    const btn = document.getElementById('btn-confirmar-compra');
    btn.disabled = true;

    if (clubOrigen) {
      const plantillaOrigen = state.jugadores.filter((p) => p.club_id === clubOrigen.id && !p.retirado);
      if (jug.club_id !== clubOrigen.id || plantillaOrigen.length <= 11) {
        toast(`${clubOrigen.nombre} ya no puede desprenderse de este futbolista (mín. 11 jugadores).`, 'error');
        cerrarModal();
        return;
      }
    }

    const nuevoNombre = inputNombre.value.trim() || jug.nombre;
    const aniosContrato = clampNum(Number(document.getElementById('sel-contrato-fichaje').value || 3), 1, 4);
    const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === club.id).map((p) => p.dorsal));
    let dorsalLibre = 1;
    while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;

    const updatesClubes = [];
    if (montoFinal > 0) {
      updatesClubes.push({ id: club.id, presupuesto: club.presupuesto - montoFinal });
    }
    const movs = [
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'FICHAJE',
        esLibre
          ? `Fichaje libre de ${nuevoNombre} (Sueldo ${formatoDinero(salarioAcordado)}/fecha · ${aniosContrato}a)`
          : `Fichaje de ${nuevoNombre} (${clubOrigen.nombre} · ${aniosContrato}a)`,
        -montoFinal
      ),
    ];

    if (clubOrigen) {
      updatesClubes.push({ id: clubOrigen.id, presupuesto: (clubOrigen.presupuesto || 0) + montoFinal });
      if (clubOrigen.es_humano || clubOrigen.id === state.miClubId) {
        movs.push(
          crearMovimiento(
            state.sala.id,
            clubOrigen.id,
            state.sala.temporada_actual,
            'VENTA',
            `Venta de ${jug.nombre} a ${club.nombre}`,
            montoFinal
          )
        );
      }
    }

    if (updatesClubes.length > 0) await db.actualizarLote('clubes', updatesClubes);
    await db.actualizarPorId('jugadores', jug.id, {
      club_id: club.id,
      en_mercado: false,
      nombre: nuevoNombre,
      titular: false,
      dorsal: dorsalLibre,
      forma: 4,
      animo: 4,
      salario: salarioAcordado,
      anios_contrato: aniosContrato,
      minutos_temporada: 0,
    });
    await db.insertar('movimientos_financieros', movs);

    const ofertasRelacionadas = state.ofertas.filter(
      (o) => o.jugador_id === jug.id && (o.estado === 'PENDIENTE' || o.estado === 'ACEPTADA')
    );
    const updatesOfertas = [];
    for (const o of ofertasRelacionadas) {
      if (ofertaId && o.id === ofertaId) {
        updatesOfertas.push({ id: o.id, estado: 'CONCRETADA', mensaje: `Fichado como ${nuevoNombre}` });
      } else {
        updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: 'Transferencia cerrada con otro club' });
      }
    }
    if (updatesOfertas.length > 0) await db.actualizarLote('ofertas_fichajes', updatesOfertas);

    cerrarModal();
    await abrirSala(state.sala.id);
    toast(`¡${nuevoNombre} fichado para ${club.nombre} (${aniosContrato} años)!`);
  };
}

function abrirModalOfertarJugador(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId);
  if (!club || !jug || !jug.club_id || jug.club_id === club.id) return;

  const clubOrigen = state.clubes.find((c) => c.id === jug.club_id);
  if (!clubOrigen) return;

  const plantillaOrigen = state.jugadores.filter((p) => p.club_id === clubOrigen.id && !p.retirado);
  if (plantillaOrigen.length <= 11) {
    toast(`${clubOrigen.nombre} solo tiene 11 futbolistas y no acepta ventas por ahora.`, 'error');
    return;
  }

  const repEval = evaluarReputacionFichaje(club, jug, { clubOrigen });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  if (clubOrigen.es_humano) {
    abrirModalPujaHumana(jug, clubOrigen, club);
  } else {
    abrirModalNegociacionCPU(jug, clubOrigen, club);
  }
}

function abrirModalNegociacionCPU(jug, clubOrigen, miClub) {
  const repEval = evaluarReputacionFichaje(miClub, jug, { clubOrigen });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }
  const factorMedia = 1.12 + Math.max(0, jug.media - 68) * 0.016;
  const reservaMinima = Math.max(200000, Math.round((jug.valor * factorMedia) / 50000) * 50000);
  let pretensionActual = Math.round((reservaMinima * 1.2) / 50000) * 50000;
  let rondasRestantes = 3;
  let estadoTexto = `${clubOrigen.nombre} pide ${formatoDinero(pretensionActual)} para liberar a ${jug.nombre}.`;

  const renderDialog = () => {
    const sugerido = Math.min(miClub.presupuesto, Math.round((jug.valor * 1.15) / 50000) * 50000);
    const html = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p class="text-xs text-amber-400 font-semibold">Negociación Rápida · CPU (${rondasRestantes} intento(s))</p>
            <h3 class="font-display text-2xl font-bold text-white">${esc(clubOrigen.nombre)}</h3>
          </div>
          <button id="cerrar-modal-neg" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
        </div>

        <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between">
          <div>
            <p class="font-semibold text-white">${esc(jug.nombre)}</p>
            <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad} años · ${jug.media} MED · Pot ${jug.potencial}</p>
          </div>
          <div class="text-right">
            <p class="text-xs text-slate-400">Valoración</p>
            <p class="font-mono font-bold text-slate-200 tabular-nums">${formatoDinero(jug.valor)}</p>
          </div>
        </div>

        <div class="p-3 rounded-xl bg-canvas border border-amber-500/25 text-xs text-amber-200">
          ${esc(estadoTexto)}
        </div>

        <div>
          <div class="flex justify-between text-xs mb-1.5 tabular-nums">
            <label for="inp-oferta-cpu" class="font-semibold text-slate-300">Tu Oferta Económica</label>
            <span class="text-slate-400">Caja: <strong class="text-emerald-400">${formatoDinero(miClub.presupuesto)}</strong></span>
          </div>
          <input
            id="inp-oferta-cpu"
            type="number"
            step="50000"
            min="100000"
            max="${miClub.presupuesto}"
            value="${Math.max(100000, sugerido)}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
          />
          <div class="flex gap-2 mt-2">
            <button type="button" data-monto="${Math.round((jug.valor * 1.1) / 50000) * 50000}" class="btn-preset-cpu flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-slate-300 tabular-nums">110% (${formatoDinero(Math.round((jug.valor * 1.1) / 50000) * 50000)})</button>
            <button type="button" data-monto="${pretensionActual}" class="btn-preset-cpu flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-emerald-300 tabular-nums">Igualar (${formatoDinero(pretensionActual)})</button>
          </div>
        </div>

        <div class="flex gap-2">
          <button id="btn-cancel-neg" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Retirarse</button>
          <button id="btn-enviar-cpu" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">Enviar Oferta</button>
        </div>
      </div>
    `;

    abrirModal(html);
    document.getElementById('cerrar-modal-neg').onclick = cerrarModal;
    document.getElementById('btn-cancel-neg').onclick = cerrarModal;
    document.querySelectorAll('.btn-preset-cpu').forEach((b) => {
      b.onclick = () => {
        document.getElementById('inp-oferta-cpu').value = Math.min(miClub.presupuesto, Number(b.dataset.monto));
      };
    });

    document.getElementById('btn-enviar-cpu').onclick = () => {
      const monto = Math.round(Number(document.getElementById('inp-oferta-cpu').value || 0));
      if (monto <= 0 || monto > miClub.presupuesto) {
        toast('Monto inválido o superior a tu presupuesto.', 'error');
        return;
      }
      if (monto >= reservaMinima) {
        toast(`${clubOrigen.nombre} aceptó ${formatoDinero(monto)}. ¡Edita su nombre para cerrar el pase!`);
        abrirModalConcretarCompra({
          jugadorId: jug.id,
          clubOrigenId: clubOrigen.id,
          precio: monto,
          titulo: 'Acuerdo Cerrado · Editar Nombre',
        });
        return;
      }

      rondasRestantes--;
      if (rondasRestantes <= 0) {
        cerrarModal();
        toast(`${clubOrigen.nombre} dio por terminada la negociación por ${jug.nombre}.`, 'error');
        return;
      }

      pretensionActual = Math.max(reservaMinima, Math.round(((pretensionActual + reservaMinima) / 2) / 50000) * 50000);
      estadoTexto =
        monto < reservaMinima * 0.85
          ? `Oferta insuficiente (${formatoDinero(monto)}). ${clubOrigen.nombre} contraoferta ${formatoDinero(pretensionActual)}.`
          : `Están cerca, pero exigen al menos ${formatoDinero(pretensionActual)} para cerrar ahora.`;
      renderDialog();
    };
  };

  renderDialog();
}

function abrirModalPujaHumana(jug, clubOrigen, miClub) {
  const activas = state.ofertas
    .filter((o) => o.jugador_id === jug.id && (o.estado === 'PENDIENTE' || o.estado === 'ACEPTADA'))
    .sort((a, b) => b.monto_oferta - a.monto_oferta);
  const mejorPuja = activas[0] || null;
  const miPujaPendiente = activas.find((o) => o.club_ofertante_id === miClub.id && o.estado === 'PENDIENTE');
  const pisoMinimo = mejorPuja ? mejorPuja.monto_oferta + 50000 : jug.valor;

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Puja entre Mánagers Humanos</p>
          <h3 class="font-display text-2xl font-bold text-white">${esc(clubOrigen.nombre)}</h3>
        </div>
        <button id="cerrar-modal-puja" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between">
        <div>
          <p class="font-semibold text-white">${esc(jug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad} años · ${jug.media} MED · Pot ${jug.potencial}</p>
        </div>
        <div class="text-right">
          <p class="text-xs text-slate-400">Dueño</p>
          <p class="text-xs font-semibold text-amber-300">${esc(clubOrigen.manager_nombre || 'DT Humano')}</p>
        </div>
      </div>

      ${
        mejorPuja
          ? `<div class="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 tabular-nums">
              Puja líder actual: <strong>${formatoDinero(mejorPuja.monto_oferta)}</strong> por ${esc(
                state.clubes.find((c) => c.id === mejorPuja.club_ofertante_id)?.nombre || 'Club'
              )}.
            </div>`
          : `<div class="p-3 rounded-xl bg-canvas border border-white/10 text-xs text-slate-300">
              Sin ofertas activas todavía. Si el dueño acepta tu puja podrás editar el nombre del futbolista al concretar el pase.
            </div>`
      }

      <div>
        <div class="flex justify-between text-xs mb-1.5 tabular-nums">
          <label for="inp-puja-humana" class="font-semibold text-slate-300">Monto de tu Puja</label>
          <span class="text-slate-400">Caja: <strong class="text-emerald-400">${formatoDinero(miClub.presupuesto)}</strong></span>
        </div>
        <input
          id="inp-puja-humana"
          type="number"
          step="50000"
          min="${pisoMinimo}"
          max="${miClub.presupuesto}"
          value="${Math.min(miClub.presupuesto, pisoMinimo)}"
          class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
        />
        <input
          id="inp-puja-msg"
          type="text"
          maxlength="80"
          value="${esc(miPujaPendiente?.mensaje || 'Oferta formal de traspaso')}"
          placeholder="Mensaje corto para el mánager dueño"
          class="w-full min-h-[40px] px-3.5 mt-2 rounded-xl bg-canvas border border-white/10 text-xs text-white"
        />
      </div>

      <div class="flex gap-2">
        <button id="btn-cancel-puja" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-enviar-puja" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
          ${miPujaPendiente ? 'Subir Puja' : 'Enviar Puja'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-puja').onclick = cerrarModal;
  document.getElementById('btn-cancel-puja').onclick = cerrarModal;
  document.getElementById('btn-enviar-puja').onclick = async () => {
    const monto = Math.round(Number(document.getElementById('inp-puja-humana').value || 0));
    const mensaje = document.getElementById('inp-puja-msg').value.trim() || 'Oferta formal';
    if (monto < jug.valor * 0.5 || monto > miClub.presupuesto) {
      toast('Ingresa un monto válido dentro de tu presupuesto.', 'error');
      return;
    }
    if (mejorPuja && mejorPuja.club_ofertante_id !== miClub.id && monto <= mejorPuja.monto_oferta) {
      toast(`Tu puja debe superar la oferta líder (${formatoDinero(mejorPuja.monto_oferta)}).`, 'error');
      return;
    }

    if (miPujaPendiente) {
      await db.actualizarPorId('ofertas_fichajes', miPujaPendiente.id, {
        monto_oferta: monto,
        mensaje,
      });
    } else {
      await db.insertar('ofertas_fichajes', {
        id: uuid(),
        sala_id: state.sala.id,
        jugador_id: jug.id,
        club_origen_id: clubOrigen.id,
        club_ofertante_id: miClub.id,
        monto_oferta: monto,
        estado: 'PENDIENTE',
        mensaje,
        created_at: new Date().toISOString(),
      });
    }

    cerrarModal();
    state.mercadoSubtab = 'negociaciones';
    await abrirSala(state.sala.id);
    toast(`Puja de ${formatoDinero(monto)} enviada a ${clubOrigen.nombre}`);
  };
}

async function responderOfertaRecibida(ofertaId, aceptar) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const oferta = state.ofertas.find((o) => o.id === ofertaId);
  if (!club || !oferta || oferta.club_origen_id !== club.id) return;

  if (aceptar) {
    const plantilla = state.jugadores.filter((j) => j.club_id === club.id && !j.retirado);
    if (plantilla.length <= 11) {
      toast('Debes conservar al menos 11 futbolistas en tu club.', 'error');
      return;
    }
    const competidoras = state.ofertas.filter(
      (o) => o.jugador_id === oferta.jugador_id && o.id !== oferta.id && o.estado === 'PENDIENTE'
    );
    const updates = [
      { id: oferta.id, estado: 'ACEPTADA', mensaje: 'Aceptada por el club vendedor; falta confirmar nombre y firma.' },
      ...competidoras.map((c) => ({ id: c.id, estado: 'RECHAZADA', mensaje: 'Superada por otra puja aceptada' })),
    ];
    await db.actualizarLote('ofertas_fichajes', updates);
    await abrirSala(state.sala.id);
    toast('Oferta aceptada. El club comprador ya puede concretar el fichaje.');
  } else {
    await db.actualizarPorId('ofertas_fichajes', oferta.id, { estado: 'RECHAZADA' });
    await abrirSala(state.sala.id);
    toast('Puja rechazada.');
  }
}

function concretarCompraOfertaAceptada(ofertaId) {
  const oferta = state.ofertas.find((o) => o.id === ofertaId);
  if (!oferta || oferta.estado !== 'ACEPTADA' || oferta.club_ofertante_id !== state.miClubId) return;
  abrirModalConcretarCompra({
    jugadorId: oferta.jugador_id,
    clubOrigenId: oferta.club_origen_id,
    precio: oferta.monto_oferta,
    ofertaId: oferta.id,
    titulo: 'Puja Ganada · Editar Nombre y Firmar',
  });
}

function abrirModalNegociarCatalogoJugador(catPlayerId, catClubCodigo) {
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const catClub = catalogoClubPorCodigo(catClubCodigo);
  if (!miClub || !catClub) return;

  const { fichados, vendidos } = obtenerConfigSalaCatalogo();
  if (fichados.has(catPlayerId)) {
    toast('Este futbolista ya fue fichado en esta sala.', 'error');
    return;
  }

  let catJug = (catClub.jugadores || []).find((p) => p.id === catPlayerId);
  let esVendidoPrevio = false;
  if (!catJug) {
    catJug = vendidos.find((v) => v.id === catPlayerId && v.club_codigo === catClubCodigo);
    esVendidoPrevio = Boolean(catJug);
  }
  if (!catJug) return;

  const repEval = evaluarReputacionFichaje(miClub, catJug, { catClub });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  const valorBase = catJug.valor || calcularValorJugador(catJug.media, catJug.edad);
  const factorMedia = 1.15 + Math.max(0, catJug.media - 70) * 0.018;
  const repClub = catClub.reputacion || catClub.ranking || 76;
  const factorRep = repClub >= 88 ? 1.05 : repClub >= 80 ? 1.01 : 0.96;
  const reservaMinima = Math.max(250000, Math.round((valorBase * factorMedia * factorRep) / 50000) * 50000);
  let pretensionActual = Math.round((reservaMinima * 1.2) / 50000) * 50000;
  let rondasRestantes = 3;
  let estadoTexto = `${catClub.nombre} (${catClub.pais}${catClub.division === 'SEGUNDA' ? ' · 2ª Div.' : ''}) solicita ${formatoDinero(pretensionActual)} por ${catJug.nombre}.`;

  const renderDialog = () => {
    const sugerido = Math.min(miClub.presupuesto, Math.round((valorBase * 1.18) / 50000) * 50000);
    const html = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p class="text-xs text-amber-400 font-semibold">Negociación Internacional · ${esc(catClub.pais)} · ${esc(catClub.liga || '')} · Rep ${repClub} (${rondasRestantes} intento(s))</p>
            <h3 class="font-display text-2xl font-bold text-white">${esc(catClub.nombre)}</h3>
          </div>
          <button id="cerrar-modal-neg-cat" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
        </div>

        <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between">
          <div>
            <p class="font-semibold text-white">${esc(catJug.nombre)}</p>
            <p class="text-xs text-slate-400 tabular-nums">${catJug.posicion} · ${catJug.edad} años · ${catJug.media} MED · Pot ${catJug.potencial}</p>
          </div>
          <div class="text-right">
            <p class="text-xs text-slate-400">Valoración</p>
            <p class="font-mono font-bold text-slate-200 tabular-nums">${formatoDinero(valorBase)}</p>
          </div>
        </div>

        <div class="p-3 rounded-xl bg-canvas border border-amber-500/25 text-xs text-amber-200">
          ${esc(estadoTexto)}
        </div>

        <div>
          <div class="flex justify-between text-xs mb-1.5 tabular-nums">
            <label for="inp-oferta-cat" class="font-semibold text-slate-300">Tu Oferta Económica</label>
            <span class="text-slate-400">Caja: <strong class="text-emerald-400">${formatoDinero(miClub.presupuesto)}</strong></span>
          </div>
          <input
            id="inp-oferta-cat"
            type="number"
            step="50000"
            min="100000"
            max="${miClub.presupuesto}"
            value="${Math.max(100000, sugerido)}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
          />
          <div class="flex gap-2 mt-2">
            <button type="button" data-monto="${Math.round((valorBase * 1.15) / 50000) * 50000}" class="btn-preset-cat flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-slate-300 tabular-nums">115% (${formatoDinero(Math.round((valorBase * 1.15) / 50000) * 50000)})</button>
            <button type="button" data-monto="${pretensionActual}" class="btn-preset-cat flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-emerald-300 tabular-nums">Igualar (${formatoDinero(pretensionActual)})</button>
          </div>
        </div>

        <div class="flex gap-2">
          <button id="btn-cancel-neg-cat" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Retirarse</button>
          <button id="btn-enviar-neg-cat" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">Enviar Oferta</button>
        </div>
      </div>
    `;

    abrirModal(html);
    document.getElementById('cerrar-modal-neg-cat').onclick = cerrarModal;
    document.getElementById('btn-cancel-neg-cat').onclick = cerrarModal;
    document.querySelectorAll('.btn-preset-cat').forEach((b) => {
      b.onclick = () => {
        document.getElementById('inp-oferta-cat').value = Math.min(miClub.presupuesto, Number(b.dataset.monto));
      };
    });

    document.getElementById('btn-enviar-neg-cat').onclick = () => {
      const monto = Math.round(Number(document.getElementById('inp-oferta-cat').value || 0));
      if (monto <= 0 || monto > miClub.presupuesto) {
        toast('Monto inválido o superior a tu presupuesto.', 'error');
        return;
      }
      if (monto >= reservaMinima) {
        toast(`${catClub.nombre} aceptó ${formatoDinero(monto)}. ¡Edita su nombre para firmar!`);
        abrirModalConcretarCompraCatalogo({
          catJug,
          catClub,
          precio: monto,
          esVendidoPrevio,
        });
        return;
      }

      rondasRestantes--;
      if (rondasRestantes <= 0) {
        cerrarModal();
        toast(`${catClub.nombre} dio por terminada la negociación por ${catJug.nombre}.`, 'error');
        return;
      }

      pretensionActual = Math.max(reservaMinima, Math.round(((pretensionActual + reservaMinima) / 2) / 50000) * 50000);
      estadoTexto =
        monto < reservaMinima * 0.85
          ? `Oferta rechazada (${formatoDinero(monto)}). ${catClub.nombre} pide ${formatoDinero(pretensionActual)}.`
          : `Oferta cercana. Exigen ${formatoDinero(pretensionActual)} para cerrar el pase.`;
      renderDialog();
    };
  };

  renderDialog();
}

function abrirModalConcretarCompraCatalogo({ catJug, catClub, precio, esVendidoPrevio = false }) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !catJug || !catClub) return;

  const montoFinal = Math.max(50000, Math.round(precio || catJug.valor || 500000));
  const puedePagar = club.presupuesto >= montoFinal;
  const restante = club.presupuesto - montoFinal;

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Transferencia Internacional · ${esc(catClub.nombre)} (${esc(catClub.pais)})</p>
          <h3 class="font-display text-2xl font-bold text-white">Editar Nombre y Firmar</h3>
        </div>
        <button id="cerrar-modal-cat-buy" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between">
        <div>
          <p class="font-semibold text-white">${esc(catJug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${catJug.posicion} · ${catJug.edad} años · ${catJug.media} MED · Pot ${catJug.potencial}</p>
        </div>
        <div class="text-right">
          <p class="text-xs text-slate-400">Traspaso Acordado</p>
          <p class="font-mono font-bold text-emerald-400 tabular-nums">${formatoDinero(montoFinal)}</p>
        </div>
      </div>

      <div class="flex justify-between text-xs px-1 tabular-nums">
        <span class="text-slate-400">Presupuesto actual: <strong class="text-white">${formatoDinero(club.presupuesto)}</strong></span>
        <span class="${puedePagar ? 'text-emerald-400' : 'text-rose-400'}">
          Saldo tras firma: <strong>${formatoDinero(restante)}</strong>
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div class="sm:col-span-2">
          <label for="input-nombre-fichaje-cat" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Editar nombre del jugador al concretar
          </label>
          <input
            id="input-nombre-fichaje-cat"
            type="text"
            maxlength="42"
            value="${esc(catJug.nombre)}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500"
            placeholder="Nombre personalizado en tu club"
          />
          <p class="text-[11px] text-slate-400 mt-1">Se transferirá desde el catálogo mundial a tu plantilla.</p>
        </div>
        <div>
          <label for="sel-contrato-fichaje-cat" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Contrato
          </label>
          <select id="sel-contrato-fichaje-cat" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="1">1 año</option>
            <option value="2">2 años</option>
            <option value="3" selected>3 años</option>
            <option value="4">4 años</option>
          </select>
        </div>
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancel-cat-buy" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button
          id="btn-confirm-cat-buy"
          ${puedePagar ? '' : 'disabled'}
          class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold"
        >
          ${puedePagar ? 'Confirmar Fichaje' : 'Presupuesto Insuficiente'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-cat-buy').onclick = cerrarModal;
  document.getElementById('btn-cancel-cat-buy').onclick = cerrarModal;

  const inputNombre = document.getElementById('input-nombre-fichaje-cat');
  inputNombre.focus();
  inputNombre.select();

  document.getElementById('btn-confirm-cat-buy').onclick = async () => {
    if (!puedePagar) return;
    const btn = document.getElementById('btn-confirm-cat-buy');
    btn.disabled = true;

    const { fichados } = obtenerConfigSalaCatalogo();
    if (!esVendidoPrevio && fichados.has(catJug.id)) {
      toast('Otro mánager de la sala acaba de fichar a este jugador.', 'error');
      cerrarModal();
      return;
    }

    const nuevoNombre = inputNombre.value.trim() || catJug.nombre;
    const aniosContrato = clampNum(Number(document.getElementById('sel-contrato-fichaje-cat').value || 3), 1, 4);
    const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === club.id).map((p) => p.dorsal));
    let dorsalLibre = catJug.dorsal && !dorsalesUsados.has(catJug.dorsal) ? catJug.dorsal : 1;
    while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;

    const secCat = generarAtributosSecundarios({
      nombre: nuevoNombre,
      posicion: catJug.posicion,
      media: catJug.media,
      dorsal: dorsalLibre,
    });
    const nuevoJugador = {
      id: uuid(),
      sala_id: state.sala.id,
      club_id: club.id,
      nombre: nuevoNombre,
      posicion: catJug.posicion,
      edad: catJug.edad,
      media: catJug.media,
      potencial: catJug.potencial,
      valor: catJug.valor || calcularValorJugador(catJug.media, catJug.edad),
      dorsal: dorsalLibre,
      titular: false,
      en_mercado: false,
      es_canterano: false,
      retirado: false,
      velocidad: catJug.velocidad ?? secCat.velocidad,
      altura: catJug.altura ?? secCat.altura,
      tecnica: catJug.tecnica ?? secCat.tecnica,
      forma: 4,
      animo: 4,
      salario: calcularSalarioEsperado(catJug.media, catJug.edad),
      anios_contrato: aniosContrato,
      minutos_temporada: 0,
    };

    await db.actualizarPorId('clubes', club.id, { presupuesto: club.presupuesto - montoFinal });
    await db.insertar('jugadores', nuevoJugador);
    await db.insertar(
      'movimientos_financieros',
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'FICHAJE',
        `Fichaje internacional: ${nuevoNombre} (${catClub.nombre} · ${catClub.pais})`,
        -montoFinal
      )
    );
    await registrarCambioCatalogoSala(
      esVendidoPrevio ? { quitarVendidoId: catJug.id } : { agregarFichadoId: catJug.id }
    );

    cerrarModal();
    await abrirSala(state.sala.id);
    toast(`¡${nuevoNombre} llegó desde ${catClub.nombre} (${catClub.pais})!`);
  };
}

async function contratarEntrenador(entrenadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  let dt = state.entrenadores.find((e) => e.id === entrenadorId && e.en_mercado);
  let esCatalogo = false;
  let catClubOrigen = null;

  if (!dt && String(entrenadorId).startsWith('cat_dt_')) {
    const clubesCat = state.catalogo?.clubes || [];
    for (const cc of clubesCat) {
      if (cc.entrenador?.id === entrenadorId) {
        dt = cc.entrenador;
        catClubOrigen = cc;
        esCatalogo = true;
        break;
      }
    }
    if (!dt) {
      const paisDts = Object.values(state.catalogo?.directores_tecnicos_por_pais || {}).flat();
      const dtPaisEncontrado = paisDts.find((d) => d.id === entrenadorId);
      if (dtPaisEncontrado) {
        dt = dtPaisEncontrado;
        esCatalogo = true;
      }
    }
    const { fichados } = obtenerConfigSalaCatalogo();
    if (dt && fichados.has(dt.id)) {
      toast('Este Director Técnico ya dirige en esta sala.', 'error');
      return;
    }
  }

  if (!dt) return;
  if (club.presupuesto < dt.costo_fichaje) {
    toast('Presupuesto insuficiente para contratar a este Director Técnico.', 'error');
    return;
  }

  const dtAnterior = club.entrenador;
  const updatesEntrenadores = [];
  if (!esCatalogo) {
    updatesEntrenadores.push({ id: dt.id, club_id: club.id, en_mercado: false });
  }
  if (dtAnterior?.id) {
    const existePrev = state.entrenadores.find((e) => e.id === dtAnterior.id);
    if (existePrev) updatesEntrenadores.push({ id: existePrev.id, club_id: null, en_mercado: true });
  }

  const nuevoPerfilDt = {
    id: dt.id,
    nombre: dt.nombre,
    nacionalidad: dt.nacionalidad,
    estrellas: dt.estrellas,
    estilo_preferido: dt.estilo_preferido,
  };

  if (updatesEntrenadores.length > 0) await db.actualizarLote('entrenadores', updatesEntrenadores);
  await db.actualizarPorId('clubes', club.id, {
    presupuesto: club.presupuesto - dt.costo_fichaje,
    entrenador: nuevoPerfilDt,
  });
  await db.insertar(
    'movimientos_financieros',
    crearMovimiento(
      state.sala.id,
      club.id,
      state.sala.temporada_actual,
      'ENTRENADOR',
      `Contratación DT ${dt.nombre} (${dt.estrellas}★${catClubOrigen ? ` · ${catClubOrigen.nombre}` : dt.pais_liga ? ` · ${dt.pais_liga}` : ''})`,
      -dt.costo_fichaje
    )
  );
  if (esCatalogo) {
    await registrarCambioCatalogoSala({ agregarFichadoId: dt.id });
  }

  await abrirSala(state.sala.id);
  toast(`¡${dt.nombre} (${dt.estrellas}★) asumió como nuevo DT de ${club.nombre}!`);
}

async function venderJugador(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id);
  if (!club || !jug) return;
  const plantilla = state.jugadores.filter((j) => j.club_id === club.id && !j.retirado);
  if (plantilla.length <= 11) {
    toast('Debes mantener al menos 11 jugadores en tu plantilla.', 'error');
    return;
  }

  if (!state.catalogo?.clubes?.length) await cargarCatalogoMundial();
  abrirModalVentaJugador(jug, club);
}

function abrirModalVentaJugador(jug, club) {
  const clubesCatalogo = (state.catalogo?.clubes || []).slice();
  // Seleccionar 3 clubes compradores del catálogo mundial acordes al nivel del futbolista
  const compatibles = clubesCatalogo
    .map((c) => {
      const nivelClub = c.media_general || c.ranking || 76;
      return {
        club: c,
        distancia: Math.abs(nivelClub - Math.min(89, jug.media + 5)) + Math.random() * 6,
      };
    })
    .sort((a, b) => a.distancia - b.distancia)
    .slice(0, 3);

  const ofertasGlobales = compatibles.map((item, idx) => {
    const mult = 0.94 + idx * 0.06 + (jug.edad <= 23 ? 0.06 : 0);
    const monto = Math.max(150000, Math.round((jug.valor * mult) / 50000) * 50000);
    return { club: item.club, monto };
  });
  const ingresoLocal = Math.max(100000, Math.round((jug.valor * 0.85) / 50000) * 50000);

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Mercado Internacional · 13 Países</p>
          <h3 class="font-display text-2xl font-bold text-white">Ofertas por ${esc(jug.nombre)}</h3>
        </div>
        <button id="cerrar-modal-venta" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between">
        <div>
          <p class="font-semibold text-white">${esc(jug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad} años · ${jug.media} MED · Pot ${jug.potencial}</p>
        </div>
        <div class="text-right">
          <p class="text-xs text-slate-400">Valoración</p>
          <p class="font-mono font-bold text-white tabular-nums">${formatoDinero(jug.valor)}</p>
        </div>
      </div>

      <div class="space-y-2">
        <p class="text-xs font-semibold text-slate-300">Ofertas de Clubes del Catálogo Mundial</p>
        ${ofertasGlobales
          .map(
            (of, idx) => `
            <button data-oferta-idx="${idx}" class="btn-aceptar-venta-cat w-full min-h-[54px] p-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-emerald-500/30 flex items-center justify-between gap-3 text-left transition-colors">
              <div class="min-w-0">
                <p class="text-sm font-semibold text-white truncate">${esc(of.club.nombre)}</p>
                <p class="text-xs text-slate-400 truncate">${esc(of.club.pais)} · ${esc(of.club.liga || '')}${of.club.reputacion ? ` · Rep ${of.club.reputacion}` : ''}</p>
              </div>
              <span class="font-mono text-sm font-bold text-emerald-400 tabular-nums shrink-0">+${formatoDinero(of.monto)}</span>
            </button>`
          )
          .join('')}

        <button id="btn-venta-libre-local" class="w-full min-h-[48px] p-3 rounded-xl bg-canvas hover:bg-panel border border-white/10 flex items-center justify-between gap-3 text-left transition-colors">
          <div>
            <p class="text-xs font-semibold text-slate-200">Rescindir y Liberar al Mercado Local</p>
            <p class="text-[11px] text-slate-400">Queda disponible como Agente Libre en Argentina (85%)</p>
          </div>
          <span class="font-mono text-xs font-bold text-amber-300 tabular-nums shrink-0">+${formatoDinero(ingresoLocal)}</span>
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-venta').onclick = cerrarModal;

  document.querySelectorAll('.btn-aceptar-venta-cat').forEach((b) => {
    b.onclick = async () => {
      const of = ofertasGlobales[Number(b.dataset.ofertaIdx)];
      if (!of) return;
      b.disabled = true;

      await db.actualizarPorId('clubes', club.id, { presupuesto: club.presupuesto + of.monto });
      await db.actualizarPorId('jugadores', jug.id, {
        club_id: null,
        en_mercado: false,
        titular: false,
        retirado: true,
      });
      await db.insertar(
        'movimientos_financieros',
        crearMovimiento(
          state.sala.id,
          club.id,
          state.sala.temporada_actual,
          'VENTA',
          `Venta de ${jug.nombre} a ${of.club.nombre} (${of.club.pais})`,
          of.monto
        )
      );
      await registrarCambioCatalogoSala({
        agregarVendido: {
          id: `cat_sold_${jug.id}`,
          nombre: jug.nombre,
          posicion: jug.posicion,
          edad: jug.edad,
          media: jug.media,
          potencial: jug.potencial,
          valor: jug.valor,
          dorsal: jug.dorsal || 19,
          club_codigo: of.club.codigo,
        },
      });

      cerrarModal();
      await abrirSala(state.sala.id);
      toast(`${jug.nombre} vendido a ${of.club.nombre} (${of.club.pais}) por ${formatoDinero(of.monto)}`);
    };
  });

  document.getElementById('btn-venta-libre-local').onclick = async () => {
    await db.actualizarPorId('clubes', club.id, { presupuesto: club.presupuesto + ingresoLocal });
    await db.actualizarPorId('jugadores', jug.id, { club_id: null, en_mercado: true, titular: false });
    await db.insertar(
      'movimientos_financieros',
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'VENTA',
        `Venta de ${jug.nombre} al mercado local`,
        ingresoLocal
      )
    );
    cerrarModal();
    await abrirSala(state.sala.id);
    toast(`${jug.nombre} liberado al mercado por ${formatoDinero(ingresoLocal)}`);
  };
}

// ============================================================================
// ACCIONES DE FINANZAS, ESTADIO Y PATROCINIOS
// ============================================================================
async function iniciarObraEstadio(area) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const infoArea = ESTADIO_AREAS[area];
  if (!club || !infoArea) return;

  const estCfg = normalizarEstadioConfig(club);
  if (estCfg.obras.some((o) => o.area === area)) {
    toast(`Ya hay una obra en curso en ${infoArea.nombre}.`, 'error');
    return;
  }

  const nivelActual = estCfg[area] || 1;
  if (nivelActual >= 5) {
    toast(`${infoArea.nombre} ya está al nivel máximo.`, 'error');
    return;
  }

  const siguiente = infoArea.niveles[nivelActual];
  if (!siguiente) return;
  if (club.presupuesto < siguiente.costo) {
    toast('Presupuesto insuficiente para iniciar esta obra.', 'error');
    return;
  }

  estCfg.obras.push({
    area,
    nivel_destino: siguiente.nivel,
    jornadas_restantes: siguiente.fechas,
    jornadas_totales: siguiente.fechas,
  });

  await db.actualizarPorId('clubes', club.id, {
    presupuesto: club.presupuesto - siguiente.costo,
    estadio_config: estCfg,
  });
  await db.insertar(
    'movimientos_financieros',
    crearMovimiento(
      state.sala.id,
      club.id,
      state.sala.temporada_actual,
      'ESTADIO',
      `Obra ${infoArea.nombre} Nv.${siguiente.nivel} (${siguiente.fechas} fechas)`,
      -siguiente.costo
    )
  );
  await abrirSala(state.sala.id);
  toast(`Obra iniciada: ${infoArea.nombre} Nv.${siguiente.nivel} (${siguiente.fechas} fechas)`);
}

async function firmarPatrocinio(ofertaId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const div = state.competiciones.find((c) => c.id === club.liga_id)?.codigo_externo || 'PRIMERA_NACIONAL';
  const pat = normalizarPatrocinio(club, div, state.sala.temporada_actual);
  if (pat.activo) {
    toast('Ya tienes un patrocinador firmado para esta temporada.', 'error');
    return;
  }
  const elegida = pat.ofertas.find((o) => o.id === ofertaId);
  if (!elegida) return;

  await db.actualizarPorId('clubes', club.id, {
    patrocinio: { activo: elegida, ofertas: pat.ofertas },
  });
  await abrirSala(state.sala.id);
  toast(`Patrocinio firmado con ${elegida.nombre} (${formatoDinero(elegida.pago_por_partido)}/partido)`);
}

// ============================================================================
// ACCIONES DE TÁCTICA Y ALINEACIÓN
// ============================================================================
async function intercambiarTitularSuplente(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club.id && !j.retirado);
  if (!jug) return;

  if (!state.tacticaSeleccionadoId) {
    state.tacticaSeleccionadoId = jug.id;
    renderTactica();
    return;
  }

  if (state.tacticaSeleccionadoId === jug.id) {
    state.tacticaSeleccionadoId = null;
    renderTactica();
    return;
  }

  const otro = state.jugadores.find((j) => j.id === state.tacticaSeleccionadoId && j.club_id === club.id);
  if (!otro) {
    state.tacticaSeleccionadoId = null;
    renderTactica();
    return;
  }

  if (otro.titular !== jug.titular) {
    await db.actualizarLote('jugadores', [
      { id: otro.id, titular: !otro.titular },
      { id: jug.id, titular: !jug.titular },
    ]);
    state.tacticaSeleccionadoId = null;
    await abrirSala(state.sala.id);
    toast(`Cambio realizado: ${jug.titular ? otro.nombre : jug.nombre} entra al XI`);
  } else {
    state.tacticaSeleccionadoId = jug.id;
    renderTactica();
  }
}

async function renovarContratoJugador(jugadorId, { anios = 2, recargar = true } = {}) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jugRaw) return false;
  const jug = normalizarAtributosJugador(jugRaw);
  const duracion = clampNum(Math.round(Number(anios || 2)), 1, 4);
  const nuevoContrato = clampNum(Math.max(duracion, jug.anios_contrato <= 1 ? duracion : jug.anios_contrato + 1), 1, 4);
  const nuevoSalario = Math.max(jug.salario, jug.salarioEsperado);
  const primaFirma = Math.max(25000, Math.round((nuevoSalario * 2) / 5000) * 5000);
  if (club.presupuesto < primaFirma) {
    toast(`Necesitas ${formatoDinero(primaFirma)} de prima para renovar el contrato.`, 'error');
    return false;
  }

  const nuevoAnimo = Math.min(5, jug.animo + 2);
  await db.actualizarPorId('jugadores', jug.id, {
    salario: nuevoSalario,
    animo: nuevoAnimo,
    anios_contrato: nuevoContrato,
  });
  await db.actualizarPorId('clubes', club.id, {
    presupuesto: club.presupuesto - primaFirma,
  });
  await registrarMovimientoFinanciero(
    club.id,
    'SALARIO_RENOVACION',
    -primaFirma,
    `Renovación de ${jug.nombre} (${nuevoContrato} años · ${formatoDinero(nuevoSalario)}/fecha)`
  );

  jugRaw.salario = nuevoSalario;
  jugRaw.animo = nuevoAnimo;
  jugRaw.anios_contrato = nuevoContrato;
  club.presupuesto = club.presupuesto - primaFirma;

  if (recargar) {
    cerrarModal();
    await abrirSala(state.sala.id);
  }
  toast(`Contrato renovado: ${jug.nombre} firma por ${nuevoContrato} año(s) (${formatoDinero(nuevoSalario)}/fecha)`);
  return true;
}

function abrirModalFichaJugador(jugadorOrId, { catClub = null, esCatalogo = false } = {}) {
  const raw =
    typeof jugadorOrId === 'string'
      ? state.jugadores.find((x) => x.id === jugadorOrId)
      : jugadorOrId;
  if (!raw) return;

  const j = normalizarAtributosJugador(raw);
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const esMio = !esCatalogo && Boolean(miClub) && j.club_id === miClub.id;
  const clubDueno = esCatalogo
    ? catClub
    : j.club_id
    ? state.clubes.find((c) => c.id === j.club_id)
    : null;
  const esLibre = !esCatalogo && !j.club_id && j.en_mercado;

  const fArrow = indicadorFlechaEstado(j.forma, 'forma');
  const aArrow = indicadorFlechaEstado(j.animo, 'animo');
  const valorEstimado = j.valor || calcularValorJugador(j.media, j.edad);
  const salarioPedidoLibre = calcularSalarioAgenteLibre(j.media, j.edad);
  const malPago = j.salario < j.salarioEsperado * 0.88;
  const sinMinutos = esMio && !j.titular;
  const repEval = !esMio && miClub
    ? evaluarReputacionFichaje(miClub, j, {
        clubOrigen: esCatalogo ? null : clubDueno,
        catClub: esCatalogo ? catClub : null,
      })
    : { aceptado: true, motivo: '' };

  let notaAnimo = 'Cómodo con su rol y salario actual.';
  if (malPago && sinMinutos) {
    notaAnimo = 'Su ánimo cae por cobrar por debajo de su nivel y jugar poco.';
  } else if (malPago) {
    notaAnimo = `Cobra por debajo del salario acorde a su media (${formatoDinero(j.salarioEsperado)}/fecha).`;
  } else if (sinMinutos && j.animo <= 2) {
    notaAnimo = 'Inquieto por ser suplente habitual y perder rodaje.';
  } else if (j.animo >= 4) {
    notaAnimo = 'Muy motivado tras los últimos resultados y su participación.';
  }

  const primaRenovacion = Math.max(25000, Math.round((Math.max(j.salario, j.salarioEsperado) * 2) / 5000) * 5000);
  const contratoLabel = esLibre
    ? 'Agente Libre (0 años)'
    : esCatalogo
    ? 'Con club internacional'
    : `${j.anios_contrato} año${j.anios_contrato === 1 ? '' : 's'}${j.anios_contrato <= 1 ? ' · Por vencer' : ''}`;

  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div class="min-w-0">
          <p class="text-xs font-semibold text-emerald-400">
            ${esc(j.posicion)} · ${j.edad} años · ${clubDueno ? esc(clubDueno.nombre) : 'Agente Libre'}${j.es_canterano ? ' · Inferiores' : ''}
          </p>
          <h3 class="font-display text-2xl font-bold text-white leading-tight mt-0.5">${esc(j.nombre)}</h3>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <div class="px-2.5 py-1.5 rounded-xl bg-panel border border-white/10 text-center tabular-nums">
            <p class="text-[10px] text-slate-400">MED</p>
            <p class="font-mono text-base font-bold text-emerald-400">${j.media}</p>
          </div>
          <button id="cerrar-modal-ficha" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel hover:bg-slate-700 text-slate-300">✕</button>
        </div>
      </div>

      <!-- Atributos ocultos/secundarios revelados en la ficha -->
      <div class="p-4 rounded-2xl bg-panel/70 border border-white/10 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h4 class="text-xs font-semibold text-slate-200">Atributos Técnicos y Físicos</h4>
          <span class="text-[11px] text-slate-400 tabular-nums">Potencial ${j.potencial || j.media}</span>
        </div>

        <div class="space-y-2.5">
          <div>
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-slate-300">Velocidad <span class="text-[11px] text-slate-500">· clave en Contragolpe</span></span>
              <span class="font-mono font-bold text-white tabular-nums">${j.velocidad}/99</span>
            </div>
            <div class="h-2 rounded-full bg-canvas overflow-hidden">
              <div class="h-full bg-emerald-500" style="width: ${j.velocidad}%"></div>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-slate-300">Técnica <span class="text-[11px] text-slate-500">· clave en Toque</span></span>
              <span class="font-mono font-bold text-white tabular-nums">${j.tecnica}/99</span>
            </div>
            <div class="h-2 rounded-full bg-canvas overflow-hidden">
              <div class="h-full bg-sky-400" style="width: ${j.tecnica}%"></div>
            </div>
          </div>

          <div class="flex items-center justify-between pt-1 border-t border-white/5 text-xs">
            <span class="text-slate-300">Altura <span class="text-[11px] text-slate-500">· clave en Juego Directo / Centros</span></span>
            <span class="font-mono font-bold text-amber-300 tabular-nums">${j.altura} cm</span>
          </div>
        </div>
      </div>

      <!-- Indicadores de Forma Física y Estado de Ánimo -->
      <div class="grid grid-cols-2 gap-3">
        <div class="p-3.5 rounded-xl bg-panel/60 border border-white/10 space-y-1">
          <p class="text-[11px] text-slate-400">Forma Física</p>
          <p class="text-sm font-bold ${fArrow.color} flex items-center gap-1.5">
            <span class="font-mono text-lg leading-none">${fArrow.simbolo}</span>
            <span>${esc(fArrow.etiqueta)}</span>
          </p>
          <p class="text-[11px] text-slate-500 tabular-nums">Rodaje temporada: ${j.minutos_temporada || 0} min</p>
        </div>
        <div class="p-3.5 rounded-xl bg-panel/60 border border-white/10 space-y-1">
          <p class="text-[11px] text-slate-400">Estado de Ánimo</p>
          <p class="text-sm font-bold ${aArrow.color} flex items-center gap-1.5">
            <span class="font-mono text-lg leading-none">${aArrow.simbolo}</span>
            <span>${esc(aArrow.etiqueta)}</span>
          </p>
          <p class="text-[11px] text-slate-500">${j.titular ? 'Titular habitual' : 'Suplente'}</p>
        </div>
      </div>

      <p class="text-xs text-slate-300 px-1">${esc(notaAnimo)}</p>

      <!-- Valor, Contrato y Salario -->
      <div class="p-3.5 rounded-xl bg-canvas/80 border border-white/10 grid grid-cols-3 gap-2 tabular-nums">
        <div>
          <p class="text-[11px] text-slate-400">${esLibre ? 'Traspaso' : 'Valor'}</p>
          <p class="font-mono text-sm font-bold ${esLibre ? 'text-emerald-400' : 'text-white'}">${esLibre ? '$0 (Libre)' : formatoDinero(valorEstimado)}</p>
        </div>
        <div class="text-center">
          <p class="text-[11px] text-slate-400">Contrato</p>
          <p class="text-xs font-bold ${j.anios_contrato <= 1 && !esCatalogo ? 'text-amber-300' : 'text-slate-200'} mt-0.5">${esc(contratoLabel)}</p>
        </div>
        <div class="text-right">
          <p class="text-[11px] text-slate-400">${esLibre ? 'Sueldo Pedido' : 'Salario/Fecha'}</p>
          <p class="font-mono text-sm font-bold ${esLibre || malPago ? 'text-amber-300' : 'text-emerald-400'}">${formatoDinero(esLibre ? salarioPedidoLibre : j.salario)}</p>
        </div>
      </div>

      ${
        !repEval.aceptado
          ? `<div class="p-3 rounded-xl bg-rose-950/35 border border-rose-500/35 text-xs text-rose-200">
              ${esc(repEval.motivo)}
            </div>`
          : ''
      }

      <!-- Acciones según pertenencia -->
      <div class="flex flex-col sm:flex-row gap-2 pt-1">
        ${
          esMio
            ? `
              ${
                j.anios_contrato <= 2 || malPago || j.animo <= 3
                  ? `<button id="btn-ficha-renovar-2" class="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                      Renovar +2 años (${formatoDinero(primaRenovacion)})
                    </button>
                    <button id="btn-ficha-renovar-3" class="min-h-[44px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                      +3 años
                    </button>`
                  : ''
              }
              <button id="btn-ficha-vender" class="flex-1 min-h-[44px] px-3 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-rose-200 text-xs font-semibold">
                Escuchar Ofertas / Vender
              </button>
            `
            : esCatalogo
            ? `<button id="btn-ficha-neg-cat" ${repEval.aceptado ? '' : 'disabled'} class="w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold">
                ${repEval.aceptado ? 'Negociar Fichaje' : 'Reputación Insuficiente'}
              </button>`
            : esLibre
            ? `<button id="btn-ficha-fichar-libre" ${repEval.aceptado ? '' : 'disabled'} class="w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold">
                ${repEval.aceptado ? 'Fichar Libre ($0) y Editar Nombre' : 'Reputación Insuficiente'}
              </button>`
            : `<button id="btn-ficha-ofertar" ${repEval.aceptado ? '' : 'disabled'} class="w-full min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold">
                ${repEval.aceptado ? 'Negociar / Pujar por Jugador' : 'Reputación Insuficiente'}
              </button>`
        }
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-ficha').onclick = cerrarModal;

  const btnRenovar2 = document.getElementById('btn-ficha-renovar-2');
  if (btnRenovar2) btnRenovar2.onclick = () => renovarContratoJugador(j.id, { anios: 2, recargar: true });

  const btnRenovar3 = document.getElementById('btn-ficha-renovar-3');
  if (btnRenovar3) btnRenovar3.onclick = () => renovarContratoJugador(j.id, { anios: 3, recargar: true });

  const btnVender = document.getElementById('btn-ficha-vender');
  if (btnVender) {
    btnVender.onclick = () => {
      cerrarModal();
      venderJugador(j.id);
    };
  }

  const btnNegCat = document.getElementById('btn-ficha-neg-cat');
  if (btnNegCat && catClub) {
    btnNegCat.onclick = () => {
      cerrarModal();
      abrirModalNegociarCatalogoJugador(j.id, catClub.codigo);
    };
  }

  const btnFicharLibre = document.getElementById('btn-ficha-fichar-libre');
  if (btnFicharLibre) {
    btnFicharLibre.onclick = () => {
      cerrarModal();
      abrirModalCompraJugador(j.id);
    };
  }

  const btnOfertar = document.getElementById('btn-ficha-ofertar');
  if (btnOfertar) {
    btnOfertar.onclick = () => {
      cerrarModal();
      abrirModalOfertarJugador(j.id);
    };
  }
}

async function invertirOjeadoresJuveniles() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  const estCfg = normalizarEstadioConfig(club);
  const juvCfg = normalizarJuvenilesConfig(club);
  if (juvCfg.nivel_ojeadores >= 5) {
    toast('Tu red de ojeadores ya alcanzó el nivel máximo (5/5).');
    return;
  }

  const nivelActualInfo = OJEADORES_NIVELES[juvCfg.nivel_ojeadores];
  const costo = nivelActualInfo.costoMejora;
  if (club.presupuesto < costo) {
    toast(`Necesitas ${formatoDinero(costo)} para ampliar la red de ojeadores.`, 'error');
    return;
  }

  const nuevoNivel = juvCfg.nivel_ojeadores + 1;
  const nuevasPromesas = generarPromesasJuveniles(nuevoNivel, 3);
  const nuevoEstCfg = {
    ...estCfg,
    juveniles: {
      ...juvCfg,
      nivel_ojeadores: nuevoNivel,
      promesas: nuevasPromesas,
    },
  };

  await db.actualizarPorId('clubes', club.id, {
    presupuesto: club.presupuesto - costo,
    estadio_config: nuevoEstCfg,
  });
  await registrarMovimientoFinanciero(
    club.id,
    'CANTERA_OJEADORES',
    -costo,
    `Inversión en ojeadores Nv. ${nuevoNivel} (${OJEADORES_NIVELES[nuevoNivel].nombre})`
  );
  await abrirSala(state.sala.id);
  toast(`¡Ojeadores mejorados a Nv. ${nuevoNivel}: ${OJEADORES_NIVELES[nuevoNivel].nombre}!`);
}

async function buscarPromesasJuveniles() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  const estCfg = normalizarEstadioConfig(club);
  const juvCfg = normalizarJuvenilesConfig(club);
  const tempActual = state.sala.temporada_actual;
  const esGratis = juvCfg.ultima_busqueda_gratis_temp < tempActual;
  const nivelInfo = OJEADORES_NIVELES[juvCfg.nivel_ojeadores];
  const costo = esGratis ? 0 : nivelInfo.costoOjeo;

  if (!esGratis && club.presupuesto < costo) {
    toast(`Necesitas ${formatoDinero(costo)} para enviar ojeadores por nuevas promesas.`, 'error');
    return;
  }

  const nuevasPromesas = generarPromesasJuveniles(juvCfg.nivel_ojeadores, 3);
  const nuevoEstCfg = {
    ...estCfg,
    juveniles: {
      ...juvCfg,
      ultima_busqueda_gratis_temp: esGratis ? tempActual : juvCfg.ultima_busqueda_gratis_temp,
      promesas: nuevasPromesas,
    },
  };

  await db.actualizarPorId('clubes', club.id, {
    presupuesto: club.presupuesto - costo,
    estadio_config: nuevoEstCfg,
  });
  if (costo > 0) {
    await registrarMovimientoFinanciero(
      club.id,
      'CANTERA_OJEADORES',
      -costo,
      `Campaña de detección de juveniles (Nv. ${juvCfg.nivel_ojeadores})`
    );
  }
  await abrirSala(state.sala.id);
  toast(esGratis ? 'Tus ojeadores descubrieron 3 promesas (16–18 años) sin costo.' : 'Se descubrieron 3 nuevas promesas juveniles.');
}

function abrirModalFicharPromesaJuvenil(promesaId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  const estCfg = normalizarEstadioConfig(club);
  const juvCfg = normalizarJuvenilesConfig(club);
  const promesa = juvCfg.promesas.find((p) => p.id === promesaId);
  if (!promesa) return;

  const costo = Math.max(50000, Number(promesa.costo_fichaje || 120000));
  const puedePagar = club.presupuesto >= costo;

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Cantera · Ojeo Juvenil (16–18 años)</p>
          <h3 class="font-display text-2xl font-bold text-white">Incorporar Promesa</h3>
        </div>
        <button id="cerrar-modal-promesa" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between gap-3">
        <div>
          <p class="font-semibold text-white">${esc(promesa.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${promesa.posicion} · ${promesa.edad} años · ${promesa.media} MED · Potencial ${promesa.potencial}</p>
          <p class="text-[11px] text-slate-400 tabular-nums mt-0.5">Vel ${promesa.velocidad} · Téc ${promesa.tecnica} · ${promesa.altura} cm</p>
        </div>
        <div class="text-right shrink-0">
          <p class="text-xs text-slate-400">Prima / Beca</p>
          <p class="font-mono font-bold text-emerald-400 tabular-nums">${formatoDinero(costo)}</p>
        </div>
      </div>

      <div>
        <label for="inp-nombre-promesa" class="block text-xs font-semibold text-slate-300 mb-1.5">
          Nombre del juvenil en tu plantilla
        </label>
        <input
          id="inp-nombre-promesa"
          type="text"
          maxlength="42"
          value="${esc(promesa.nombre)}"
          class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500"
        />
        <p class="text-[11px] text-slate-400 mt-1">Firma por 4 temporadas con salario juvenil accesible.</p>
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancel-promesa" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-confirm-promesa" ${puedePagar ? '' : 'disabled'} class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold">
          ${puedePagar ? 'Subir al Plantel' : 'Presupuesto Insuficiente'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-promesa').onclick = cerrarModal;
  document.getElementById('btn-cancel-promesa').onclick = cerrarModal;

  const inp = document.getElementById('inp-nombre-promesa');
  inp.focus();
  inp.select();

  document.getElementById('btn-confirm-promesa').onclick = async () => {
    if (!puedePagar) return;
    const btn = document.getElementById('btn-confirm-promesa');
    btn.disabled = true;

    const nuevoNombre = inp.value.trim() || promesa.nombre;
    const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === club.id).map((p) => p.dorsal));
    let dorsalLibre = 24;
    while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;

    const nuevoJugador = {
      id: uuid(),
      sala_id: state.sala.id,
      club_id: club.id,
      nombre: nuevoNombre,
      posicion: promesa.posicion,
      edad: promesa.edad,
      media: promesa.media,
      potencial: promesa.potencial,
      valor: calcularValorJugador(promesa.media, promesa.edad),
      dorsal: dorsalLibre,
      titular: false,
      en_mercado: false,
      es_canterano: true,
      retirado: false,
      velocidad: promesa.velocidad,
      altura: promesa.altura,
      tecnica: promesa.tecnica,
      forma: 4,
      animo: 5,
      salario: calcularSalarioEsperado(promesa.media, promesa.edad),
      anios_contrato: 4,
      minutos_temporada: 0,
    };

    const nuevoEstCfg = {
      ...estCfg,
      juveniles: {
        ...juvCfg,
        promesas: juvCfg.promesas.filter((p) => p.id !== promesa.id),
      },
    };

    await db.insertar('jugadores', nuevoJugador);
    await db.actualizarPorId('clubes', club.id, {
      presupuesto: club.presupuesto - costo,
      estadio_config: nuevoEstCfg,
    });
    await registrarMovimientoFinanciero(
      club.id,
      'CANTERA_OJEADORES',
      -costo,
      `Fichaje de promesa juvenil: ${nuevoNombre} (${promesa.edad}a · ${promesa.media} MED)`
    );

    cerrarModal();
    await abrirSala(state.sala.id);
    toast(`¡${nuevoNombre} (${promesa.edad}a · Pot ${promesa.potencial}) se sumó desde Juveniles!`);
  };
}

async function autoAlinearSegunFormacion() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const form = FORMACIONES[club.tactica] || FORMACIONES['4-4-2'];
  const plantilla = state.jugadores
    .filter((j) => j.club_id === club.id && !j.retirado)
    .sort((a, b) => b.media - a.media);

  const elegidos = new Set();
  for (const pos of ['POR', 'DEF', 'MED', 'DEL']) {
    const req = form.cupos[pos] || 0;
    const candidatos = plantilla.filter((j) => j.posicion === pos);
    candidatos.slice(0, req).forEach((j) => elegidos.add(j.id));
  }

  // Completar hasta 11 si faltase alguna posición
  for (const j of plantilla) {
    if (elegidos.size >= 11) break;
    if (!elegidos.has(j.id)) elegidos.add(j.id);
  }

  const cambios = plantilla.map((j) => ({ id: j.id, titular: elegidos.has(j.id) }));
  await db.actualizarLote('jugadores', cambios);
  state.tacticaSeleccionadoId = null;
  await abrirSala(state.sala.id);
  toast(`XI titular optimizado para ${club.tactica}`);
}

// ============================================================================
// RENDERIZADO DE INTERFAZ
// ============================================================================
function renderizarTodo() {
  actualizarHeaderYNav();

  const vistas = ['lobby', 'resumen', 'competiciones', 'tactica', 'plantilla', 'mercado', 'finanzas', 'club'];
  vistas.forEach((v) => document.getElementById(`view-${v}`).classList.add('hidden'));

  if (!state.sala || state.sala.fase_estado === 'LOBBY') {
    document.getElementById('view-lobby').classList.remove('hidden');
    if (!state.sala) renderLobbyInicial();
    else renderLobbySalaEspera();
    return;
  }

  document.getElementById(`view-${state.tab}`).classList.remove('hidden');
  if (state.tab === 'resumen') renderResumen();
  if (state.tab === 'competiciones') renderCompeticiones();
  if (state.tab === 'tactica') renderTactica();
  if (state.tab === 'plantilla') renderPlantilla();
  if (state.tab === 'mercado') renderMercado();
  if (state.tab === 'finanzas') renderFinanzas();
  if (state.tab === 'club') renderEditorClub();
}

function actualizarHeaderYNav() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const crestEl = document.getElementById('header-crest');
  const titleEl = document.getElementById('header-title');
  const subEl = document.getElementById('header-subtitle');
  const enJuego = state.sala && state.sala.fase_estado !== 'LOBBY';

  if (!state.sala) {
    crestEl.innerHTML = `<span class="font-display font-bold text-emerald-400 text-sm">AR</span>`;
    titleEl.textContent = 'PC FÚTBOL 2001';
    subEl.textContent = USAR_SUPABASE ? 'Conectado a Supabase' : 'Modo Local · Fútbol Argentino 2026';
  } else if (state.sala.fase_estado === 'LOBBY') {
    crestEl.innerHTML = renderEscudoHTML(club, 'w-7 h-7');
    titleEl.textContent = state.sala.nombre;
    subEl.textContent = `Sala ${state.sala.codigo} · Esperando jugadores`;
  } else {
    crestEl.innerHTML = renderEscudoHTML(club, 'w-7 h-7');
    titleEl.textContent = club ? club.nombre : state.sala.nombre;
    subEl.textContent = `Sala ${state.sala.codigo} · Temp ${state.sala.temporada_actual} · Jor ${state.sala.jornada_actual}`;
  }

  document.querySelectorAll('.nav-tab-btn').forEach((btn) => {
    const activo = enJuego && btn.dataset.tab === state.tab;
    btn.className = `nav-tab-btn px-3 py-2 text-sm font-medium rounded-lg whitespace-nowrap transition-colors ${
      activo ? 'bg-panel text-emerald-400' : enJuego ? 'text-slate-300 hover:text-white' : 'text-slate-600 pointer-events-none'
    }`;
  });

  document.querySelectorAll('.mobile-tab-btn').forEach((btn) => {
    const activo = enJuego && btn.dataset.tab === state.tab;
    btn.className = `mobile-tab-btn h-full flex flex-col items-center justify-center gap-1 transition-colors ${
      activo ? 'text-emerald-400' : enJuego ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 pointer-events-none'
    }`;
  });

  actualizarBotonChatHeader();
}

async function renderLobbyInicial() {
  const root = document.getElementById('view-lobby');
  root.innerHTML = `<div class="py-12 text-center text-sm text-slate-400">Cargando salas y base_datos.json...</div>`;

  let pack = null;
  let salas = [];
  try {
    [pack, salas] = await Promise.all([cargarBaseDatosExterna(), db.listarSalas()]);
  } catch (err) {
    root.innerHTML = `<div class="p-6 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-sm text-rose-200">${esc(err.message)}</div>`;
    return;
  }

  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 py-4">
      <section class="lg:col-span-7 p-5 sm:p-6 rounded-2xl bg-surface border border-white/10 space-y-5">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">${esc(pack.nombre_pack)}</p>
          <h2 class="font-display text-3xl font-bold text-white mt-0.5">Crear Sala y Fundar Club Nuevo</h2>
          <p class="text-sm text-slate-400 mt-1">
            Todos los jugadores humanos arrancan en igualdad de condiciones: presupuesto ${formatoDinero(PRESUPUESTO_INICIAL_HUMANO)}, estadio nivel 1 y plantilla equilibrada de 18 futbolistas reemplazando a los peores de Primera Nacional.
          </p>
        </div>

        <form id="form-crear-sala" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1.5">Nombre de la Sala</label>
              <input id="inp-sala-nombre" type="text" required value="Liga Argentina Asíncrona" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1.5">Código de Sala</label>
              <input id="inp-sala-codigo" type="text" required value="AFA-${Math.floor(100 + Math.random() * 899)}" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm font-mono uppercase text-white focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1.5">Nombre de tu Nuevo Club</label>
              <input id="inp-club-nombre" type="text" required placeholder="Ej. Deportivo Barrio Sur" value="Atlético Fundador" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1.5">Nombre de DT</label>
              <input id="inp-manager-nombre" type="text" required value="Míster" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1.5">Estadio (Nivel 1)</label>
              <input id="inp-club-estadio" type="text" required value="Estadio Municipal" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1.5">Apodo de la Hinchada</label>
              <input id="inp-club-hinchada" type="text" required value="La Banda" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <label class="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-canvas border border-white/15 text-xs text-slate-300 cursor-pointer">
              <span>Color Primario</span>
              <input id="inp-club-color1" type="color" value="#10b981" class="w-8 h-8 rounded bg-transparent border-0 cursor-pointer" />
            </label>
            <label class="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-canvas border border-white/15 text-xs text-slate-300 cursor-pointer">
              <span>Color Secundario</span>
              <input id="inp-club-color2" type="color" value="#ffffff" class="w-8 h-8 rounded bg-transparent border-0 cursor-pointer" />
            </label>
          </div>

          <button type="submit" class="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors">
            Crear Sala con mi Club Nuevo
          </button>
        </form>
      </section>

      <section class="lg:col-span-5 space-y-4">
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
          <h3 class="font-display text-2xl font-bold text-white">Unirse por Código</h3>
          <form id="form-unirse-codigo" class="flex gap-2">
            <input id="inp-buscar-codigo" type="text" placeholder="Ej. AFA-202" class="flex-1 min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm font-mono uppercase text-white focus:outline-none focus:border-emerald-500" />
            <button type="submit" class="min-h-[44px] px-4 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-sm font-semibold text-white">
              Entrar
            </button>
          </form>
        </div>

        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <h3 class="font-display text-xl font-bold text-white">Salas Recientes</h3>
          ${
            salas.length === 0
              ? `<p class="text-xs text-slate-400">No hay salas creadas todavía. Crea una para comenzar.</p>`
              : `<div class="space-y-2">
                  ${salas
                    .map(
                      (s) => `
                      <button data-sala-id="${esc(s.id)}" class="btn-abrir-sala w-full min-h-[52px] px-3.5 py-2.5 rounded-xl bg-panel/70 hover:bg-panel border border-white/5 flex items-center justify-between text-left transition-colors">
                        <div>
                          <p class="text-sm font-semibold text-white">${esc(s.nombre)}</p>
                          <p class="text-xs text-slate-400 font-mono tabular-nums">${esc(s.codigo)} · ${s.fase_estado === 'LOBBY' ? 'En Lobby' : `Temp ${s.temporada_actual} · Jor ${s.jornada_actual}`}</p>
                        </div>
                        <span class="text-xs font-semibold text-emerald-400">Abrir →</span>
                      </button>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </section>
    </div>
  `;

  document.getElementById('form-crear-sala').onsubmit = async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'Creando sala y plantilla de 18 jugadores...';
    try {
      await crearSalaConClubNuevo({
        nombreSala: document.getElementById('inp-sala-nombre').value,
        codigoSala: document.getElementById('inp-sala-codigo').value,
        nombreClub: document.getElementById('inp-club-nombre').value,
        estadio: document.getElementById('inp-club-estadio').value,
        apodoHinchada: document.getElementById('inp-club-hinchada').value,
        nombreManager: document.getElementById('inp-manager-nombre').value,
        colorPrimario: document.getElementById('inp-club-color1').value,
        colorSecundario: document.getElementById('inp-club-color2').value,
      });
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Crear Sala con mi Club Nuevo';
    }
  };

  document.getElementById('form-unirse-codigo').onsubmit = async (e) => {
    e.preventDefault();
    const cod = document.getElementById('inp-buscar-codigo').value;
    if (!cod.trim()) return;
    const sala = await db.buscarSalaPorCodigo(cod);
    if (!sala) {
      toast('No se encontró ninguna sala con ese código.', 'error');
      return;
    }
    await abrirSala(sala.id);
  };

  document.querySelectorAll('.btn-abrir-sala').forEach((btn) => {
    btn.onclick = () => abrirSala(btn.dataset.salaId);
  });
}

async function renderLobbySalaEspera() {
  const root = document.getElementById('view-lobby');
  let pack = null;
  try {
    pack = await cargarBaseDatosExterna();
  } catch (err) {
    root.innerHTML = `<div class="p-6 rounded-2xl bg-rose-950/40 border border-rose-500/30 text-sm text-rose-200">${esc(err.message)}</div>`;
    return;
  }

  const humanos = state.clubes.filter((c) => c.es_humano);
  const yaTengoClub = humanos.some((c) => c.manager_token === MANAGER_TOKEN);
  const peoresSegunda = obtenerPeoresSegundaDivision(pack, humanos.length);

  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 py-4">
      <section class="lg:col-span-7 space-y-4">
        <div class="p-5 sm:p-6 rounded-2xl bg-surface border border-white/10 space-y-4">
          <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p class="text-xs text-emerald-400 font-semibold">Sala de Espera Asíncrona · Código ${esc(state.sala.codigo)}</p>
              <h2 class="font-display text-3xl font-bold text-white">${esc(state.sala.nombre)}</h2>
            </div>
            <button id="btn-copiar-codigo" class="min-h-[40px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-mono font-semibold text-emerald-300">
              Copiar Código: ${esc(state.sala.codigo)}
            </button>
          </div>

          <div>
            <h3 class="text-xs font-semibold text-slate-400 mb-2">Clubes Humanos Inscritos (${humanos.length})</h3>
            <div class="space-y-2">
              ${humanos
                .map(
                  (c) => `
                  <div class="p-3.5 rounded-xl bg-panel/70 border border-white/10 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      ${renderEscudoHTML(c, 'w-9 h-9 shrink-0')}
                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-white truncate">${esc(c.nombre)} ${c.manager_token === MANAGER_TOKEN ? '<span class="text-xs text-emerald-400">(Tu club)</span>' : ''}</p>
                        <p class="text-xs text-slate-400 truncate">DT: ${esc(c.manager_nombre || 'DT')} · ${esc(c.estadio)} (Nv. ${c.estadio_nivel}) · 18 jug. · ${formatoDinero(c.presupuesto)}</p>
                      </div>
                    </div>
                  </div>`
                )
                .join('')}
            </div>
          </div>

          <div class="p-4 rounded-xl bg-canvas border border-white/10 space-y-2">
            <p class="text-xs font-semibold text-amber-400">Reemplazo en Segunda División (Primera Nacional)</p>
            <p class="text-xs text-slate-300">
              Al iniciar la liga, los ${humanos.length} clubes peor rankeados de Primera Nacional serán reemplazados por los clubes creados en esta sala:
            </p>
            <div class="space-y-1 pt-1">
              ${peoresSegunda
                .map(
                  (r, i) => `
                  <div class="flex items-center justify-between text-xs px-3 py-1.5 rounded-lg bg-panel/60">
                    <span class="text-rose-300 line-through">${esc(r.nombre)} (${r.rating.toFixed(1)} MED)</span>
                    <span class="text-emerald-400 font-semibold">→ ${esc(humanos[i]?.nombre || 'Nuevo Club')}</span>
                  </div>`
                )
                .join('')}
            </div>
          </div>

          <button id="btn-iniciar-liga" class="w-full min-h-[50px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm transition-colors">
            Iniciar Liga y Generar Competiciones
          </button>
        </div>
      </section>

      <section class="lg:col-span-5">
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
          <div>
            <h3 class="font-display text-2xl font-bold text-white">
              ${yaTengoClub ? 'Sumar Otro Club Humano' : 'Crear tu Club en esta Sala'}
            </h3>
            <p class="text-xs text-slate-400 mt-1">
              ${yaTengoClub ? 'Comparte el código con amigos o agrega otro club humano antes de iniciar la liga.' : 'Funda tu propio club estándar ($7.50M, Estadio Nv. 1 y 18 jugadores) para unirte.'}
            </p>
          </div>

          <form id="form-inscribir-lobby" class="space-y-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Nombre del Club</label>
              <input id="lob-club-nombre" type="text" required placeholder="Ej. Club Atlético Norte" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">DT</label>
                <input id="lob-manager" type="text" required value="Mánager ${humanos.length + 1}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Estadio (Nv. 1)</label>
                <input id="lob-estadio" type="text" required value="Fortín ${humanos.length + 1}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
              </div>
            </div>
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Apodo de la Hinchada</label>
              <input id="lob-hinchada" type="text" required value="Los Guerreros" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <label class="flex items-center justify-between px-3 py-2 rounded-xl bg-canvas border border-white/15 text-xs text-slate-300">
                <span>Primario</span>
                <input id="lob-color1" type="color" value="#0284c7" class="w-7 h-7 rounded bg-transparent border-0" />
              </label>
              <label class="flex items-center justify-between px-3 py-2 rounded-xl bg-canvas border border-white/15 text-xs text-slate-300">
                <span>Secundario</span>
                <input id="lob-color2" type="color" value="#facc15" class="w-7 h-7 rounded bg-transparent border-0" />
              </label>
            </div>
            <button type="submit" class="w-full min-h-[44px] rounded-xl bg-panel hover:bg-slate-700 border border-white/15 text-white text-sm font-semibold">
              Inscribir Club en Sala
            </button>
          </form>
        </div>
      </section>
    </div>
  `;

  document.getElementById('btn-copiar-codigo').onclick = () => {
    navigator.clipboard?.writeText(state.sala.codigo);
    toast(`Código ${state.sala.codigo} copiado`);
  };

  document.getElementById('btn-iniciar-liga').onclick = async (e) => {
    const btn = e.currentTarget;
    btn.disabled = true;
    btn.textContent = 'Reemplazando clubes de 2ª y generando calendario...';
    try {
      await iniciarLigaDesdeLobby();
    } catch (err) {
      toast(err.message, 'error');
      btn.disabled = false;
      btn.textContent = 'Iniciar Liga y Generar Competiciones';
    }
  };

  document.getElementById('form-inscribir-lobby').onsubmit = async (e) => {
    e.preventDefault();
    await inscribirClubEnSalaLobby({
      nombreClub: document.getElementById('lob-club-nombre').value,
      estadio: document.getElementById('lob-estadio').value,
      apodoHinchada: document.getElementById('lob-hinchada').value,
      nombreManager: document.getElementById('lob-manager').value,
      colorPrimario: document.getElementById('lob-color1').value,
      colorSecundario: document.getElementById('lob-color2').value,
      asignarToken: !yaTengoClub,
    });
  };
}

function renderResumen() {
  const root = document.getElementById('view-resumen');
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const partidosTemp = state.partidos.filter((p) => p.temporada === state.sala.temporada_actual);
  const jugadosCount = partidosTemp.filter((p) => p.jugado).length;
  const totalCount = partidosTemp.length;
  const finTemporada = totalCount > 0 && jugadosCount === totalCount;

  const proximosMios = partidosTemp.filter(
    (p) => !p.jugado && (p.local_id === miClub?.id || p.visitante_id === miClub?.id)
  );
  const proximo = proximosMios.sort((a, b) => a.jornada - b.jornada)[0];
  const recientesMios = partidosTemp
    .filter((p) => p.jugado && (p.local_id === miClub?.id || p.visitante_id === miClub?.id))
    .slice(-5)
    .reverse();

  const clubNombre = (id) => state.clubes.find((c) => c.id === id)?.nombre || 'Club';
  const compNombre = (id) => state.competiciones.find((c) => c.id === id)?.nombre || 'Torneo';
  const ligaMiClubObj = state.competiciones.find((c) => c.id === miClub?.liga_id);
  const ligaMiClub = ligaMiClubObj?.nombre || 'Internacional';
  const bal = miClub ? calcularBalanceLineas(miClub.id) : { media: 0, formKey: '4-4-2', estiloKey: 'EQUILIBRADO' };
  const estCfg = miClub ? normalizarEstadioConfig(miClub) : { tribunas: 1, cesped: 1, comercio: 1, obras: [] };
  const patMiClub = miClub ? normalizarPatrocinio(miClub, ligaMiClubObj?.codigo_externo, state.sala.temporada_actual) : { activo: null, ofertas: [] };
  const capEstadio = miClub ? capacidadEstadioClub(miClub) : 8000;
  const moralHinchada = miClub ? normalizarMoralHinchada(miClub) : 65;
  const moralDesc = describirMoralHinchada(moralHinchada);
  const bonoHinchadaLocal = clampNum(((moralHinchada - 50) / 50) * 2.2, -1.5, 2.2);
  const repMiClub = miClub ? calcularReputacionClub(miClub) : 55;
  const porVencerMios = miClub
    ? state.jugadores
        .filter((j) => j.club_id === miClub.id && !j.retirado)
        .map(normalizarAtributosJugador)
        .filter((j) => j.anios_contrato <= 1)
    : [];
  const ofertasAtencion = miClub
    ? state.ofertas.filter(
        (o) =>
          (o.club_origen_id === miClub.id && o.estado === 'PENDIENTE') ||
          (o.club_ofertante_id === miClub.id && o.estado === 'ACEPTADA')
      ).length
    : 0;

  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <section class="lg:col-span-7 space-y-4">
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div class="flex items-center gap-4">
              <div class="w-14 h-14 rounded-xl bg-panel border border-white/10 flex items-center justify-center shrink-0 p-1.5">
                ${renderEscudoHTML(miClub, 'w-full h-full')}
              </div>
              <div>
                <p class="text-[11px] font-semibold text-emerald-400">${esc(ligaMiClub)} · Rep ${repMiClub} · Estadio Nv. ${miClub?.estadio_nivel || 1} (${capEstadio.toLocaleString('es-AR')} esp.)</p>
                <h2 class="font-display text-2xl font-bold text-white leading-tight">${esc(miClub?.nombre || 'Sin club')}</h2>
                <p class="text-xs text-slate-400 mt-0.5">${esc(miClub?.estadio || '')} · DT ${esc(bal.entrenador?.nombre || 'Interino')} (${bal.entrenador?.estrellas || 1}★)</p>
              </div>
            </div>
            <div class="grid grid-cols-3 gap-3 sm:text-right border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
              <div>
                <p class="text-[11px] text-slate-400">Presupuesto</p>
                <p class="font-mono text-sm font-bold text-emerald-400 tabular-nums">${formatoDinero(miClub?.presupuesto)}</p>
              </div>
              <div>
                <p class="text-[11px] text-slate-400">Media XI</p>
                <p class="font-mono text-sm font-bold text-white tabular-nums">${Math.round(bal.media)}</p>
              </div>
              <div>
                <p class="text-[11px] text-slate-400">Táctica</p>
                <p class="font-mono text-sm font-bold text-amber-400 tabular-nums">${esc(bal.formKey)}</p>
              </div>
            </div>
          </div>

          <!-- Medidor de Moral de la Hinchada -->
          <div class="p-3 rounded-xl bg-panel/60 border border-white/5 space-y-1.5">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="text-slate-300 font-medium">
                Moral de la Hinchada (${esc(miClub?.apodo_hinchada || 'La Hinchada')}): <strong class="${moralDesc.color}">${esc(moralDesc.etiqueta)}</strong>
              </span>
              <span class="font-mono font-bold text-white tabular-nums">
                ${moralHinchada}/100 <span class="${bonoHinchadaLocal >= 0 ? 'text-emerald-400' : 'text-rose-400'}">(${bonoHinchadaLocal >= 0 ? '+' : ''}${bonoHinchadaLocal.toFixed(1)} local)</span>
              </span>
            </div>
            <div class="w-full h-2 rounded-full bg-canvas overflow-hidden">
              <div class="h-full ${moralDesc.barra} transition-all duration-300" style="width: ${moralHinchada}%"></div>
            </div>
          </div>

          <div class="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs text-slate-300">
              ${
                patMiClub.activo
                  ? `Sponsor: <strong class="text-white">${esc(patMiClub.activo.nombre)}</strong> (${formatoDinero(patMiClub.activo.pago_por_partido)}/part.)`
                  : `<span class="text-amber-300 font-medium">Sin patrocinador firmado esta temporada (3 ofertas disponibles)</span>`
              }
              ${estCfg.obras.length > 0 ? ` · <span class="text-emerald-300">${estCfg.obras.length} obra(s) en curso</span>` : ''}
            </p>
            <div class="flex flex-wrap gap-2">
              ${
                ofertasAtencion > 0
                  ? `<button id="btn-ir-pujas-resumen" class="min-h-[38px] px-3.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-semibold text-amber-300">
                      ${ofertasAtencion} Oferta(s) Pendiente(s) →
                    </button>`
                  : ''
              }
              <button id="btn-ir-juveniles-resumen" class="min-h-[38px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-200">
                Juveniles →
              </button>
              <button id="btn-ir-finanzas-resumen" class="min-h-[38px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-semibold text-emerald-300">
                ${patMiClub.activo ? 'Finanzas y Estadio →' : 'Elegir Sponsor →'}
              </button>
            </div>
          </div>
        </div>

        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-xs text-slate-400 tabular-nums">Temporada ${state.sala.temporada_actual} · ${jugadosCount} / ${totalCount} partidos</p>
              <h3 class="font-display text-2xl font-bold text-white">
                ${finTemporada ? 'Temporada Finalizada' : `Jornada ${state.sala.jornada_actual} en Curso`}
              </h3>
            </div>
            <button id="btn-cambiar-club" class="min-h-[40px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-medium text-slate-200 whitespace-nowrap">
              Cambiar Club
            </button>
          </div>

          <div class="w-full h-2 rounded-full bg-canvas overflow-hidden">
            <div class="h-full bg-emerald-500 transition-all duration-300" style="width: ${totalCount ? Math.round((jugadosCount / totalCount) * 100) : 0}%"></div>
          </div>

          ${
            proximo
              ? `<div class="p-3.5 rounded-xl bg-panel/80 border border-white/5 flex items-center justify-between gap-2">
                  <div class="min-w-0">
                    <p class="text-[11px] text-emerald-400 font-medium truncate">${esc(compNombre(proximo.competicion_id))} · ${esc(proximo.fase)}</p>
                    <p class="text-sm font-semibold text-white truncate mt-0.5 flex flex-wrap items-center gap-1">
                      <button type="button" data-visor-club="${esc(proximo.local_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(clubNombre(proximo.local_id))}</button>
                      <span class="text-slate-500 font-normal">vs</span>
                      <button type="button" data-visor-club="${esc(proximo.visitante_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(clubNombre(proximo.visitante_id))}</button>
                    </p>
                  </div>
                  <span class="font-mono text-xs text-slate-400 shrink-0 tabular-nums">J${proximo.jornada}</span>
                </div>`
              : `<div class="p-3.5 rounded-xl bg-amber-950/30 border border-amber-500/25 text-xs text-amber-200 space-y-2">
                  <p>Todos los partidos han concluido. Ya puedes ejecutar el cambio de temporada.</p>
                  ${
                    porVencerMios.length > 0
                      ? `<div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-amber-500/20">
                          <span class="font-semibold text-amber-300">${porVencerMios.length} jugador(es) terminan contrato esta temporada.</span>
                          <button id="btn-abrir-ren-resumen" class="min-h-[38px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0">
                            Renovar Antes de Avanzar
                          </button>
                        </div>`
                      : ''
                  }
                </div>`
          }

          <div class="flex flex-col sm:flex-row gap-2.5">
            ${
              finTemporada
                ? `<button id="btn-avanzar-temporada" class="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors">
                    Avanzar Temporada (Contratos, Premios y Progreso)
                  </button>`
                : `<button id="btn-jugar-jornada" class="flex-1 min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors">
                    Simular Jornada ${state.sala.jornada_actual}
                  </button>
                  <button id="btn-simular-todo" class="sm:w-auto px-4 min-h-[48px] rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-slate-200 font-medium text-sm transition-colors">
                    Simular Resto
                  </button>`
            }
          </div>
        </div>

        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <h3 class="font-display text-xl font-bold text-white">Últimos Resultados de tu Club</h3>
          ${
            recientesMios.length === 0
              ? `<p class="text-xs text-slate-400">Aún no se han jugado partidos esta temporada.</p>`
              : `<div class="space-y-2">
                  ${recientesMios
                    .map(
                      (m) => `
                      <div class="px-3.5 py-2.5 rounded-xl bg-panel/60 border border-white/5 flex items-center justify-between gap-3">
                        <div class="min-w-0">
                          <p class="text-[11px] text-slate-400 truncate">${esc(compNombre(m.competicion_id))} · ${esc(m.fase)} · J${m.jornada}</p>
                          <p class="text-sm text-white truncate flex flex-wrap items-center gap-1">
                            <button type="button" data-visor-club="${esc(m.local_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(clubNombre(m.local_id))}</button>
                            <span class="text-slate-500">-</span>
                            <button type="button" data-visor-club="${esc(m.visitante_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(clubNombre(m.visitante_id))}</button>
                          </p>
                        </div>
                        <div class="font-mono text-base font-bold text-emerald-400 shrink-0 tabular-nums">
                          ${m.goles_local} - ${m.goles_visitante}
                          ${m.penales_local !== null ? `<span class="text-[11px] text-amber-400">(${m.penales_local}-${m.penales_visitante}p)</span>` : ''}
                        </div>
                      </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </section>

      <section class="lg:col-span-5 space-y-4">
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <h3 class="font-display text-xl font-bold text-white">Competiciones Activas</h3>
          <div class="space-y-2">
            ${state.competiciones
              .map((c) => {
                const camp = c.campeon_club_id ? clubNombre(c.campeon_club_id) : null;
                const esMundialInactivo = c.codigo_externo === 'MUNDIAL_DE_CLUBES' && !esTemporadaMundial(state.sala.temporada_actual);
                return `
                  <button data-open-comp="${esc(c.id)}" class="btn-ir-comp w-full min-h-[52px] px-3.5 py-2.5 rounded-xl bg-panel/60 hover:bg-panel border border-white/5 flex items-center justify-between text-left transition-colors">
                    <div>
                      <p class="text-sm font-semibold text-white">${esc(c.nombre)}</p>
                      <p class="text-xs text-slate-400">
                        ${
                          esMundialInactivo
                            ? `Cada 4 años (32 eq.) · Próxima: Temp. ${proximaTemporadaMundial(state.sala.temporada_actual)}`
                            : `${esc(c.tipo.replace('_', ' '))} · Fase: ${esc(c.fase_actual)}`
                        }
                      </p>
                    </div>
                    <span class="text-xs font-semibold ${camp ? 'text-amber-400' : esMundialInactivo ? 'text-slate-400' : 'text-emerald-400'}">
                      ${camp ? `🏆 ${esc(camp)}` : esMundialInactivo ? 'En espera' : 'Ver →'}
                    </span>
                  </button>`;
              })
              .join('')}
          </div>
        </div>

        ${
          state.historial.length > 0
            ? `<div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
                <h3 class="font-display text-xl font-bold text-white">Palmarés Histórico</h3>
                <div class="space-y-2">
                  ${state.historial
                    .slice(0, 4)
                    .map(
                      (h) => `
                      <div class="p-3 rounded-xl bg-panel/50 text-xs space-y-1">
                        <p class="font-semibold text-emerald-400">Temporada ${h.temporada}</p>
                        ${(h.resumen?.campeones || [])
                          .map((x) => `<p class="text-slate-300">${esc(x.competicion)}: <strong class="text-white">${esc(x.campeon)}</strong></p>`)
                          .join('')}
                      </div>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }
      </section>
    </div>
  `;

  const btnJugar = document.getElementById('btn-jugar-jornada');
  if (btnJugar) btnJugar.onclick = async () => { btnJugar.disabled = true; await jugarProximaJornada(); };

  const btnSimTodo = document.getElementById('btn-simular-todo');
  if (btnSimTodo) btnSimTodo.onclick = async () => { btnSimTodo.disabled = true; btnSimTodo.textContent = 'Simulando temporada...'; await simularTemporadaCompleta(); };

  const btnAvanzar = document.getElementById('btn-avanzar-temporada');
  if (btnAvanzar) {
    btnAvanzar.onclick = async () => {
      const tempAntes = state.sala.temporada_actual;
      btnAvanzar.disabled = true;
      btnAvanzar.textContent = 'Verificando contratos...';
      await avanzarTemporada(false);
      if (state.sala?.temporada_actual === tempAntes && document.getElementById('btn-avanzar-temporada')) {
        const btnAct = document.getElementById('btn-avanzar-temporada');
        btnAct.disabled = false;
        btnAct.textContent = 'Avanzar Temporada (Contratos, Premios y Progreso)';
      }
    };
  }

  const btnAbrirRen = document.getElementById('btn-abrir-ren-resumen');
  if (btnAbrirRen) btnAbrirRen.onclick = abrirModalRenovacionesFinTemporada;

  const btnIrPujas = document.getElementById('btn-ir-pujas-resumen');
  if (btnIrPujas) {
    btnIrPujas.onclick = () => {
      state.tab = 'mercado';
      state.mercadoSubtab = 'negociaciones';
      renderizarTodo();
    };
  }
  document.getElementById('btn-ir-juveniles-resumen').onclick = () => {
    state.tab = 'plantilla';
    state.plantillaSubtab = 'juveniles';
    renderizarTodo();
  };
  document.getElementById('btn-ir-finanzas-resumen').onclick = () => {
    state.tab = 'finanzas';
    renderizarTodo();
  };
  document.getElementById('btn-cambiar-club').onclick = abrirModalSeleccionClub;
  document.querySelectorAll('.btn-ir-comp').forEach((b) => {
    b.onclick = () => {
      state.competicionActivaId = b.dataset.openComp;
      state.tab = 'competiciones';
      renderizarTodo();
    };
  });
  document.querySelectorAll('.btn-visor-club').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      if (b.dataset.visorClub) abrirModalVisorClub(b.dataset.visorClub);
    };
  });
}

function abrirModalSeleccionClub() {
  const clubesHumanosYArg = state.clubes
    .filter((c) => c.pais === 'Argentina')
    .sort((a, b) => Number(b.es_humano) - Number(a.es_humano) || a.nombre.localeCompare(b.nombre));

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <h3 class="font-display text-2xl font-bold text-white">Seleccionar Club</h3>
        <button id="cerrar-modal-club" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>
      <div class="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
        ${clubesHumanosYArg
          .map((c) => {
            const divNombre = state.competiciones.find((cp) => cp.id === c.liga_id)?.nombre || 'Argentina';
            return `
              <button data-club-id="${esc(c.id)}" class="btn-pick-club w-full min-h-[54px] p-3 rounded-xl bg-panel/70 hover:bg-panel border ${
                c.id === state.miClubId ? 'border-emerald-500/50' : 'border-white/5'
              } flex items-center justify-between text-left">
                <div class="flex items-center gap-3">
                  ${renderEscudoHTML(c, 'w-8 h-8')}
                  <div>
                    <p class="text-sm font-semibold text-white">${esc(c.nombre)} ${c.es_humano ? '<span class="text-xs text-emerald-400">· Fundado</span>' : ''}</p>
                    <p class="text-xs text-slate-400">${esc(divNombre)} · ${c.manager_nombre ? `DT: ${esc(c.manager_nombre)}` : 'CPU'}</p>
                  </div>
                </div>
                <span class="text-xs font-semibold text-emerald-400">${c.id === state.miClubId ? 'Actual' : 'Dirigir'}</span>
              </button>`;
          })
          .join('')}
      </div>
    </div>
  `;
  abrirModal(html);
  document.getElementById('cerrar-modal-club').onclick = cerrarModal;
  document.querySelectorAll('.btn-pick-club').forEach((b) => {
    b.onclick = async () => {
      await reclamarClub(b.dataset.clubId, 'DT');
      cerrarModal();
    };
  });
}

// ============================================================================
// PANTALLA DEDICADA DE TÁCTICA Y FORMACIONES
// ============================================================================
function renderTactica() {
  const root = document.getElementById('view-tactica');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  const bal = calcularBalanceLineas(club.id);
  const form = FORMACIONES[bal.formKey];
  const estilo = ESTILOS_JUEGO[bal.estiloKey];

  const ordenPos = { POR: 1, DEF: 2, MED: 3, DEL: 4 };
  const jugadoresClub = state.jugadores
    .filter((j) => j.club_id === club.id && !j.retirado)
    .map(normalizarAtributosJugador)
    .sort((a, b) => ordenPos[a.posicion] - ordenPos[b.posicion] || b.media - a.media);

  const titulares = jugadoresClub.filter((j) => j.titular).slice(0, 11);
  const suplentes = jugadoresClub.filter((j) => !titulares.some((t) => t.id === j.id));

  // Asignar los 11 titulares a las 11 coordenadas de la formación respetando posiciones
  const disponibles = titulares.slice();
  const nodosCancha = form.coords.map((coord) => {
    let idx = disponibles.findIndex((j) => j.posicion === coord.pos);
    if (idx === -1) idx = 0;
    const jugador = disponibles.length > 0 ? disponibles.splice(idx, 1)[0] : null;
    return { coord, jugador };
  });

  const selId = state.tacticaSeleccionadoId;
  const jugSel = jugadoresClub.find((j) => j.id === selId);

  const colorPrim = club.colores?.camiseta?.primario || '#10b981';
  const colorSec = club.colores?.camiseta?.secundario || '#ffffff';
  const moralHinchada = normalizarMoralHinchada(club);
  const moralDesc = describirMoralHinchada(moralHinchada);

  const renderFilaTactica = (j, esTitular) => {
    const fArrow = indicadorFlechaEstado(j.forma, 'forma');
    const aArrow = indicadorFlechaEstado(j.animo, 'animo');
    return `
      <div class="flex items-center gap-1.5">
        <button data-tac-jug="${esc(j.id)}" class="btn-tac-swap flex-1 min-h-[46px] px-3 py-2 rounded-xl border ${
          j.id === selId ? 'bg-emerald-500/20 border-emerald-400' : esTitular ? 'bg-panel/70 border-white/5 hover:bg-panel' : 'bg-canvas/70 border-white/5 hover:bg-panel'
        } flex items-center justify-between text-left transition-colors min-w-0">
          <div class="flex items-center gap-2 min-w-0">
            <span class="font-mono text-xs font-bold w-8 shrink-0 ${esTitular ? 'text-emerald-400' : 'text-slate-400'}">${j.posicion}</span>
            <span class="text-sm font-medium ${esTitular ? 'text-white' : 'text-slate-200'} truncate">${esc(j.nombre)}</span>
          </div>
          <div class="flex items-center gap-2.5 shrink-0 tabular-nums">
            <span title="Forma física: ${esc(fArrow.etiqueta)}" class="font-mono text-xs font-bold ${fArrow.color}">F${fArrow.simbolo}</span>
            <span title="Estado de ánimo: ${esc(aArrow.etiqueta)}" class="font-mono text-xs font-bold ${aArrow.color}">A${aArrow.simbolo}</span>
            <span class="font-mono text-sm font-bold ${esTitular ? 'text-white' : 'text-slate-300'} w-6 text-right">${j.media}</span>
          </div>
        </button>
        <button data-ficha-id="${esc(j.id)}" title="Ver ficha completa (Velocidad, Altura, Técnica)" class="btn-abrir-ficha-tac min-w-[46px] min-h-[46px] px-2 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white shrink-0">
          Ficha
        </button>
      </div>`;
  };

  root.innerHTML = `
    <div class="space-y-4">
      <!-- Barra superior de Táctica -->
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-1">
          <div>
            <h2 class="font-display text-2xl font-bold text-white">Táctica y Formaciones · ${esc(club.nombre)}</h2>
            <p class="text-xs text-slate-400 tabular-nums">
              Perfil XI: Vel ${bal.avgVelocidad} · Alt ${bal.avgAltura} cm · Téc ${bal.avgTecnica} · Hinchada <strong class="${moralDesc.color}">${esc(moralDesc.etiqueta)} (${moralHinchada}%)</strong>
            </p>
          </div>
          <button id="btn-ir-plantilla-tac" class="min-h-[40px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-semibold text-emerald-300 shrink-0 self-start sm:self-auto">
            Plantilla y Ventas →
          </button>
        </div>

        <div class="grid grid-cols-4 gap-2 sm:gap-3 text-center">
          <div class="px-3 py-2 rounded-xl bg-panel border border-white/10">
            <p class="text-[10px] text-slate-400">ARQ</p>
            <p class="font-mono text-sm font-bold text-amber-400 tabular-nums">${bal.por}</p>
          </div>
          <div class="px-3 py-2 rounded-xl bg-panel border border-white/10">
            <p class="text-[10px] text-slate-400">DEF</p>
            <p class="font-mono text-sm font-bold text-white tabular-nums">${Math.round(bal.poderDefensa)}</p>
          </div>
          <div class="px-3 py-2 rounded-xl bg-panel border border-white/10">
            <p class="text-[10px] text-slate-400">MED</p>
            <p class="font-mono text-sm font-bold text-white tabular-nums">${Math.round(bal.poderMedio)}</p>
          </div>
          <div class="px-3 py-2 rounded-xl bg-panel border border-white/10">
            <p class="text-[10px] text-slate-400">ATA</p>
            <p class="font-mono text-sm font-bold text-emerald-400 tabular-nums">${Math.round(bal.poderAtaque)}</p>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <!-- Columna Izquierda: Selector de Formación, Estilo y Cancha SVG -->
        <section class="lg:col-span-6 space-y-4">
          <div class="p-4 rounded-2xl bg-surface border border-white/10 space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-semibold text-slate-300">Formación</h3>
              <button id="btn-auto-xi" class="min-h-[36px] px-3 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
                Auto-Alinear XI
              </button>
            </div>
            <div class="grid grid-cols-5 gap-1.5">
              ${Object.keys(FORMACIONES)
                .map(
                  (fKey) => `
                  <button data-formacion="${fKey}" class="btn-formacion min-h-[44px] rounded-xl text-xs font-mono font-bold transition-colors ${
                    bal.formKey === fKey ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white border border-white/10'
                  }">
                    ${fKey}
                  </button>`
                )
                .join('')}
            </div>

            <div class="pt-1">
              <div class="flex items-center justify-between gap-2 mb-2">
                <h3 class="text-xs font-semibold text-slate-300">Estilo de Juego</h3>
                <span class="font-mono text-[11px] font-semibold ${bal.bonoEstiloAtributo >= 0 ? 'text-emerald-400' : 'text-amber-300'} tabular-nums">
                  Sinergia XI: ${bal.bonoEstiloAtributo >= 0 ? '+' : ''}${bal.bonoEstiloAtributo.toFixed(1)}
                </span>
              </div>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                ${Object.entries(ESTILOS_JUEGO)
                  .map(([eKey, info]) => {
                    const tagAtrib =
                      info.atributoClave === 'velocidad'
                        ? 'Vel'
                        : info.atributoClave === 'tecnica'
                        ? 'Téc'
                        : info.atributoClave === 'altura'
                        ? 'Alt'
                        : '';
                    return `
                      <button data-estilo="${eKey}" class="btn-estilo min-h-[46px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors flex flex-col items-center justify-center leading-tight ${
                        bal.estiloKey === eKey ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-panel text-slate-300 hover:text-white border border-white/10'
                      }">
                        <span>${esc(info.nombre)}</span>
                        ${tagAtrib ? `<span class="text-[10px] ${bal.estiloKey === eKey ? 'text-slate-900' : 'text-emerald-400'}">+${tagAtrib}</span>` : ''}
                      </button>`;
                  })
                  .join('')}
              </div>
              <p class="text-[11px] text-slate-400 mt-2">${esc(estilo.resumen)}</p>
            </div>

            <div class="pt-2 border-t border-white/10 flex items-center justify-between gap-2">
              <div class="min-w-0">
                <p class="text-xs font-semibold text-white truncate">
                  DT: ${esc(bal.entrenador.nombre)} <span class="text-amber-400 font-mono">${estrellasTexto(bal.entrenador.estrellas)}</span>
                </p>
                <p class="text-[11px] text-slate-400 tabular-nums">
                  Prefiere ${esc(ESTILOS_JUEGO[bal.entrenador.estilo_preferido]?.nombre || 'Equilibrado')} · Bono rendimiento +${bal.bonoDtTotal.toFixed(1)} ${bal.afinidadDt > 0 ? '(Afinidad activa)' : ''}
                </p>
              </div>
              <button id="btn-ir-mercado-dt" class="min-h-[36px] px-3 rounded-lg bg-panel hover:bg-slate-700 border border-white/10 text-xs font-semibold text-emerald-300 shrink-0">
                Cambiar DT →
              </button>
            </div>
          </div>

          <!-- Cancha SVG Táctica Interactiva -->
          <div class="p-4 rounded-2xl bg-surface border border-white/10">
            <div class="relative w-full aspect-[4/5] max-w-[420px] mx-auto rounded-2xl overflow-hidden border border-emerald-500/30 bg-[#0d3b26]">
              <svg viewBox="0 0 100 100" preserveAspectRatio="none" class="absolute inset-0 w-full h-full">
                <rect x="0" y="0" width="100" height="100" fill="#0f472d" />
                <rect x="0" y="0" width="100" height="10" fill="#125234" />
                <rect x="0" y="20" width="100" height="10" fill="#125234" />
                <rect x="0" y="40" width="100" height="10" fill="#125234" />
                <rect x="0" y="60" width="100" height="10" fill="#125234" />
                <rect x="0" y="80" width="100" height="10" fill="#125234" />
                <rect x="4" y="3" width="92" height="94" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.6" />
                <line x1="4" y1="50" x2="96" y2="50" stroke="rgba(255,255,255,0.28)" stroke-width="0.6" />
                <circle cx="50" cy="50" r="10" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.6" />
                <rect x="25" y="3" width="50" height="14" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.6" />
                <rect x="25" y="83" width="50" height="14" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="0.6" />
              </svg>

              ${nodosCancha
                .map(({ coord, jugador }) => {
                  const isSel = jugador && jugador.id === selId;
                  const apellido = jugador ? jugador.nombre.split(' ').slice(-1)[0] : 'Vacío';
                  const desajustado = jugador && jugador.posicion !== coord.pos;
                  return `
                    <button
                      data-tac-jug="${esc(jugador?.id || '')}"
                      style="left: ${coord.x}%; top: ${coord.y}%; transform: translate(-50%, -50%);"
                      class="btn-tac-swap absolute flex flex-col items-center gap-0.5 min-w-[48px] min-h-[48px] justify-center focus:outline-none"
                    >
                      <span
                        style="background-color: ${coord.pos === 'POR' ? '#f59e0b' : colorPrim}; border-color: ${isSel ? '#34d399' : colorSec}; color: ${coord.pos === 'POR' ? '#111827' : '#ffffff'};"
                        class="w-9 h-9 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold shadow-lg ${isSel ? 'ring-4 ring-emerald-400/60 scale-110' : ''} transition-transform"
                      >
                        ${jugador ? jugador.media : '--'}
                      </span>
                      <span class="px-1.5 py-0.5 rounded bg-canvas/90 text-[10px] font-semibold ${desajustado ? 'text-amber-300' : 'text-white'} whitespace-nowrap max-w-[74px] truncate shadow">
                        ${esc(apellido)}
                      </span>
                    </button>`;
                })
                .join('')}
            </div>
          </div>
        </section>

        <!-- Columna Derecha: Asignación de Titulares y Suplentes -->
        <section class="lg:col-span-6 space-y-4">
          ${
            jugSel
              ? `<div class="p-3.5 rounded-xl bg-emerald-950/50 border border-emerald-500/40 flex items-center justify-between gap-2 text-xs">
                  <span class="text-emerald-200">
                    Seleccionado: <strong>${esc(jugSel.nombre)}</strong> (${jugSel.titular ? 'Titular' : 'Suplente'}). Toca otro jugador para intercambiarlos.
                  </span>
                  <button id="btn-cancelar-sel-tac" class="px-2.5 py-1 rounded-lg bg-panel text-slate-200">Cancelar</button>
                </div>`
              : ''
          }

          <div class="p-4 rounded-2xl bg-surface border border-white/10 space-y-2.5">
            <div class="flex items-center justify-between">
              <h3 class="text-xs font-semibold text-emerald-400">Titulares (${titulares.length}/11)</h3>
              <span class="text-[11px] text-slate-400">F: Forma · A: Ánimo</span>
            </div>
            <div class="space-y-1.5">
              ${titulares.map((j) => renderFilaTactica(j, true)).join('')}
            </div>
          </div>

          <div class="p-4 rounded-2xl bg-surface border border-white/10 space-y-2.5">
            <h3 class="text-xs font-semibold text-slate-400">Banco de Suplentes (${suplentes.length})</h3>
            <div class="space-y-1.5">
              ${suplentes.map((j) => renderFilaTactica(j, false)).join('')}
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  document.querySelectorAll('.btn-formacion').forEach((b) => {
    b.onclick = async () => {
      await db.actualizarPorId('clubes', club.id, { tactica: b.dataset.formacion });
      await abrirSala(state.sala.id);
      toast(`Formación cambiada a ${b.dataset.formacion}`);
    };
  });

  document.querySelectorAll('.btn-estilo').forEach((b) => {
    b.onclick = async () => {
      await db.actualizarPorId('clubes', club.id, { estilo_juego: b.dataset.estilo });
      await abrirSala(state.sala.id);
      toast(`Estilo cambiado a ${ESTILOS_JUEGO[b.dataset.estilo].nombre}`);
    };
  });

  document.getElementById('btn-auto-xi').onclick = autoAlinearSegunFormacion;

  const btnCancelSel = document.getElementById('btn-cancelar-sel-tac');
  if (btnCancelSel) {
    btnCancelSel.onclick = () => {
      state.tacticaSeleccionadoId = null;
      renderTactica();
    };
  }

  document.getElementById('btn-ir-plantilla-tac').onclick = () => {
    state.tab = 'plantilla';
    renderizarTodo();
  };

  const btnIrDt = document.getElementById('btn-ir-mercado-dt');
  if (btnIrDt) {
    btnIrDt.onclick = () => {
      state.tab = 'mercado';
      state.mercadoSubtab = 'entrenadores';
      renderizarTodo();
    };
  }

  document.querySelectorAll('.btn-tac-swap').forEach((b) => {
    b.onclick = () => {
      if (b.dataset.tacJug) intercambiarTitularSuplente(b.dataset.tacJug);
    };
  });

  document.querySelectorAll('.btn-abrir-ficha-tac').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      abrirModalFichaJugador(b.dataset.fichaId);
    };
  });
}

// ============================================================================
// VISOR DE EQUIPOS RIVALES (MODAL DE PLANTEL, GOLES/ASISTENCIAS Y PALMARÉS)
// ============================================================================
function obtenerPlantelCompletoClub(club) {
  if (!club) return { plantel: [], catClub: null, esCatalogo: false };
  const ordenPos = { POR: 1, DEF: 2, MED: 3, DEL: 4 };
  const locales = state.jugadores
    .filter((j) => j.club_id === club.id && !j.retirado)
    .map((j) => ({ ...normalizarAtributosJugador(j), _esCatalogo: false }))
    .sort((a, b) => Number(b.titular) - Number(a.titular) || (ordenPos[a.posicion] || 9) - (ordenPos[b.posicion] || 9) || b.media - a.media);

  if (locales.length > 0) {
    return { plantel: locales, catClub: null, esCatalogo: false };
  }

  const catClub = catalogoClubPorCodigo(club.codigo_externo);
  if (!catClub) return { plantel: [], catClub: null, esCatalogo: false };

  const { fichados, vendidos } = obtenerConfigSalaCatalogo();
  const propiosCat = (catClub.jugadores || []).filter((p) => !fichados.has(p.id));
  const llegadosCat = vendidos.filter((v) => v.club_codigo === club.codigo_externo);
  const plantelCat = [...llegadosCat, ...propiosCat]
    .map((j, idx) => ({
      ...normalizarAtributosJugador({
        ...j,
        titular: idx < 11,
        anios_contrato: j.anios_contrato || 3,
      }),
      _esCatalogo: true,
    }))
    .sort((a, b) => (ordenPos[a.posicion] || 9) - (ordenPos[b.posicion] || 9) || b.media - a.media);

  return { plantel: plantelCat, catClub, esCatalogo: true };
}

function obtenerEstadisticasClubVisor(clubId) {
  const tempActual = state.sala?.temporada_actual || 1;
  const statsJug = new Map();
  const asegurarJug = (nombreRaw) => {
    const nombre = String(nombreRaw || '').trim();
    if (!nombre) return null;
    const key = nombre.toLowerCase();
    if (!statsJug.has(key)) {
      statsJug.set(key, {
        nombre,
        golesTemp: 0,
        asistenciasTemp: 0,
        golesTotal: 0,
        asistenciasTotal: 0,
      });
    }
    return statsJug.get(key);
  };

  const resumenTemp = { pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0 };

  for (const m of state.partidos) {
    if (!m.jugado) continue;
    const esLocal = m.local_id === clubId;
    const esVis = m.visitante_id === clubId;
    if (!esLocal && !esVis) continue;

    const esTempActual = m.temporada === tempActual;
    if (esTempActual) {
      const gf = esLocal ? Number(m.goles_local || 0) : Number(m.goles_visitante || 0);
      const gc = esLocal ? Number(m.goles_visitante || 0) : Number(m.goles_local || 0);
      resumenTemp.pj += 1;
      resumenTemp.gf += gf;
      resumenTemp.gc += gc;
      if (gf > gc) resumenTemp.pg += 1;
      else if (gf === gc) resumenTemp.pe += 1;
      else resumenTemp.pp += 1;
    }

    const ladoClub = esLocal ? 'L' : 'V';
    if (Array.isArray(m.cronica)) {
      for (const ev of m.cronica) {
        if (!ev || ev.lado !== ladoClub) continue;
        if (ev.jugador) {
          const entryGol = asegurarJug(ev.jugador);
          if (entryGol) {
            entryGol.golesTotal += 1;
            if (esTempActual) entryGol.golesTemp += 1;
          }
        }
        if (ev.asistencia) {
          const entryAsis = asegurarJug(ev.asistencia);
          if (entryAsis) {
            entryAsis.asistenciasTotal += 1;
            if (esTempActual) entryAsis.asistenciasTemp += 1;
          }
        }
      }
    }
  }

  return { statsJug, resumenTemp };
}

function obtenerPalmaresClubVisor(club) {
  const titulos = [];
  const ascensos = [];
  const nombreNorm = String(club?.nombre || '').trim().toLowerCase();

  for (const c of state.competiciones) {
    if (c.campeon_club_id === club.id) {
      titulos.push({
        temporada: state.sala?.temporada_actual || 1,
        competicion: c.nombre,
        enCurso: true,
      });
    }
  }

  for (const h of state.historial || []) {
    const res = h.resumen || {};
    if (Array.isArray(res.campeones)) {
      for (const item of res.campeones) {
        if (String(item.campeon || '').trim().toLowerCase() === nombreNorm) {
          titulos.push({
            temporada: h.temporada,
            competicion: item.competicion,
            enCurso: false,
          });
        }
      }
    }
    if (Array.isArray(res.ascensos)) {
      for (const ascClub of res.ascensos) {
        if (String(ascClub || '').trim().toLowerCase() === nombreNorm) {
          ascensos.push({ temporada: h.temporada });
        }
      }
    }
  }

  const competicionesActuales = state.participantes
    .filter((p) => p.club_id === club.id)
    .map((p) => {
      const comp = state.competiciones.find((c) => c.id === p.competicion_id);
      if (!comp) return null;
      const tablaGrupo = ordenarTabla(
        state.participantes.filter((x) => x.competicion_id === comp.id && (x.grupo || '') === (p.grupo || ''))
      );
      const pos = tablaGrupo.findIndex((x) => x.club_id === club.id) + 1;
      return {
        compNombre: comp.nombre,
        grupo: p.grupo,
        pos: pos > 0 ? pos : null,
        total: tablaGrupo.length,
        pj: p.pj,
        puntos: p.puntos,
        gf: p.gf,
        gc: p.gc,
        eliminado: p.eliminado,
      };
    })
    .filter(Boolean);

  return { titulos, ascensos, competicionesActuales };
}

async function abrirModalVisorClub(clubId, tabInicial = 'plantel') {
  const club = state.clubes.find((c) => c.id === clubId);
  if (!club) return;

  if (!state.catalogo?.clubes?.length && (club.codigo_externo || club.pais !== 'Argentina')) {
    await cargarCatalogoMundial();
  }

  const { plantel, catClub, esCatalogo } = obtenerPlantelCompletoClub(club);
  const { statsJug, resumenTemp } = obtenerEstadisticasClubVisor(club.id);
  const { titulos, ascensos, competicionesActuales } = obtenerPalmaresClubVisor(club);

  const dt = normalizarEntrenadorClub(club);
  const capEstadio = club.pais === 'Argentina' || club.es_humano ? calcularCapacidadEstadio(club) : null;
  const moralHinchada = normalizarMoralHinchada(club);
  const ligaNombre =
    state.competiciones.find((c) => c.id === club.liga_id)?.nombre ||
    (club.pais !== 'Argentina' ? `Exterior · ${club.pais}` : 'Fútbol Argentino');
  const repClub = calcularReputacionClub(club);
  const esMiClub = club.id === state.miClubId;

  const mediaPlantel =
    plantel.length > 0
      ? Math.round(plantel.reduce((s, j) => s + j.media, 0) / plantel.length)
      : catClub?.media_general || 70;

  const statPorNombre = (nombre) =>
    statsJug.get(String(nombre || '').trim().toLowerCase()) || {
      golesTemp: 0,
      asistenciasTemp: 0,
      golesTotal: 0,
      asistenciasTotal: 0,
    };

  const listaStats = Array.from(statsJug.values());
  const topGoleadores = listaStats
    .filter((x) => x.golesTemp > 0 || x.golesTotal > 0)
    .sort((a, b) => b.golesTemp - a.golesTemp || b.golesTotal - a.golesTotal)
    .slice(0, 5);
  const topAsistidores = listaStats
    .filter((x) => x.asistenciasTemp > 0 || x.asistenciasTotal > 0)
    .sort((a, b) => b.asistenciasTemp - a.asistenciasTemp || b.asistenciasTotal - a.asistenciasTotal)
    .slice(0, 5);

  const totalGolesClub = listaStats.reduce((s, x) => s + x.golesTemp, 0);
  const totalAsisClub = listaStats.reduce((s, x) => s + x.asistenciasTemp, 0);

  let tabActiva = tabInicial === 'palmares' ? 'palmares' : 'plantel';

  const renderContenidoVisor = () => {
    const cuerpoTab =
      tabActiva === 'plantel'
        ? `
          <div class="space-y-4">
            <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
              <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
                <p class="text-[11px] text-slate-400">Temporada ${state.sala?.temporada_actual || 1}</p>
                <p class="font-mono text-sm font-bold text-white mt-0.5">${resumenTemp.pg}G-${resumenTemp.pe}E-${resumenTemp.pp}P</p>
              </div>
              <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
                <p class="text-[11px] text-slate-400">Goles / Asist.</p>
                <p class="font-mono text-sm font-bold text-emerald-400 mt-0.5">${resumenTemp.gf}G · ${totalAsisClub}A</p>
              </div>
              <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
                <p class="text-[11px] text-slate-400">Media Plantel</p>
                <p class="font-mono text-sm font-bold text-white mt-0.5">${mediaPlantel} (${plantel.length} jug.)</p>
              </div>
              <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
                <p class="text-[11px] text-slate-400">Táctica / DT</p>
                <p class="font-mono text-xs font-bold text-amber-300 mt-1 truncate">${esc(club.formacion || '4-4-2')} · ${dt.estrellas}★</p>
              </div>
            </div>

            ${
              topGoleadores.length > 0 || topAsistidores.length > 0
                ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div class="p-3.5 rounded-xl bg-panel/50 border border-white/10 space-y-2">
                      <p class="text-xs font-semibold text-emerald-400">Goleadores del Club (${totalGolesClub} temp.)</p>
                      ${
                        topGoleadores.length === 0
                          ? `<p class="text-xs text-slate-400">Sin goles registrados aún.</p>`
                          : topGoleadores
                              .map(
                                (g, i) => `
                                <div class="flex items-center justify-between text-xs">
                                  <span class="text-slate-200 truncate">${i + 1}. ${esc(g.nombre)}</span>
                                  <span class="font-mono font-bold text-emerald-300 tabular-nums shrink-0">${g.golesTemp}G${g.golesTotal > g.golesTemp ? ` <span class="text-slate-500">(${g.golesTotal})</span>` : ''}</span>
                                </div>`
                              )
                              .join('')
                      }
                    </div>
                    <div class="p-3.5 rounded-xl bg-panel/50 border border-white/10 space-y-2">
                      <p class="text-xs font-semibold text-sky-400">Asistidores del Club (${totalAsisClub} temp.)</p>
                      ${
                        topAsistidores.length === 0
                          ? `<p class="text-xs text-slate-400">Sin asistencias registradas aún.</p>`
                          : topAsistidores
                              .map(
                                (a, i) => `
                                <div class="flex items-center justify-between text-xs">
                                  <span class="text-slate-200 truncate">${i + 1}. ${esc(a.nombre)}</span>
                                  <span class="font-mono font-bold text-sky-300 tabular-nums shrink-0">${a.asistenciasTemp}A${a.asistenciasTotal > a.asistenciasTemp ? ` <span class="text-slate-500">(${a.asistenciasTotal})</span>` : ''}</span>
                                </div>`
                              )
                              .join('')
                      }
                    </div>
                  </div>`
                : ''
            }

            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-semibold text-slate-300">Plantel Completo (${plantel.length}) · Toca un jugador para ver ficha u ofertar</h4>
                ${esCatalogo ? `<span class="text-[11px] text-amber-300">Catálogo Internacional</span>` : ''}
              </div>
              ${
                plantel.length === 0
                  ? `<div class="p-6 rounded-xl bg-panel/50 text-center text-xs text-slate-400">No hay futbolistas registrados en este club.</div>`
                  : `<div class="rounded-xl border border-white/10 overflow-hidden bg-canvas/50">
                      <div class="max-h-[42vh] overflow-y-auto divide-y divide-white/5">
                        ${plantel
                          .map((j) => {
                            const st = statPorNombre(j.nombre);
                            const fArrow = indicadorFlechaEstado(j.forma, 'forma');
                            return `
                              <button
                                type="button"
                                data-visor-jug-id="${esc(j.id)}"
                                class="btn-visor-jug w-full min-h-[48px] px-3 py-2 flex items-center justify-between gap-2 text-left hover:bg-panel/80 transition-colors"
                              >
                                <div class="flex items-center gap-2.5 min-w-0">
                                  <span class="w-9 text-center py-0.5 rounded-md text-[10px] font-bold ${
                                    j.posicion === 'POR'
                                      ? 'bg-amber-500/20 text-amber-300'
                                      : j.posicion === 'DEF'
                                      ? 'bg-sky-500/20 text-sky-300'
                                      : j.posicion === 'MED'
                                      ? 'bg-emerald-500/20 text-emerald-300'
                                      : 'bg-rose-500/20 text-rose-300'
                                  } shrink-0">${esc(j.posicion)}</span>
                                  <div class="min-w-0">
                                    <p class="text-xs sm:text-sm font-semibold text-white truncate">
                                      ${esc(j.nombre)}
                                      ${!esCatalogo && j.titular ? '<span class="ml-1 text-[10px] text-emerald-400 font-medium">XI</span>' : ''}
                                    </p>
                                    <p class="text-[11px] text-slate-400 tabular-nums">
                                      ${j.edad} años · ${formatoDinero(j.valor || calcularValorJugador(j.media, j.edad))} · <span class="${fArrow.color}">${fArrow.simbolo}</span>
                                    </p>
                                  </div>
                                </div>
                                <div class="flex items-center gap-2.5 shrink-0 tabular-nums">
                                  <div class="text-right text-[11px]">
                                    <span class="font-mono font-semibold text-emerald-300">${st.golesTemp}G</span>
                                    <span class="text-slate-500">·</span>
                                    <span class="font-mono font-semibold text-sky-300">${st.asistenciasTemp}A</span>
                                  </div>
                                  <span class="w-8 h-8 rounded-lg bg-panel border border-white/10 flex items-center justify-center font-mono text-xs font-bold text-white">${j.media}</span>
                                </div>
                              </button>`;
                          })
                          .join('')}
                      </div>
                    </div>`
              }
            </div>
          </div>
        `
        : `
          <div class="space-y-4">
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
                <p class="text-[11px] text-slate-400">Director Técnico</p>
                <p class="text-xs sm:text-sm font-semibold text-white truncate mt-0.5">${esc(dt.nombre)}</p>
                <p class="text-[11px] text-amber-300">${dt.estrellas}★ · ${esc(ESTILOS_JUEGO[dt.estilo_preferido]?.nombre || dt.estilo_preferido)}</p>
              </div>
              <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
                <p class="text-[11px] text-slate-400">Estadio e Hinchada</p>
                <p class="text-xs sm:text-sm font-semibold text-white truncate mt-0.5">${esc(club.estadio || 'Estadio Municipal')}</p>
                <p class="text-[11px] text-slate-400 tabular-nums">
                  ${capEstadio ? `Nv.${club.estadio_nivel || 1} (${capEstadio.toLocaleString('es-AR')} esp.)` : `Moral ${moralHinchada}/100`}
                </p>
              </div>
              <div class="p-3 rounded-xl bg-panel/70 border border-white/5 col-span-2 sm:col-span-1">
                <p class="text-[11px] text-slate-400">Reputación y Caja</p>
                <p class="text-xs sm:text-sm font-semibold text-emerald-400 tabular-nums mt-0.5">Rep ${repClub}</p>
                <p class="text-[11px] text-slate-400 tabular-nums">
                  ${club.pais === 'Argentina' || club.es_humano ? `Presup. ${formatoDinero(club.presupuesto)}` : esc(club.pais || 'Internacional')}
                </p>
              </div>
            </div>

            <div class="p-4 rounded-xl bg-panel/50 border border-white/10 space-y-2.5">
              <div class="flex items-center justify-between">
                <h4 class="text-xs font-semibold text-amber-300">Palmarés en la Sala</h4>
                <span class="font-mono text-xs font-bold text-white tabular-nums">${titulos.length} título(s) · ${ascensos.length} ascenso(s)</span>
              </div>
              ${
                titulos.length === 0 && ascensos.length === 0
                  ? `<p class="text-xs text-slate-400">Este club aún no suma títulos ni ascensos oficiales en esta sala.</p>`
                  : `<div class="space-y-1.5">
                      ${titulos
                        .map(
                          (t) => `
                          <div class="px-3 py-2 rounded-lg bg-amber-950/30 border border-amber-500/25 flex items-center justify-between text-xs">
                            <span class="font-semibold text-amber-200">🏆 ${esc(t.competicion)}</span>
                            <span class="font-mono text-amber-300 tabular-nums">Temp. ${t.temporada}${t.enCurso ? ' (Actual)' : ''}</span>
                          </div>`
                        )
                        .join('')}
                      ${ascensos
                        .map(
                          (a) => `
                          <div class="px-3 py-2 rounded-lg bg-emerald-950/30 border border-emerald-500/25 flex items-center justify-between text-xs">
                            <span class="font-semibold text-emerald-200">⬆ Ascenso a Liga Profesional</span>
                            <span class="font-mono text-emerald-300 tabular-nums">Temp. ${a.temporada}</span>
                          </div>`
                        )
                        .join('')}
                    </div>`
              }
            </div>

            <div class="p-4 rounded-xl bg-panel/50 border border-white/10 space-y-2">
              <h4 class="text-xs font-semibold text-slate-300">Participación Actual (Temp. ${state.sala?.temporada_actual || 1})</h4>
              ${
                competicionesActuales.length === 0
                  ? `<p class="text-xs text-slate-400">Sin torneos activos registrados.</p>`
                  : `<div class="space-y-1.5">
                      ${competicionesActuales
                        .map(
                          (cp) => `
                          <div class="px-3 py-2 rounded-lg bg-canvas/60 border border-white/5 flex items-center justify-between text-xs tabular-nums">
                            <div class="min-w-0">
                              <p class="font-semibold text-white truncate">${esc(cp.compNombre)}${cp.grupo ? ` · Gr. ${esc(cp.grupo)}` : ''}</p>
                              <p class="text-[11px] text-slate-400">${cp.pj} PJ · ${cp.gf}:${cp.gc} goles${cp.eliminado ? ' · Eliminado' : ''}</p>
                            </div>
                            <div class="text-right shrink-0">
                              <p class="font-mono font-bold text-emerald-400">${cp.puntos} pts</p>
                              ${cp.pos ? `<p class="text-[11px] text-slate-400">${cp.pos}°/${cp.total}</p>` : ''}
                            </div>
                          </div>`
                        )
                        .join('')}
                    </div>`
              }
            </div>
          </div>
        `;

    const html = `
      <div class="space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-12 h-12 rounded-xl bg-panel border border-white/10 p-1.5 flex items-center justify-center shrink-0">
              ${renderEscudoHTML(club, 'w-full h-full')}
            </div>
            <div class="min-w-0">
              <p class="text-[11px] font-semibold text-emerald-400 truncate">
                ${esc(ligaNombre)} · Rep ${repClub}${club.es_humano ? ` · DT humano: ${esc(club.manager_nombre || 'Manager')}` : ' · CPU'}
              </p>
              <h3 class="font-display text-2xl font-bold text-white leading-tight truncate">${esc(club.nombre)}</h3>
              <p class="text-xs text-slate-400 truncate">${esc(club.apodo_hinchada || 'Hinchada')}${esMiClub ? ' · Tu Club' : ''}</p>
            </div>
          </div>
          <button id="cerrar-modal-visor" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel hover:bg-slate-700 text-slate-300 shrink-0">✕</button>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-2">
            <button
              type="button"
              data-visor-tab="plantel"
              class="btn-visor-tab min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                tabActiva === 'plantel' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white'
              }"
            >
              Plantel y Stats
            </button>
            <button
              type="button"
              data-visor-tab="palmares"
              class="btn-visor-tab min-h-[40px] px-3.5 rounded-xl text-xs font-semibold transition-colors ${
                tabActiva === 'palmares' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white'
              }"
            >
              Palmarés (${titulos.length})
            </button>
          </div>
          ${
            club.es_humano && !esMiClub
              ? `<button id="btn-visor-negociar-chat" type="button" class="min-h-[40px] px-3.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold">
                  Negociar en Chat
                </button>`
              : ''
          }
        </div>

        ${cuerpoTab}
      </div>
    `;

    abrirModal(html, { ancho: 'wide' });

    document.getElementById('cerrar-modal-visor').onclick = cerrarModal;
    document.querySelectorAll('.btn-visor-tab').forEach((btn) => {
      btn.onclick = () => {
        tabActiva = btn.dataset.visorTab;
        renderContenidoVisor();
      };
    });

    document.querySelectorAll('.btn-visor-jug').forEach((btn) => {
      btn.onclick = () => {
        const jObj = plantel.find((x) => x.id === btn.dataset.visorJugId);
        if (!jObj) return;
        abrirModalFichaJugador(jObj, {
          catClub: jObj._esCatalogo ? catClub : null,
          esCatalogo: Boolean(jObj._esCatalogo),
        });
      };
    });

    const btnNegChat = document.getElementById('btn-visor-negociar-chat');
    if (btnNegChat) {
      btnNegChat.onclick = () => {
        cerrarModal();
        state.chatTipo = 'NEGOCIACION';
        state.chatDraft = `@${club.nombre} `;
        toggleChatDrawer(true);
      };
    }
  };

  renderContenidoVisor();
}

// ============================================================================
// VISTA DE COMPETICIONES (LIGAS CON ZONAS + PLAYOFFS, COPAS NACIONALES E INT.)
// ============================================================================
function renderCompeticiones() {
  const root = document.getElementById('view-competiciones');
  const comp = state.competiciones.find((c) => c.id === state.competicionActivaId) || state.competiciones[0];
  if (!comp) return;

  const clubPorId = new Map(state.clubes.map((c) => [c.id, c]));
  const parts = state.participantes.filter((p) => p.competicion_id === comp.id);
  const partidosComp = state.partidos
    .filter((p) => p.competicion_id === comp.id && p.temporada === state.sala.temporada_actual)
    .sort((a, b) => a.jornada - b.jornada);

  const cupoClasif = clasificanPorGrupoComp(comp, state.sala);
  const esPrimera = comp.codigo_externo === 'LIGA_PROFESIONAL';

  const renderTabla = (filas, titulo = null) => {
    const ordenadas = ordenarTabla(filas);
    return `
      <div class="rounded-2xl bg-surface border border-white/10 overflow-hidden">
        ${titulo ? `<div class="px-4 py-2.5 bg-panel/60 border-b border-white/10 text-xs font-semibold text-emerald-400">${esc(titulo)}</div>` : ''}
        <div class="overflow-x-auto">
          <table class="w-full text-xs sm:text-sm">
            <thead>
              <tr class="text-slate-400 border-b border-white/10 text-left">
                <th class="py-2.5 px-3 font-medium">#</th>
                <th class="py-2.5 px-2 font-medium">Club <span class="text-[10px] text-slate-500 font-normal">(toca para ver)</span></th>
                <th class="py-2.5 px-2 font-medium text-right font-mono">PJ</th>
                <th class="py-2.5 px-2 font-medium text-right font-mono">PG</th>
                <th class="py-2.5 px-2 font-medium text-right font-mono">PE</th>
                <th class="py-2.5 px-2 font-medium text-right font-mono">PP</th>
                <th class="py-2.5 px-2 font-medium text-right font-mono">DG</th>
                <th class="py-2.5 px-3 font-medium text-right font-mono text-white">PTS</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/5 tabular-nums">
              ${ordenadas
                .map((row, idx) => {
                  const c = clubPorId.get(row.club_id);
                  const esMio = row.club_id === state.miClubId;
                  const clasifica = idx < cupoClasif;
                  const desciende = esPrimera && idx === ordenadas.length - 1;
                  const numColor = clasifica ? 'text-emerald-400 font-bold' : desciende ? 'text-rose-400 font-bold' : 'text-slate-400';
                  return `
                    <tr data-visor-club="${esc(row.club_id)}" role="button" tabindex="0" class="row-visor-club cursor-pointer transition-colors ${
                      esMio ? 'bg-emerald-500/15 hover:bg-emerald-500/25' : 'hover:bg-panel/70'
                    }">
                      <td class="py-2.5 px-3 font-mono ${numColor}">${idx + 1}</td>
                      <td class="py-2.5 px-2">
                        <div class="flex items-center gap-2 min-w-[130px]">
                          ${renderEscudoHTML(c, 'w-5 h-5 shrink-0')}
                          <span class="truncate font-medium ${esMio ? 'text-emerald-300' : 'text-white'}">${esc(c?.nombre || '')}</span>
                        </div>
                      </td>
                      <td class="py-2.5 px-2 text-right font-mono text-slate-300">${row.pj}</td>
                      <td class="py-2.5 px-2 text-right font-mono text-slate-300">${row.pg}</td>
                      <td class="py-2.5 px-2 text-right font-mono text-slate-300">${row.pe}</td>
                      <td class="py-2.5 px-2 text-right font-mono text-slate-300">${row.pp}</td>
                      <td class="py-2.5 px-2 text-right font-mono text-slate-300">${row.gf - row.gc}</td>
                      <td class="py-2.5 px-3 text-right font-mono font-bold text-white">${row.puntos}</td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  };

  const esMundialInactivo = comp.codigo_externo === 'MUNDIAL_DE_CLUBES' && !esTemporadaMundial(state.sala.temporada_actual);

  let contenidoPrincipal = '';
  if (comp.formato === 'LIGA') {
    contenidoPrincipal = renderTabla(parts);
  } else if (comp.formato === 'GRUPOS_Y_ELIMINATORIA') {
    const grupos = [...new Set(parts.map((p) => p.grupo || 'A'))].sort();
    const etiqueta = comp.tipo === 'LIGA_NACIONAL' ? 'Zona' : 'Grupo';
    contenidoPrincipal = `
      <div class="space-y-4">
        ${
          esMundialInactivo
            ? `<div class="p-4 rounded-2xl bg-panel/80 border border-white/10 text-xs sm:text-sm text-slate-300">
                <strong class="text-white">Torneo Cuatrienal (32 clubes · Grupos A–H):</strong> el Mundial de Clubes se disputa únicamente cada 4 temporadas. La próxima edición comenzará en la <strong class="text-emerald-400">Temporada ${proximaTemporadaMundial(state.sala.temporada_actual)}</strong>.
              </div>`
            : ''
        }
        ${
          comp.campeon_club_id
            ? `<div class="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/30 text-sm text-amber-300 font-semibold">
                🏆 Campeón ${esc(comp.nombre)}: <button type="button" data-visor-club="${esc(comp.campeon_club_id)}" class="btn-visor-club underline decoration-amber-400/50 underline-offset-2 hover:text-amber-100">${esc(clubPorId.get(comp.campeon_club_id)?.nombre)}</button>
              </div>`
            : ''
        }
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          ${grupos.map((g) => renderTabla(parts.filter((p) => p.grupo === g), `${etiqueta} ${g} (Clasifican ${cupoClasif})`)).join('')}
        </div>
      </div>
    `;
  } else {
    contenidoPrincipal = `
      <div class="p-4 rounded-2xl bg-surface border border-white/10 flex flex-wrap items-center justify-between gap-2">
        <p class="text-xs text-slate-400">Eliminación Directa · Fase actual: <strong class="text-white">${esc(comp.fase_actual)}</strong></p>
        ${
          comp.campeon_club_id
            ? `<p class="text-sm text-amber-400 font-semibold">🏆 Campeón: <button type="button" data-visor-club="${esc(comp.campeon_club_id)}" class="btn-visor-club underline decoration-amber-400/50 underline-offset-2 hover:text-amber-200">${esc(clubPorId.get(comp.campeon_club_id)?.nombre)}</button></p>`
            : ''
        }
      </div>
    `;
  }

  const partidosElim = partidosComp.filter((m) => ['DIECISEISAVOS', 'OCTAVOS', 'CUARTOS', 'SEMIFINAL', 'FINAL'].includes(m.fase));
  let partidosRegulares = partidosComp.filter((m) => !['DIECISEISAVOS', 'OCTAVOS', 'CUARTOS', 'SEMIFINAL', 'FINAL'].includes(m.fase));
  if (state.compFiltroSoloMio && state.miClubId) {
    partidosRegulares = partidosRegulares.filter((m) => m.local_id === state.miClubId || m.visitante_id === state.miClubId);
  }
  const jornadasDisponibles = [...new Set(partidosRegulares.map((m) => m.jornada))];
  if (!state.compFiltroSoloMio && jornadasDisponibles.length > 0) {
    const jSel =
      state.compJornadaFiltro === 'ACTUAL'
        ? jornadasDisponibles.find((j) => partidosRegulares.some((m) => m.jornada === j && !m.jugado)) || jornadasDisponibles[jornadasDisponibles.length - 1]
        : Number(state.compJornadaFiltro);
    if (jornadasDisponibles.includes(jSel)) {
      partidosRegulares = partidosRegulares.filter((m) => m.jornada === jSel);
    }
  }

  root.innerHTML = `
    <div class="space-y-4">
      <div class="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        ${state.competiciones
          .map(
            (c) => `
            <button data-comp-id="${esc(c.id)}" class="btn-tab-comp min-h-[44px] px-4 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
              c.id === comp.id ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300 hover:text-white'
            }">
              ${esc(c.nombre)}
            </button>`
          )
          .join('')}
      </div>

      ${contenidoPrincipal}

      ${
        partidosElim.length > 0
          ? `<div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
              <div class="flex items-center justify-between">
                <h3 class="font-display text-xl font-bold text-white">Cuadro de Eliminación Directa</h3>
                <span class="text-xs text-emerald-400 font-semibold">${esc(comp.fase_actual)}</span>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                ${partidosElim
                  .map((m) => {
                    const loc = clubPorId.get(m.local_id);
                    const vis = clubPorId.get(m.visitante_id);
                    const esMio = m.local_id === state.miClubId || m.visitante_id === state.miClubId;
                    return `
                      <div class="px-3.5 py-2.5 rounded-xl bg-panel/70 border ${esMio ? 'border-emerald-500/40' : 'border-white/5'} flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <div class="min-w-0 flex-1">
                          <p class="text-[11px] text-amber-400 font-medium">${esc(m.fase)} · J${m.jornada}</p>
                          <p class="text-white truncate flex flex-wrap items-center gap-1">
                            <button type="button" data-visor-club="${esc(m.local_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(loc?.nombre)}</button>
                            <span class="text-slate-500">vs</span>
                            <button type="button" data-visor-club="${esc(m.visitante_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(vis?.nombre)}</button>
                          </p>
                        </div>
                        <div class="font-mono font-bold shrink-0 tabular-nums ${m.jugado ? 'text-emerald-400' : 'text-slate-500'}">
                          ${m.jugado ? `${m.goles_local} - ${m.goles_visitante}${m.penales_local !== null ? ` (${m.penales_local}-${m.penales_visitante}p)` : ''}` : 'Pend.'}
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>
            </div>`
          : ''
      }

      ${
        partidosComp.some((m) => m.fase.startsWith('GRUPO_') || m.fase === 'LIGA')
          ? `<div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <h3 class="font-display text-xl font-bold text-white">Fixture Fase Regular</h3>
                <div class="flex items-center gap-2">
                  <button id="btn-toggle-mio" class="min-h-[36px] px-3 rounded-lg text-xs font-medium ${
                    state.compFiltroSoloMio ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300'
                  }">
                    Solo mi club
                  </button>
                  ${
                    !state.compFiltroSoloMio && jornadasDisponibles.length > 0
                      ? `<select id="sel-jornada-comp" class="min-h-[36px] px-2.5 rounded-lg bg-canvas border border-white/15 text-xs text-white">
                          <option value="ACTUAL" ${state.compJornadaFiltro === 'ACTUAL' ? 'selected' : ''}>Jornada Actual</option>
                          ${jornadasDisponibles.map((j) => `<option value="${j}" ${Number(state.compJornadaFiltro) === j ? 'selected' : ''}>Fecha ${j}</option>`).join('')}
                        </select>`
                      : ''
                  }
                </div>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                ${partidosRegulares
                  .map((m) => {
                    const loc = clubPorId.get(m.local_id);
                    const vis = clubPorId.get(m.visitante_id);
                    const esMio = m.local_id === state.miClubId || m.visitante_id === state.miClubId;
                    return `
                      <div class="px-3.5 py-2.5 rounded-xl bg-panel/70 border ${esMio ? 'border-emerald-500/40' : 'border-white/5'} flex items-center justify-between gap-2 text-xs sm:text-sm">
                        <div class="min-w-0 flex-1">
                          <p class="text-[11px] text-slate-400 tabular-nums">Fecha ${m.jornada} · ${esc(m.fase.replace('_', ' '))}</p>
                          <p class="text-white truncate flex flex-wrap items-center gap-1">
                            <button type="button" data-visor-club="${esc(m.local_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(loc?.nombre)}</button>
                            <span class="text-slate-500">vs</span>
                            <button type="button" data-visor-club="${esc(m.visitante_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(vis?.nombre)}</button>
                          </p>
                        </div>
                        <div class="font-mono font-bold shrink-0 tabular-nums ${m.jugado ? 'text-emerald-400' : 'text-slate-500'}">
                          ${m.jugado ? `${m.goles_local} - ${m.goles_visitante}` : 'Pend.'}
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>
            </div>`
          : ''
      }
    </div>
  `;

  document.querySelectorAll('.btn-tab-comp').forEach((b) => {
    b.onclick = () => {
      state.competicionActivaId = b.dataset.compId;
      state.compJornadaFiltro = 'ACTUAL';
      renderCompeticiones();
    };
  });

  document.querySelectorAll('.row-visor-club').forEach((tr) => {
    tr.onclick = () => {
      if (tr.dataset.visorClub) abrirModalVisorClub(tr.dataset.visorClub);
    };
    tr.onkeydown = (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && tr.dataset.visorClub) {
        e.preventDefault();
        abrirModalVisorClub(tr.dataset.visorClub);
      }
    };
  });

  document.querySelectorAll('.btn-visor-club').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      if (btn.dataset.visorClub) abrirModalVisorClub(btn.dataset.visorClub);
    };
  });

  const btnMio = document.getElementById('btn-toggle-mio');
  if (btnMio) {
    btnMio.onclick = () => {
      state.compFiltroSoloMio = !state.compFiltroSoloMio;
      renderCompeticiones();
    };
  }

  const selJ = document.getElementById('sel-jornada-comp');
  if (selJ) {
    selJ.onchange = (e) => {
      state.compJornadaFiltro = e.target.value;
      renderCompeticiones();
    };
  }
}

// ============================================================================
// VISTA DE PLANTILLA
// ============================================================================
function renderPlantilla() {
  const root = document.getElementById('view-plantilla');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  const ordenPos = { POR: 1, DEF: 2, MED: 3, DEL: 4 };
  const jugadores = state.jugadores
    .filter((j) => j.club_id === club.id && !j.retirado)
    .map(normalizarAtributosJugador)
    .sort((a, b) => b.titular - a.titular || ordenPos[a.posicion] - ordenPos[b.posicion] || b.media - a.media);

  const titularesCount = jugadores.filter((j) => j.titular).length;
  const porVencer = jugadores.filter((j) => j.anios_contrato <= 1);
  const juvCfg = normalizarJuvenilesConfig(club);
  const nivelInfo = OJEADORES_NIVELES[juvCfg.nivel_ojeadores] || OJEADORES_NIVELES[1];
  const sigNivelInfo = juvCfg.nivel_ojeadores < 5 ? OJEADORES_NIVELES[juvCfg.nivel_ojeadores + 1] : null;
  const busquedaGratis = juvCfg.ultima_busqueda_gratis_temp < state.sala.temporada_actual;

  let cuerpoPlantilla = '';
  if (state.plantillaSubtab === 'juveniles') {
    cuerpoPlantilla = `
      <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p class="text-xs text-emerald-400 font-semibold">Red de Ojeadores · Nivel ${juvCfg.nivel_ojeadores}/5</p>
            <h3 class="font-display text-2xl font-bold text-white">${esc(nivelInfo.nombre)}</h3>
            <p class="text-xs text-slate-300 tabular-nums mt-0.5">
              Captación 16–18 años: <strong class="text-white">${nivelInfo.mediaMin}–${nivelInfo.mediaMax} MED</strong> · Potencial <strong class="text-amber-300">${nivelInfo.potMin}–${nivelInfo.potMax}</strong>
            </p>
          </div>
          <div class="text-left sm:text-right">
            <p class="text-[11px] text-slate-400">Caja del Club</p>
            <p class="font-mono text-base font-bold text-emerald-400 tabular-nums">${formatoDinero(club.presupuesto)}</p>
          </div>
        </div>

        <div class="flex flex-col sm:flex-row gap-2.5">
          <button
            id="btn-buscar-promesas"
            ${!busquedaGratis && club.presupuesto < nivelInfo.costoOjeo ? 'disabled' : ''}
            class="flex-1 min-h-[46px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold tabular-nums"
          >
            ${
              busquedaGratis
                ? 'Buscar Promesas 16–18 años (1ª búsqueda gratis/temp.)'
                : `Nueva Campaña de Ojeo (${formatoDinero(nivelInfo.costoOjeo)})`
            }
          </button>
          ${
            sigNivelInfo
              ? `<button
                  id="btn-mejorar-ojeadores"
                  ${club.presupuesto < nivelInfo.costoMejora ? 'disabled' : ''}
                  class="flex-1 min-h-[46px] px-4 rounded-xl bg-panel hover:bg-slate-700 disabled:opacity-40 border border-amber-500/35 text-amber-300 text-xs font-semibold tabular-nums"
                >
                  Invertir en Ojeadores Nv. ${juvCfg.nivel_ojeadores + 1} (${formatoDinero(nivelInfo.costoMejora)})
                </button>`
              : `<div class="min-h-[46px] px-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 flex items-center justify-center text-xs font-semibold text-emerald-300">
                  Red de Ojeadores al Máximo (Nv. 5)
                </div>`
          }
        </div>
      </div>

      ${
        juvCfg.promesas.length === 0
          ? `<div class="p-8 rounded-2xl bg-surface border border-white/10 text-center text-sm text-slate-400">
              No quedan promesas en cartera. Pulsa "Buscar Promesas" para detectar nuevos talentos de 16–18 años.
            </div>`
          : `<div class="grid grid-cols-1 md:grid-cols-3 gap-3">
              ${juvCfg.promesas
                .map((p) => {
                  const puedePagar = club.presupuesto >= p.costo_fichaje;
                  return `
                    <div class="p-4 rounded-2xl bg-surface border border-white/10 flex flex-col justify-between gap-3">
                      <div class="space-y-1.5">
                        <div class="flex items-start justify-between gap-2">
                          <div class="min-w-0">
                            <p class="font-semibold text-white truncate">${esc(p.nombre)}</p>
                            <p class="text-xs text-slate-400 tabular-nums">${p.posicion} · ${p.edad} años · Pot <strong class="text-amber-300">${p.potencial}</strong></p>
                          </div>
                          <div class="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center font-mono text-sm font-bold text-emerald-300 tabular-nums shrink-0">
                            ${p.media}
                          </div>
                        </div>
                        <p class="text-[11px] text-slate-400 tabular-nums pt-1 border-t border-white/5">
                          Vel ${p.velocidad} · Téc ${p.tecnica} · ${p.altura} cm · 4 años contrato
                        </p>
                      </div>
                      <div class="flex items-center justify-between pt-2 border-t border-white/5 gap-2">
                        <span class="font-mono text-sm font-bold text-white tabular-nums">${formatoDinero(p.costo_fichaje)}</span>
                        <button
                          data-promesa-id="${esc(p.id)}"
                          ${puedePagar ? '' : 'disabled'}
                          class="btn-fichar-promesa min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold"
                        >
                          ${puedePagar ? 'Fichar Promesa' : 'Sin Presupuesto'}
                        </button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
      }
    `;
  } else {
    cuerpoPlantilla = `
      ${
        porVencer.length > 0
          ? `<div class="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p class="text-xs font-semibold text-amber-300">Contratos por vencer esta temporada (${porVencer.length})</p>
                <p class="text-xs text-slate-300 mt-0.5">Si no renuevan antes del cambio de temporada pasarán a Agentes Libres.</p>
              </div>
              <button id="btn-gestionar-vencimientos" class="min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
                Renovar Contratos (${porVencer.length})
              </button>
            </div>`
          : ''
      }

      <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        ${jugadores
          .map((j) => {
            const fArrow = indicadorFlechaEstado(j.forma, 'forma');
            const aArrow = indicadorFlechaEstado(j.animo, 'animo');
            const porVencerJug = j.anios_contrato <= 1;
            return `
              <div data-ficha-id="${esc(j.id)}" role="button" tabindex="0" class="card-ficha-pl cursor-pointer p-3.5 rounded-2xl bg-surface hover:bg-panel/80 border ${porVencerJug ? 'border-amber-500/35' : 'border-white/10'} flex items-center justify-between gap-2.5 transition-colors">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="w-10 h-10 rounded-xl ${j.titular ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300' : 'bg-panel border-white/10 text-slate-400'} border flex items-center justify-center font-mono text-sm font-bold shrink-0 tabular-nums">
                    ${j.media}
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-white truncate">
                      ${esc(j.nombre)} ${j.es_canterano ? '<span class="text-[11px] text-emerald-400">· Cantera</span>' : ''}
                    </p>
                    <p class="text-xs text-slate-400 tabular-nums">
                      ${j.posicion} · ${j.edad}a · <span class="${porVencerJug ? 'text-amber-300 font-semibold' : 'text-slate-300'}">${j.anios_contrato}a cto</span> · ${j.minutos_temporada || 0}m ·
                      <span class="font-mono font-bold ${fArrow.color}" title="Forma física: ${esc(fArrow.etiqueta)}">F${fArrow.simbolo}</span>
                      <span class="font-mono font-bold ${aArrow.color} ml-1" title="Estado de ánimo: ${esc(aArrow.etiqueta)}">A${aArrow.simbolo}</span>
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  ${
                    porVencerJug
                      ? `<button data-renovar-pl="${esc(j.id)}" class="btn-renovar-pl min-h-[44px] px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
                          Renovar
                        </button>`
                      : ''
                  }
                  <button data-vender-id="${esc(j.id)}" class="btn-vender-jug min-h-[44px] px-3 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-xs text-slate-300 hover:text-rose-200">
                    Vender
                  </button>
                </div>
              </div>`;
          })
          .join('')}
      </div>
    `;
  }

  root.innerHTML = `
    <div class="space-y-4">
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-2xl font-bold text-white">Plantilla · ${esc(club.nombre)}</h2>
          <p class="text-xs text-slate-400 tabular-nums">${jugadores.length} jugadores · ${titularesCount}/11 titulares · Contratos, minutos jugados y cantera</p>
        </div>
        <button id="btn-ir-tactica-pl" class="min-h-[40px] px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
          Ir a Táctica y Formaciones →
        </button>
      </div>

      <div class="flex gap-2 overflow-x-auto no-scrollbar">
        <button data-pl-tab="equipo" class="btn-pl-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.plantillaSubtab !== 'juveniles' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Primer Equipo (${jugadores.length})${porVencer.length > 0 ? ` · ${porVencer.length} vence(n)` : ''}
        </button>
        <button data-pl-tab="juveniles" class="btn-pl-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.plantillaSubtab === 'juveniles' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Juveniles / Ojeadores (Nv. ${juvCfg.nivel_ojeadores})
        </button>
      </div>

      ${cuerpoPlantilla}
    </div>
  `;

  document.getElementById('btn-ir-tactica-pl').onclick = () => {
    state.tab = 'tactica';
    renderizarTodo();
  };

  document.querySelectorAll('.btn-pl-subtab').forEach((b) => {
    b.onclick = () => {
      state.plantillaSubtab = b.dataset.plTab;
      renderPlantilla();
    };
  });

  const btnVenc = document.getElementById('btn-gestionar-vencimientos');
  if (btnVenc) btnVenc.onclick = abrirModalRenovacionesFinTemporada;

  document.querySelectorAll('.card-ficha-pl').forEach((card) => {
    card.onclick = () => abrirModalFichaJugador(card.dataset.fichaId);
    card.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrirModalFichaJugador(card.dataset.fichaId);
      }
    };
  });

  document.querySelectorAll('.btn-renovar-pl').forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      b.disabled = true;
      await renovarContratoJugador(b.dataset.renovarPl, { anios: 2, recargar: true });
    };
  });

  document.querySelectorAll('.btn-vender-jug').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      venderJugador(b.dataset.venderId);
    };
  });

  const btnBuscarProm = document.getElementById('btn-buscar-promesas');
  if (btnBuscarProm) {
    btnBuscarProm.onclick = async () => {
      btnBuscarProm.disabled = true;
      await buscarPromesasJuveniles();
    };
  }

  const btnMejOje = document.getElementById('btn-mejorar-ojeadores');
  if (btnMejOje) {
    btnMejOje.onclick = async () => {
      btnMejOje.disabled = true;
      await invertirOjeadoresJuveniles();
    };
  }

  document.querySelectorAll('.btn-fichar-promesa').forEach((b) => {
    b.onclick = () => abrirModalFicharPromesaJuvenil(b.dataset.promesaId);
  });
}

// ============================================================================
// VISTA DE MERCADO DE FICHAJES Y ENTRENADORES
// ============================================================================
function renderMercado() {
  const root = document.getElementById('view-mercado');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  if (state.entrenadores.length === 0) {
    asegurarMercadoEntrenadoresSala();
  }
  if (!state.catalogo?.clubes?.length) {
    cargarCatalogoMundial().then(() => {
      if (state.tab === 'mercado') renderMercado();
    });
  }

  const clubPorId = new Map(state.clubes.map((c) => [c.id, c]));
  const jugPorId = new Map(state.jugadores.map((j) => [j.id, j]));
  const dtActual = normalizarEntrenadorClub(club);
  const dtBonoActual = ENTRENADOR_BONOS[dtActual.estrellas] || ENTRENADOR_BONOS[1];
  const repMiClub = calcularReputacionClub(club);
  const ligaMiClub = state.competiciones.find((c) => c.id === club.liga_id);
  const enPrimera = ligaMiClub?.codigo_externo === 'LIGA_PROFESIONAL';
  const { fichados, vendidos } = obtenerConfigSalaCatalogo();
  const paisesCatalogo = state.catalogo?.paises || [];
  const clubesCatalogo = state.catalogo?.clubes || [];
  const paisesDisponibles = ['Argentina', ...paisesCatalogo];

  const libresTotalesCount = state.jugadores.filter((j) => !j.retirado && !j.club_id && j.en_mercado).length;
  const ofertasRecibidas = state.ofertas.filter((o) => o.club_origen_id === club.id && o.estado === 'PENDIENTE');
  const ofertasAprobadas = state.ofertas.filter((o) => o.club_ofertante_id === club.id && o.estado === 'ACEPTADA');
  const pendientesBadge = ofertasRecibidas.length + ofertasAprobadas.length;

  let cuerpoHtml = '';

  if (state.mercadoSubtab === 'jugadores' || state.mercadoSubtab === 'libres') {
    const soloLibresTab = state.mercadoSubtab === 'libres';
    const locales = state.jugadores
      .filter((j) =>
        !j.retirado &&
        j.club_id !== club.id &&
        (soloLibresTab ? !j.club_id && j.en_mercado : j.en_mercado || Boolean(j.club_id))
      )
      .map((j) => {
        const clubDueno = j.club_id ? clubPorId.get(j.club_id) : null;
        return {
          ...j,
          _esCatalogo: false,
          _clubOrigenObj: clubDueno,
          _clubNombre: clubDueno ? clubDueno.nombre : 'Agente Libre',
          _pais: clubDueno?.pais || 'Argentina',
          _esHumano: Boolean(clubDueno?.es_humano),
          _esLibre: !j.club_id && j.en_mercado,
        };
      });

    const extranjeros = [];
    if (!soloLibresTab) {
      for (const cc of clubesCatalogo) {
        for (const p of cc.jugadores || []) {
          if (fichados.has(p.id)) continue;
          extranjeros.push({
            ...p,
            valor: p.valor || calcularValorJugador(p.media, p.edad),
            _esCatalogo: true,
            _catClub: cc,
            _clubNombre: cc.nombre,
            _pais: cc.pais,
            _liga: cc.liga || '',
            _division: cc.division || 'PRIMERA',
            _esHumano: false,
            _esLibre: false,
          });
        }
        for (const v of vendidos) {
          if (v.club_codigo === cc.codigo) {
            extranjeros.push({
              ...v,
              valor: v.valor || calcularValorJugador(v.media, v.edad),
              _esCatalogo: true,
              _catClub: cc,
              _clubNombre: cc.nombre,
              _pais: cc.pais,
              _liga: cc.liga || '',
              _division: cc.division || 'PRIMERA',
              _esHumano: false,
              _esLibre: false,
            });
          }
        }
      }
    }

    let lista = soloLibresTab
      ? locales
      : state.mercadoFiltroOrigen === 'ARGENTINA'
      ? locales
      : state.mercadoFiltroOrigen === 'CATALOGO'
      ? extranjeros
      : [...locales, ...extranjeros];

    if (!soloLibresTab && state.mercadoFiltroPais !== 'TODOS') {
      lista = lista.filter((j) => j._pais === state.mercadoFiltroPais);
    }

    if (!soloLibresTab) {
      if (state.mercadoFiltroDisponibilidad === 'LIBRES') {
        lista = lista.filter((j) => j._esLibre);
      } else if (state.mercadoFiltroDisponibilidad === 'CLUBES') {
        lista = lista.filter((j) => !j._esLibre);
      }
    }

    if (state.mercadoFiltroPos !== 'TODOS') {
      lista = lista.filter((j) => j.posicion === state.mercadoFiltroPos);
    }

    if (state.mercadoFiltroEdad === 'SUB21') lista = lista.filter((j) => j.edad <= 21);
    else if (state.mercadoFiltroEdad === 'PRIME') lista = lista.filter((j) => j.edad >= 22 && j.edad <= 28);
    else if (state.mercadoFiltroEdad === 'VETERANOS') lista = lista.filter((j) => j.edad >= 29);

    if (Number(state.mercadoFiltroMediaMin) > 0) {
      lista = lista.filter((j) => j.media >= Number(state.mercadoFiltroMediaMin));
    }

    if (state.mercadoBusqueda.trim()) {
      const q = state.mercadoBusqueda.trim().toLowerCase();
      lista = lista.filter(
        (j) =>
          j.nombre.toLowerCase().includes(q) ||
          j._clubNombre.toLowerCase().includes(q) ||
          j._pais.toLowerCase().includes(q) ||
          (j._liga || '').toLowerCase().includes(q)
      );
    }

    if (state.mercadoOrden === 'valor_asc') lista.sort((a, b) => (a._esLibre ? 0 : a.valor) - (b._esLibre ? 0 : b.valor) || b.media - a.media);
    else if (state.mercadoOrden === 'edad_asc') lista.sort((a, b) => a.edad - b.edad || b.media - a.media);
    else lista.sort((a, b) => b.media - a.media || a.valor - b.valor);

    const totalEncontrados = lista.length;
    const visibles = lista.slice(0, 60);
    const visiblesPorKey = new Map();

    cuerpoHtml = `
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
        ${
          soloLibresTab
            ? `<div class="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-200">
                <strong>Agentes Libres (Traspaso $0):</strong> Sin costo de pase, pero exigen un salario más alto por fecha. Estrellas (78+ MED) pueden rechazar ofertas de Segunda División o baja reputación.
              </div>`
            : ''
        }

        <div class="flex flex-col sm:flex-row gap-2.5">
          <input id="inp-mkt-buscar" type="search" value="${esc(state.mercadoBusqueda)}" placeholder="${soloLibresTab ? 'Buscar agente libre por nombre...' : 'Buscar futbolista, club o país...'}" class="flex-1 min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
          <div class="flex gap-1.5 overflow-x-auto no-scrollbar">
            ${['TODOS', 'POR', 'DEF', 'MED', 'DEL']
              .map(
                (pos) => `
                <button data-pos="${pos}" class="btn-mkt-pos min-h-[44px] px-3.5 rounded-xl text-xs font-semibold shrink-0 ${
                  state.mercadoFiltroPos === pos ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300'
                }">
                  ${pos}
                </button>`
              )
              .join('')}
          </div>
        </div>

        <div class="grid grid-cols-2 ${soloLibresTab ? 'lg:grid-cols-3' : 'lg:grid-cols-6'} gap-2.5">
          ${
            soloLibresTab
              ? ''
              : `<div>
                  <label class="block text-[11px] text-slate-400 mb-1">Origen</label>
                  <select id="sel-mkt-origen" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
                    <option value="TODOS" ${state.mercadoFiltroOrigen === 'TODOS' ? 'selected' : ''}>Global + Argentina</option>
                    <option value="ARGENTINA" ${state.mercadoFiltroOrigen === 'ARGENTINA' ? 'selected' : ''}>Solo Argentina</option>
                    <option value="CATALOGO" ${state.mercadoFiltroOrigen === 'CATALOGO' ? 'selected' : ''}>Catálogo Mundial (13 Países)</option>
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] text-slate-400 mb-1">País</label>
                  <select id="sel-mkt-pais" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
                    <option value="TODOS" ${state.mercadoFiltroPais === 'TODOS' ? 'selected' : ''}>Todos los países</option>
                    ${paisesDisponibles
                      .map((pais) => `<option value="${esc(pais)}" ${state.mercadoFiltroPais === pais ? 'selected' : ''}>${esc(pais)}</option>`)
                      .join('')}
                  </select>
                </div>
                <div>
                  <label class="block text-[11px] text-slate-400 mb-1">Situación</label>
                  <select id="sel-mkt-disp" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
                    <option value="TODOS" ${state.mercadoFiltroDisponibilidad === 'TODOS' ? 'selected' : ''}>Libres y Clubes</option>
                    <option value="LIBRES" ${state.mercadoFiltroDisponibilidad === 'LIBRES' ? 'selected' : ''}>Solo Agentes Libres</option>
                    <option value="CLUBES" ${state.mercadoFiltroDisponibilidad === 'CLUBES' ? 'selected' : ''}>Con Club</option>
                  </select>
                </div>`
          }
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Edad</label>
            <select id="sel-mkt-edad" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="TODAS" ${state.mercadoFiltroEdad === 'TODAS' ? 'selected' : ''}>Todas</option>
              <option value="SUB21" ${state.mercadoFiltroEdad === 'SUB21' ? 'selected' : ''}>≤ 21 años</option>
              <option value="PRIME" ${state.mercadoFiltroEdad === 'PRIME' ? 'selected' : ''}>22 – 28 años</option>
              <option value="VETERANOS" ${state.mercadoFiltroEdad === 'VETERANOS' ? 'selected' : ''}>29+ años</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Media Mínima</label>
            <select id="sel-mkt-media" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="0" ${Number(state.mercadoFiltroMediaMin) === 0 ? 'selected' : ''}>Cualquiera</option>
              <option value="70" ${Number(state.mercadoFiltroMediaMin) === 70 ? 'selected' : ''}>70+ MED</option>
              <option value="75" ${Number(state.mercadoFiltroMediaMin) === 75 ? 'selected' : ''}>75+ MED</option>
              <option value="80" ${Number(state.mercadoFiltroMediaMin) === 80 ? 'selected' : ''}>80+ MED</option>
              <option value="85" ${Number(state.mercadoFiltroMediaMin) === 85 ? 'selected' : ''}>85+ MED</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Orden</label>
            <select id="sel-mkt-orden" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="media_desc" ${state.mercadoOrden === 'media_desc' ? 'selected' : ''}>Mayor Media</option>
              <option value="valor_asc" ${state.mercadoOrden === 'valor_asc' ? 'selected' : ''}>Menor Costo</option>
              <option value="edad_asc" ${state.mercadoOrden === 'edad_asc' ? 'selected' : ''}>Más Jóvenes</option>
            </select>
          </div>
        </div>

        <p class="text-[11px] text-slate-400 tabular-nums">
          Mostrando ${visibles.length} de ${totalEncontrados} ${soloLibresTab ? 'agentes libres disponibles' : 'futbolistas'}. Tu club: <strong class="text-slate-200">${enPrimera ? '1ª División' : '2ª División'} · Rep ${repMiClub}</strong>.
        </p>
      </div>

      ${
        visibles.length === 0
          ? `<div class="p-8 rounded-2xl bg-surface border border-white/10 text-center text-sm text-slate-400">No hay jugadores que coincidan con los filtros seleccionados.</div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              ${visibles
                .map((j, idx) => {
                  const key = `${j._esCatalogo ? 'cat' : 'loc'}_${idx}`;
                  visiblesPorKey.set(key, j);
                  const jNorm = normalizarAtributosJugador(j);
                  const fArrow = indicadorFlechaEstado(jNorm.forma, 'forma');
                  const aArrow = indicadorFlechaEstado(jNorm.animo, 'animo');
                  const sueldoLibre = j._esLibre ? calcularSalarioAgenteLibre(jNorm.media, jNorm.edad) : 0;
                  const repEval = evaluarReputacionFichaje(club, jNorm, {
                    clubOrigen: j._esCatalogo ? null : j._clubOrigenObj,
                    catClub: j._catClub || null,
                  });
                  return `
                    <div data-mkt-key="${esc(key)}" role="button" tabindex="0" class="card-ficha-mkt cursor-pointer p-4 rounded-2xl bg-surface hover:bg-panel/80 border border-white/10 flex flex-col justify-between gap-3 transition-colors">
                      <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                          <p class="font-semibold text-white truncate">${esc(j.nombre)}</p>
                          <p class="text-xs text-slate-400 tabular-nums">
                            ${j.posicion} · ${j.edad} años · Pot ${j.potencial || j.media}
                            <span class="font-mono font-bold ${fArrow.color} ml-1" title="Forma: ${esc(fArrow.etiqueta)}">F${fArrow.simbolo}</span>
                            <span class="font-mono font-bold ${aArrow.color} ml-0.5" title="Ánimo: ${esc(aArrow.etiqueta)}">A${aArrow.simbolo}</span>
                          </p>
                          <p class="text-[11px] mt-1 ${j._esLibre ? 'text-emerald-400 font-medium' : j._esHumano ? 'text-amber-300 font-medium' : 'text-slate-300'} truncate">
                            ${esc(j._clubNombre)}${j._esHumano ? ' (Usuario)' : !j._esLibre ? ` · ${esc(j._pais)}${j._catClub?.division === 'SEGUNDA' ? ' (2ª)' : ''}` : ` · Sueldo ${formatoDinero(sueldoLibre)}/f`}
                          </p>
                          ${
                            !repEval.aceptado
                              ? `<p class="text-[11px] text-rose-300 mt-1 truncate">Rechaza (${!enPrimera && repEval.repRequerida <= 72 ? 'Exige 1ª Div.' : `Rep ≥ ${repEval.repRequerida}`})</p>`
                              : ''
                          }
                        </div>
                        <div class="w-10 h-10 rounded-xl bg-panel border border-white/10 flex items-center justify-center font-mono text-sm font-bold text-emerald-400 tabular-nums shrink-0">
                          ${j.media}
                        </div>
                      </div>
                      <div class="flex items-center justify-between pt-2 border-t border-white/5 gap-2">
                        <span class="font-mono text-sm font-bold ${j._esLibre ? 'text-emerald-400' : 'text-white'} tabular-nums">${j._esLibre ? 'Pase $0' : formatoDinero(j.valor)}</span>
                        ${
                          !repEval.aceptado
                            ? `<button type="button" data-bloqueado="1" class="min-h-[40px] px-3 rounded-xl bg-panel/60 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                                Sin Reputación
                              </button>`
                            : j._esCatalogo
                            ? `<button data-cat-jug="${esc(j.id)}" data-cat-club="${esc(j._catClub.codigo)}" class="btn-neg-cat min-h-[40px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                                Negociar
                              </button>`
                            : !j._esLibre
                            ? `<button data-ofertar-id="${esc(j.id)}" class="btn-ofertar-jug min-h-[40px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-300 text-xs font-semibold">
                                ${j._esHumano ? 'Pujar' : 'Negociar'}
                              </button>`
                            : `<button data-fichar-id="${esc(j.id)}" class="btn-fichar min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                                Fichar $0 y Nombrar
                              </button>`
                        }
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
      }
    `;
    state._visiblesMercadoMap = visiblesPorKey;
  } else if (state.mercadoSubtab === 'entrenadores') {
    const localesDt = state.entrenadores
      .filter((e) => e.en_mercado)
      .map((e) => ({
        ...e,
        _pais: e.nacionalidad || 'Argentina',
        _clubOrigen: 'Mercado Local',
      }));

    const nombresVistosDt = new Set(localesDt.map((d) => d.nombre.trim().toLowerCase()));
    if (dtActual?.nombre) nombresVistosDt.add(dtActual.nombre.trim().toLowerCase());

    const catalogoDts = [];
    for (const cc of clubesCatalogo) {
      if (!cc.entrenador || fichados.has(cc.entrenador.id) || cc.entrenador.id === dtActual.id) continue;
      const key = cc.entrenador.nombre.trim().toLowerCase();
      if (nombresVistosDt.has(key)) continue;
      nombresVistosDt.add(key);
      catalogoDts.push({
        ...cc.entrenador,
        _pais: cc.pais,
        _clubOrigen: `${cc.nombre}${cc.division === 'SEGUNDA' ? ' (2ª)' : ''}`,
      });
    }

    const dtsPorPaisObj = state.catalogo?.directores_tecnicos_por_pais || {};
    const paisDts = [];
    for (const [paisLiga, arr] of Object.entries(dtsPorPaisObj)) {
      for (const dtPais of arr || []) {
        if (!dtPais || fichados.has(dtPais.id) || dtPais.id === dtActual.id) continue;
        const key = dtPais.nombre.trim().toLowerCase();
        if (nombresVistosDt.has(key)) continue;
        nombresVistosDt.add(key);
        paisDts.push({
          ...dtPais,
          _pais: dtPais.pais_liga || paisLiga,
          _clubOrigen: `Escuelas ${paisLiga}`,
        });
      }
    }

    let disponibles = [...localesDt, ...catalogoDts, ...paisDts];
    if (state.mercadoFiltroPais !== 'TODOS') {
      disponibles = disponibles.filter((d) => d._pais === state.mercadoFiltroPais);
    }
    disponibles.sort((a, b) => b.estrellas - a.estrellas || a.costo_fichaje - b.costo_fichaje);

    cuerpoHtml = `
      <div class="p-5 rounded-2xl bg-surface border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <p class="text-xs text-emerald-400 font-semibold">Director Técnico Actual · ${esc(club.nombre)}</p>
          <h3 class="font-display text-2xl font-bold text-white">
            ${esc(dtActual.nombre)} <span class="font-mono text-amber-400 text-lg">${estrellasTexto(dtActual.estrellas)}</span>
          </h3>
          <p class="text-xs text-slate-300 tabular-nums">
            Estilo preferido: <strong class="text-white">${esc(ESTILOS_JUEGO[dtActual.estilo_preferido]?.nombre || 'Equilibrado')}</strong> ·
            Bono rendimiento: <strong class="text-emerald-400">+${dtBonoActual.rendimiento.toFixed(1)}</strong> (${club.estilo_juego === dtActual.estilo_preferido ? `+${ESTILO_AFINIDAD_BONO} por afinidad táctica` : 'cambia estilo para +0.8 extra'}) ·
            Cantera Sub-23: <strong class="text-amber-300">+${dtBonoActual.canteraExtraFijo}${dtBonoActual.canteraBonusProb > 0 ? '/+' + (dtBonoActual.canteraExtraFijo + 1) : ''} MED/año</strong>
          </p>
        </div>
        <div class="w-full sm:w-52 shrink-0">
          <label class="block text-[11px] text-slate-400 mb-1">Filtrar DT por País</label>
          <select id="sel-mkt-pais" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
            <option value="TODOS" ${state.mercadoFiltroPais === 'TODOS' ? 'selected' : ''}>Argentina + 13 Países</option>
            ${paisesDisponibles
              .map((pais) => `<option value="${esc(pais)}" ${state.mercadoFiltroPais === pais ? 'selected' : ''}>${esc(pais)}</option>`)
              .join('')}
          </select>
        </div>
      </div>

      ${
        disponibles.length === 0
          ? `<div class="p-8 rounded-2xl bg-surface border border-white/10 text-center text-sm text-slate-400">No hay directores técnicos disponibles con ese filtro.</div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              ${disponibles
                .map((dt) => {
                  const bono = ENTRENADOR_BONOS[dt.estrellas] || ENTRENADOR_BONOS[1];
                  const puedePagar = club.presupuesto >= dt.costo_fichaje;
                  const coincideEstilo = club.estilo_juego === dt.estilo_preferido;
                  return `
                    <div class="p-4 rounded-2xl bg-surface border border-white/10 flex flex-col justify-between gap-3">
                      <div class="space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-mono text-sm font-bold text-amber-400">${estrellasTexto(dt.estrellas)}</span>
                          <span class="text-[11px] text-slate-400">${esc(bono.etiqueta)}</span>
                        </div>
                        <p class="font-semibold text-white text-base">${esc(dt.nombre)}</p>
                        <p class="text-[11px] text-slate-400">${esc(dt._clubOrigen)} · ${esc(dt._pais)}</p>
                        <p class="text-xs text-slate-300">
                          Estilo: <strong class="${coincideEstilo ? 'text-emerald-400' : 'text-white'}">${esc(ESTILOS_JUEGO[dt.estilo_preferido]?.nombre || dt.estilo_preferido)}</strong>
                          ${coincideEstilo ? ' (Afinidad +0.8)' : ''}
                        </p>
                        <div class="text-[11px] text-slate-400 space-y-0.5 pt-1 border-t border-white/5 tabular-nums">
                          <p>Bono de partido: <strong class="text-emerald-400">+${bono.rendimiento.toFixed(1)}</strong> por línea</p>
                          <p>Desarrollo Sub-23: <strong class="text-amber-300">+${bono.canteraExtraFijo}${bono.canteraBonusProb > 0 ? ` a +${bono.canteraExtraFijo + 1}` : ''} MED/temporada</strong></p>
                        </div>
                      </div>
                      <div class="flex items-center justify-between pt-2 border-t border-white/5 gap-2">
                        <span class="font-mono text-sm font-bold text-white tabular-nums">${formatoDinero(dt.costo_fichaje)}</span>
                        <button
                          data-dt-id="${esc(dt.id)}"
                          ${puedePagar ? '' : 'disabled'}
                          class="btn-contratar-dt min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold"
                        >
                          ${puedePagar ? 'Contratar DT' : 'Sin Presupuesto'}
                        </button>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
      }
    `;
  } else {
    const recibidasTodas = state.ofertas
      .filter((o) => o.club_origen_id === club.id)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const enviadasTodas = state.ofertas
      .filter((o) => o.club_ofertante_id === club.id)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

    cuerpoHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <h3 class="font-display text-xl font-bold text-white">Ofertas Recibidas por tus Jugadores</h3>
          ${
            recibidasTodas.length === 0
              ? `<p class="text-xs text-slate-400">No has recibido pujas por tus futbolistas.</p>`
              : `<div class="space-y-2.5">
                  ${recibidasTodas
                    .map((o) => {
                      const jug = jugPorId.get(o.jugador_id);
                      const ofertante = clubPorId.get(o.club_ofertante_id);
                      return `
                        <div class="p-3.5 rounded-xl bg-panel/70 border border-white/10 space-y-2">
                          <div class="flex items-center justify-between gap-2">
                            <div class="min-w-0">
                              <p class="text-sm font-semibold text-white truncate">${esc(jug?.nombre || 'Jugador')}</p>
                              <p class="text-xs text-slate-400 truncate">De: ${esc(ofertante?.nombre || 'Club')} · Estado: <strong class="text-amber-300">${esc(o.estado)}</strong></p>
                            </div>
                            <span class="font-mono text-sm font-bold text-emerald-400 tabular-nums shrink-0">${formatoDinero(o.monto_oferta)}</span>
                          </div>
                          ${o.mensaje ? `<p class="text-[11px] text-slate-300">"${esc(o.mensaje)}"</p>` : ''}
                          ${
                            o.estado === 'PENDIENTE'
                              ? `<div class="flex gap-2 pt-1">
                                  <button data-resp-id="${esc(o.id)}" data-aceptar="1" class="btn-resp-oferta flex-1 min-h-[40px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">Aceptar Puja</button>
                                  <button data-resp-id="${esc(o.id)}" data-aceptar="0" class="btn-resp-oferta flex-1 min-h-[40px] rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/30 text-rose-200 text-xs font-semibold">Rechazar</button>
                                </div>`
                              : ''
                          }
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </section>

        <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <h3 class="font-display text-xl font-bold text-white">Tus Pujas Realizadas</h3>
          ${
            enviadasTodas.length === 0
              ? `<p class="text-xs text-slate-400">Aún no enviaste ofertas a otros clubes humanos.</p>`
              : `<div class="space-y-2.5">
                  ${enviadasTodas
                    .map((o) => {
                      const jug = jugPorId.get(o.jugador_id);
                      const origen = clubPorId.get(o.club_origen_id);
                      return `
                        <div class="p-3.5 rounded-xl bg-panel/70 border border-white/10 space-y-2">
                          <div class="flex items-center justify-between gap-2">
                            <div class="min-w-0">
                              <p class="text-sm font-semibold text-white truncate">${esc(jug?.nombre || 'Jugador')}</p>
                              <p class="text-xs text-slate-400 truncate">Club: ${esc(origen?.nombre || 'Club')} · <strong class="${
                                o.estado === 'ACEPTADA' ? 'text-emerald-400' : o.estado === 'RECHAZADA' ? 'text-rose-400' : 'text-amber-300'
                              }">${esc(o.estado)}</strong></p>
                            </div>
                            <span class="font-mono text-sm font-bold text-white tabular-nums shrink-0">${formatoDinero(o.monto_oferta)}</span>
                          </div>
                          ${
                            o.estado === 'ACEPTADA'
                              ? `<button data-concretar-id="${esc(o.id)}" class="btn-concretar-puja w-full min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                                  Concretar Compra y Editar Nombre
                                </button>`
                              : o.estado === 'PENDIENTE' && jug
                              ? `<button data-ofertar-id="${esc(jug.id)}" class="btn-ofertar-jug w-full min-h-[40px] rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-amber-300 text-xs font-semibold">
                                  Subir Puja
                                </button>`
                              : ''
                          }
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </section>
      </div>
    `;
  }

  root.innerHTML = `
    <div class="space-y-4">
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-2xl font-bold text-white">Mercado Global y Entrenadores</h2>
          <p class="text-xs text-slate-400">Ficha jugadores y DT de Argentina y 13 ligas del mundo, o incorpora agentes libres a costo $0.</p>
        </div>
        <div class="flex items-center gap-3">
          <p class="font-mono text-xs sm:text-sm font-bold text-slate-300 tabular-nums">
            Rep ${repMiClub} · <span class="text-emerald-400">Caja: ${formatoDinero(club.presupuesto)}</span>
          </p>
        </div>
      </div>

      <div class="flex gap-2 overflow-x-auto no-scrollbar">
        <button data-subtab="jugadores" class="btn-mkt-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.mercadoSubtab === 'jugadores' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Futbolistas
        </button>
        <button data-subtab="libres" class="btn-mkt-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.mercadoSubtab === 'libres' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Jugadores Libres (${libresTotalesCount})
        </button>
        <button data-subtab="entrenadores" class="btn-mkt-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.mercadoSubtab === 'entrenadores' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Entrenadores (DT)
        </button>
        <button data-subtab="negociaciones" class="btn-mkt-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.mercadoSubtab === 'negociaciones' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Pujas y Ofertas${pendientesBadge > 0 ? ` (${pendientesBadge})` : ''}
        </button>
      </div>

      ${cuerpoHtml}
    </div>
  `;

  document.querySelectorAll('.btn-mkt-subtab').forEach((b) => {
    b.onclick = () => {
      state.mercadoSubtab = b.dataset.subtab;
      renderMercado();
    };
  });

  const inpBuscar = document.getElementById('inp-mkt-buscar');
  if (inpBuscar) {
    inpBuscar.oninput = (e) => {
      state.mercadoBusqueda = e.target.value;
      renderMercado();
      const inp = document.getElementById('inp-mkt-buscar');
      if (inp) {
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    };
  }

  document.querySelectorAll('.btn-mkt-pos').forEach((b) => {
    b.onclick = () => {
      state.mercadoFiltroPos = b.dataset.pos;
      renderMercado();
    };
  });

  const selOrigen = document.getElementById('sel-mkt-origen');
  if (selOrigen) selOrigen.onchange = (e) => { state.mercadoFiltroOrigen = e.target.value; renderMercado(); };

  const selPais = document.getElementById('sel-mkt-pais');
  if (selPais) selPais.onchange = (e) => { state.mercadoFiltroPais = e.target.value; renderMercado(); };

  const selDisp = document.getElementById('sel-mkt-disp');
  if (selDisp) selDisp.onchange = (e) => { state.mercadoFiltroDisponibilidad = e.target.value; renderMercado(); };

  const selEdad = document.getElementById('sel-mkt-edad');
  if (selEdad) selEdad.onchange = (e) => { state.mercadoFiltroEdad = e.target.value; renderMercado(); };

  const selMedia = document.getElementById('sel-mkt-media');
  if (selMedia) selMedia.onchange = (e) => { state.mercadoFiltroMediaMin = Number(e.target.value); renderMercado(); };

  const selOrden = document.getElementById('sel-mkt-orden');
  if (selOrden) selOrden.onchange = (e) => { state.mercadoOrden = e.target.value; renderMercado(); };

  document.querySelectorAll('.card-ficha-mkt').forEach((card) => {
    const abrir = () => {
      const item = state._visiblesMercadoMap?.get(card.dataset.mktKey);
      if (!item) return;
      abrirModalFichaJugador(item, { catClub: item._catClub || null, esCatalogo: Boolean(item._esCatalogo) });
    };
    card.onclick = abrir;
    card.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrir();
      }
    };
  });

  document.querySelectorAll('.btn-fichar').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      abrirModalCompraJugador(b.dataset.ficharId);
    };
  });

  document.querySelectorAll('.btn-ofertar-jug').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      abrirModalOfertarJugador(b.dataset.ofertarId);
    };
  });

  document.querySelectorAll('.btn-neg-cat').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      abrirModalNegociarCatalogoJugador(b.dataset.catJug, b.dataset.catClub);
    };
  });

  document.querySelectorAll('.btn-contratar-dt').forEach((b) => {
    b.onclick = () => contratarEntrenador(b.dataset.dtId);
  });

  document.querySelectorAll('.btn-resp-oferta').forEach((b) => {
    b.onclick = () => responderOfertaRecibida(b.dataset.respId, b.dataset.aceptar === '1');
  });

  document.querySelectorAll('.btn-concretar-puja').forEach((b) => {
    b.onclick = () => concretarCompraOfertaAceptada(b.dataset.concretarId);
  });
}

// ============================================================================
// VISTA DE FINANZAS, ESTADIO Y PATROCINIOS
// ============================================================================
function renderFinanzas() {
  const root = document.getElementById('view-finanzas');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  const estCfg = normalizarEstadioConfig(club);
  const compDiv = state.competiciones.find((c) => c.id === club.liga_id);
  const divCodigo = compDiv?.codigo_externo || 'PRIMERA_NACIONAL';
  const pat = normalizarPatrocinio(club, divCodigo, state.sala.temporada_actual);
  const capActual = ESTADIO_AREAS.tribunas.niveles[estCfg.tribunas - 1]?.capacidad || 8000;
  const comActual = ESTADIO_AREAS.comercio.niveles[estCfg.comercio - 1]?.ingresoLocal || 45000;

  const movsClub = state.movimientos.filter((m) => m.club_id === club.id);
  const ingresosTemp = movsClub
    .filter((m) => m.temporada === state.sala.temporada_actual && m.monto > 0)
    .reduce((s, m) => s + m.monto, 0);
  const egresosTemp = movsClub
    .filter((m) => m.temporada === state.sala.temporada_actual && m.monto < 0)
    .reduce((s, m) => s + Math.abs(m.monto), 0);

  root.innerHTML = `
    <div class="space-y-5">
      <!-- Resumen Económico -->
      <section class="p-5 rounded-2xl bg-surface border border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <p class="text-xs text-slate-400">Caja Disponible</p>
          <p class="font-mono text-2xl font-bold text-emerald-400 tabular-nums mt-0.5">${formatoDinero(club.presupuesto)}</p>
        </div>
        <div>
          <p class="text-xs text-slate-400">Ingresos Temp. ${state.sala.temporada_actual}</p>
          <p class="font-mono text-xl font-bold text-white tabular-nums mt-0.5">+${formatoDinero(ingresosTemp)}</p>
        </div>
        <div>
          <p class="text-xs text-slate-400">Inversión / Fichajes</p>
          <p class="font-mono text-xl font-bold text-rose-300 tabular-nums mt-0.5">-${formatoDinero(egresosTemp)}</p>
        </div>
        <div>
          <p class="text-xs text-slate-400">${esc(club.estadio)}</p>
          <p class="font-mono text-xl font-bold text-amber-400 tabular-nums mt-0.5">${capActual.toLocaleString('es-AR')} esp.</p>
        </div>
      </section>

      <!-- Patrocinios de la Temporada -->
      <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="font-display text-2xl font-bold text-white">Patrocinio Principal · Temporada ${state.sala.temporada_actual}</h2>
            <p class="text-xs text-slate-400">
              Elige un sponsor al comenzar la temporada para cobrar un monto fijo por cada partido jugado y un bono al cumplir el objetivo.
            </p>
          </div>
          ${
            pat.activo
              ? `<span class="text-xs font-semibold text-emerald-400">Contrato Vigente</span>`
              : `<span class="text-xs font-semibold text-amber-400">3 Ofertas Disponibles</span>`
          }
        </div>

        ${
          pat.activo
            ? `<div class="p-4 sm:p-5 rounded-2xl bg-emerald-950/25 border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div class="space-y-1">
                  <p class="text-xs text-emerald-400 font-semibold">${esc(pat.activo.rubro || 'Sponsor Oficial')} · Perfil ${esc(pat.activo.perfil || '')}</p>
                  <h3 class="font-display text-2xl font-bold text-white">${esc(pat.activo.nombre)}</h3>
                  <p class="text-xs text-slate-300">Objetivo de temporada: <strong class="text-white">${esc(pat.activo.objetivo_texto)}</strong></p>
                </div>
                <div class="grid grid-cols-2 gap-4 sm:text-right border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0 shrink-0 tabular-nums">
                  <div>
                    <p class="text-[11px] text-slate-400">Pago por Partido</p>
                    <p class="font-mono text-base font-bold text-emerald-400">+${formatoDinero(pat.activo.pago_por_partido)}</p>
                  </div>
                  <div>
                    <p class="text-[11px] text-slate-400">Bono por Objetivo</p>
                    <p class="font-mono text-base font-bold text-amber-400">+${formatoDinero(pat.activo.objetivo_bono)}</p>
                  </div>
                </div>
              </div>`
            : `<div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                ${pat.ofertas
                  .map(
                    (of) => `
                    <div class="p-4 rounded-2xl bg-panel/70 border border-white/10 flex flex-col justify-between gap-4">
                      <div class="space-y-2">
                        <div class="flex items-center justify-between gap-2">
                          <span class="text-xs font-semibold text-emerald-400">${esc(of.perfil)}</span>
                          <span class="text-[11px] text-slate-400">${esc(of.rubro)}</span>
                        </div>
                        <h3 class="font-display text-xl font-bold text-white">${esc(of.nombre)}</h3>
                        <div class="pt-1 space-y-1 text-xs tabular-nums">
                          <p class="flex justify-between text-slate-300">
                            <span>Pago por partido:</span>
                            <strong class="font-mono text-emerald-400">+${formatoDinero(of.pago_por_partido)}</strong>
                          </p>
                          <p class="flex justify-between text-slate-300">
                            <span>Bono objetivo:</span>
                            <strong class="font-mono text-amber-400">+${formatoDinero(of.objetivo_bono)}</strong>
                          </p>
                        </div>
                        <p class="text-[11px] text-slate-300 pt-1 border-t border-white/10">
                          Objetivo: <strong class="text-white">${esc(of.objetivo_texto)}</strong>
                        </p>
                      </div>
                      <button data-sponsor-id="${esc(of.id)}" class="btn-firmar-sponsor w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors">
                        Firmar Contrato
                      </button>
                    </div>`
                  )
                  .join('')}
              </div>`
        }
      </section>

      <!-- Estadio e Infraestructura -->
      <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="font-display text-2xl font-bold text-white">Infraestructura del Estadio</h2>
            <p class="text-xs text-slate-400">
              Las ampliaciones tienen costo escalonado y demoran fechas de juego en construirse. Ingreso comercial actual: <strong class="font-mono text-white">${formatoDinero(comActual)}</strong>/local.
            </p>
          </div>
          <span class="font-mono text-xs font-semibold text-slate-300 tabular-nums">Nivel General ${club.estadio_nivel || 1}/5</span>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          ${Object.entries(ESTADIO_AREAS)
            .map(([areaKey, areaInfo]) => {
              const nivelAct = estCfg[areaKey] || 1;
              const infoAct = areaInfo.niveles[nivelAct - 1];
              const infoSig = nivelAct < 5 ? areaInfo.niveles[nivelAct] : null;
              const obraActiva = estCfg.obras.find((o) => o.area === areaKey);
              const puedePagar = infoSig && club.presupuesto >= infoSig.costo;
              const progreso = obraActiva
                ? Math.round(((obraActiva.jornadas_totales - obraActiva.jornadas_restantes) / Math.max(1, obraActiva.jornadas_totales)) * 100)
                : 0;

              return `
                <div class="p-4 rounded-2xl bg-panel/65 border border-white/10 flex flex-col justify-between gap-4">
                  <div class="space-y-2">
                    <div class="flex items-center justify-between gap-2">
                      <h3 class="font-display text-xl font-bold text-white">${esc(areaInfo.nombre)}</h3>
                      <span class="font-mono text-xs font-bold text-emerald-400 tabular-nums">Nv. ${nivelAct}/5</span>
                    </div>
                    <p class="text-xs text-amber-300 font-medium">${esc(infoAct?.etiqueta || '')}</p>
                    <p class="text-xs text-slate-400">${esc(areaInfo.descripcion)}</p>
                  </div>

                  ${
                    obraActiva
                      ? `<div class="p-3 rounded-xl bg-canvas border border-emerald-500/30 space-y-2">
                          <div class="flex justify-between text-xs tabular-nums">
                            <span class="text-emerald-300 font-semibold">En obra → Nv. ${obraActiva.nivel_destino}</span>
                            <span class="font-mono text-white">${obraActiva.jornadas_restantes} fecha(s)</span>
                          </div>
                          <div class="w-full h-2 rounded-full bg-panel overflow-hidden">
                            <div class="h-full bg-emerald-500 transition-all" style="width: ${Math.max(12, progreso)}%"></div>
                          </div>
                        </div>`
                      : infoSig
                      ? `<div class="space-y-2 pt-2 border-t border-white/10">
                          <div class="flex justify-between text-xs tabular-nums">
                            <span class="text-slate-300">Nv. ${infoSig.nivel}: ${esc(infoSig.etiqueta)}</span>
                            <span class="font-mono text-slate-400">${infoSig.fechas} fechas</span>
                          </div>
                          <button
                            data-obra-area="${areaKey}"
                            ${puedePagar ? '' : 'disabled'}
                            class="btn-mejorar-estadio w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold tabular-nums transition-colors"
                          >
                            ${puedePagar ? `Construir (${formatoDinero(infoSig.costo)})` : `Falta presupuesto (${formatoDinero(infoSig.costo)})`}
                          </button>
                        </div>`
                      : `<div class="p-3 rounded-xl bg-canvas border border-white/10 text-center text-xs font-semibold text-emerald-400">
                          Infraestructura al Máximo
                        </div>`
                  }
                </div>`;
            })
            .join('')}
        </div>
      </section>

      <!-- Premios e Historial Económico -->
      <section class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <h3 class="font-display text-xl font-bold text-white">Escala de Premios</h3>
          <div class="space-y-2 text-xs tabular-nums">
            <div class="p-3 rounded-xl bg-panel/60 flex justify-between">
              <span class="text-slate-300">Campeón Liga Profesional</span>
              <strong class="font-mono text-amber-400">${formatoDinero(2500000)} + $3.00M tabla</strong>
            </div>
            <div class="p-3 rounded-xl bg-panel/60 flex justify-between">
              <span class="text-slate-300">Ascenso a Liga Profesional</span>
              <strong class="font-mono text-emerald-400">${formatoDinero(3500000)}</strong>
            </div>
            <div class="p-3 rounded-xl bg-panel/60 flex justify-between">
              <span class="text-slate-300">Copa Argentina (Rondas / Campeón)</span>
              <strong class="font-mono text-white">$350K – $2.50M</strong>
            </div>
            <div class="p-3 rounded-xl bg-panel/60 flex justify-between">
              <span class="text-slate-300">Copa Libertadores (Cuartos / Camp.)</span>
              <strong class="font-mono text-white">$1.80M – $6.50M</strong>
            </div>
            <div class="p-3 rounded-xl bg-panel/60 flex justify-between">
              <span class="text-slate-300">Copa Sudamericana (Cuartos / Camp.)</span>
              <strong class="font-mono text-white">$950K – $3.80M</strong>
            </div>
            <div class="p-3 rounded-xl bg-panel/60 flex justify-between">
              <span class="text-slate-300">Mundial de Clubes (Cuartos / Camp.)</span>
              <strong class="font-mono text-amber-300">$2.50M – $10.00M</strong>
            </div>
          </div>
        </div>

        <div class="lg:col-span-7 p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <h3 class="font-display text-xl font-bold text-white">Movimientos Financieros Recientes</h3>
          ${
            movsClub.length === 0
              ? `<p class="text-xs text-slate-400">Aún no hay movimientos registrados. Simula un partido, firma un sponsor o inicia una obra.</p>`
              : `<div class="space-y-1.5 max-h-[340px] overflow-y-auto pr-1">
                  ${movsClub
                    .slice(0, 40)
                    .map(
                      (mv) => `
                      <div class="px-3.5 py-2.5 rounded-xl bg-panel/60 border border-white/5 flex items-center justify-between gap-3 text-xs">
                        <div class="min-w-0">
                          <p class="text-white font-medium truncate">${esc(mv.concepto)}</p>
                          <p class="text-[11px] text-slate-400">Temp ${mv.temporada} · ${esc(mv.tipo.replace(/_/g, ' '))}</p>
                        </div>
                        <span class="font-mono font-bold shrink-0 tabular-nums ${mv.monto >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
                          ${mv.monto >= 0 ? '+' : '-'}${formatoDinero(Math.abs(mv.monto))}
                        </span>
                      </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </section>
    </div>
  `;

  document.querySelectorAll('.btn-firmar-sponsor').forEach((btn) => {
    btn.onclick = () => firmarPatrocinio(btn.dataset.sponsorId);
  });

  document.querySelectorAll('.btn-mejorar-estadio').forEach((btn) => {
    btn.onclick = () => iniciarObraEstadio(btn.dataset.obraArea);
  });
}

// ============================================================================
// EDITOR TOTAL DEL CLUB (DATOS + ESCUDO 100x100 BASE64 + EQUIPACIÓN SVG)
// ============================================================================
function renderEditorClub() {
  const root = document.getElementById('view-club');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;

  if (!state.editorDraft || state.editorDraft.id !== club.id) {
    state.editorDraft = JSON.parse(
      JSON.stringify({
        id: club.id,
        nombre: club.nombre,
        estadio: club.estadio,
        apodo_hinchada: club.apodo_hinchada,
        escudo_base64: club.escudo_base64,
        colores: {
          camiseta: { primario: '#10b981', secundario: '#ffffff', diseno: 'franjas', ...club.colores?.camiseta },
          pantalon: { primario: '#111827', secundario: '#ffffff', ...club.colores?.pantalon },
          medias: { primario: '#10b981', secundario: '#ffffff', ...club.colores?.medias },
          arquero: { primario: '#f59e0b', secundario: '#111827', ...club.colores?.arquero },
        },
      })
    );
  }

  const d = state.editorDraft;
  const tamanoKB = d.escudo_base64 ? (Math.round((d.escudo_base64.length * 0.75) / 102.4) / 10).toFixed(1) : null;

  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <section class="lg:col-span-5 p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div class="flex items-center gap-3 border-b border-white/10 pb-3">
          <div id="preview-escudo-box" class="w-12 h-12 rounded-xl bg-panel border border-white/10 flex items-center justify-center p-1 overflow-hidden">
            ${renderEscudoHTML(d, 'w-full h-full')}
          </div>
          <div class="min-w-0">
            <h2 id="preview-nombre" class="font-display text-2xl font-bold text-white truncate">${esc(d.nombre)}</h2>
            <p id="preview-sub" class="text-xs text-slate-400 truncate">${esc(d.estadio)} · ${esc(d.apodo_hinchada)}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-canvas border border-white/10">
          <div class="text-center space-y-2">
            <p class="text-xs font-semibold text-slate-300">Jugador de Campo</p>
            <div id="svg-kit-jugador">
              ${generarSVGEquipacion({
                camiseta: d.colores.camiseta,
                pantalon: d.colores.pantalon,
                medias: d.colores.medias,
                escudoBase64: d.escudo_base64,
                esArquero: false,
                diseno: d.colores.camiseta.diseno,
              })}
            </div>
          </div>
          <div class="text-center space-y-2">
            <p class="text-xs font-semibold text-amber-400">Equipación Arquero</p>
            <div id="svg-kit-arquero">
              ${generarSVGEquipacion({
                camiseta: d.colores.arquero,
                pantalon: d.colores.arquero,
                medias: d.colores.arquero,
                escudoBase64: d.escudo_base64,
                esArquero: true,
                diseno: 'lisa',
              })}
            </div>
          </div>
        </div>
      </section>

      <section class="lg:col-span-7 p-5 rounded-2xl bg-surface border border-white/10 space-y-5">
        <h3 class="font-display text-2xl font-bold text-white">Editor Total del Club</h3>

        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Nombre del Club</label>
            <input id="ed-nombre" type="text" value="${esc(d.nombre)}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Nombre del Estadio</label>
            <input id="ed-estadio" type="text" value="${esc(d.estadio)}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Apodo de la Hinchada</label>
            <input id="ed-hinchada" type="text" value="${esc(d.apodo_hinchada)}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
          </div>
        </div>

        <div class="p-4 rounded-xl bg-panel/60 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p class="text-sm font-semibold text-white">Escudo del Club (100×100 px Base64)</p>
            <p id="ed-escudo-info" class="text-xs text-slate-400">
              ${tamanoKB ? `Imagen comprimida lista: ${tamanoKB} KB` : 'Sube PNG/JPG/WebP; se comprime automáticamente en tu navegador.'}
            </p>
          </div>
          <div class="flex items-center gap-2">
            <label class="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center cursor-pointer">
              Subir Escudo
              <input id="ed-escudo-file" type="file" accept="image/*" class="hidden" />
            </label>
            ${
              d.escudo_base64
                ? `<button id="ed-escudo-quitar" type="button" class="min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-slate-300">Quitar</button>`
                : ''
            }
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          ${[
            { key: 'camiseta', label: 'Camiseta', extra: true },
            { key: 'pantalon', label: 'Pantalón', extra: false },
            { key: 'medias', label: 'Medias', extra: false },
            { key: 'arquero', label: 'Equipación Completa Arquero', extra: false },
          ]
            .map(
              (item) => `
              <div class="p-3.5 rounded-xl bg-panel/50 border border-white/10 space-y-2.5">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-xs font-semibold text-white">${item.label}</span>
                  ${
                    item.extra
                      ? `<select id="ed-camiseta-diseno" class="px-2 py-1 rounded-lg bg-canvas border border-white/15 text-xs text-white">
                          ${['lisa', 'franjas', 'mitad', 'banda']
                            .map((opt) => `<option value="${opt}" ${d.colores.camiseta.diseno === opt ? 'selected' : ''}>${opt}</option>`)
                            .join('')}
                        </select>`
                      : ''
                  }
                </div>
                <div class="grid grid-cols-2 gap-2">
                  <label class="flex items-center justify-between px-2.5 py-2 rounded-lg bg-canvas border border-white/10 text-xs text-slate-300 cursor-pointer">
                    <span>Primario</span>
                    <input data-kit="${item.key}" data-tono="primario" type="color" value="${esc(d.colores[item.key].primario)}" class="inp-color w-7 h-7 rounded bg-transparent border-0 cursor-pointer" />
                  </label>
                  <label class="flex items-center justify-between px-2.5 py-2 rounded-lg bg-canvas border border-white/10 text-xs text-slate-300 cursor-pointer">
                    <span>Secundario</span>
                    <input data-kit="${item.key}" data-tono="secundario" type="color" value="${esc(d.colores[item.key].secundario)}" class="inp-color w-7 h-7 rounded bg-transparent border-0 cursor-pointer" />
                  </label>
                </div>
              </div>`
            )
            .join('')}
        </div>

        <button id="btn-guardar-club" class="w-full min-h-[48px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors">
          Guardar Cambios del Club
        </button>
      </section>
    </div>
  `;

  const refrescarPreviewSVG = () => {
    document.getElementById('preview-nombre').textContent = d.nombre;
    document.getElementById('preview-sub').textContent = `${d.estadio} · ${d.apodo_hinchada}`;
    document.getElementById('preview-escudo-box').innerHTML = renderEscudoHTML(d, 'w-full h-full');
    document.getElementById('svg-kit-jugador').innerHTML = generarSVGEquipacion({
      camiseta: d.colores.camiseta,
      pantalon: d.colores.pantalon,
      medias: d.colores.medias,
      escudoBase64: d.escudo_base64,
      esArquero: false,
      diseno: d.colores.camiseta.diseno,
    });
    document.getElementById('svg-kit-arquero').innerHTML = generarSVGEquipacion({
      camiseta: d.colores.arquero,
      pantalon: d.colores.arquero,
      medias: d.colores.arquero,
      escudoBase64: d.escudo_base64,
      esArquero: true,
      diseno: 'lisa',
    });
  };

  document.getElementById('ed-nombre').oninput = (e) => {
    d.nombre = e.target.value;
    refrescarPreviewSVG();
  };
  document.getElementById('ed-estadio').oninput = (e) => {
    d.estadio = e.target.value;
    refrescarPreviewSVG();
  };
  document.getElementById('ed-hinchada').oninput = (e) => {
    d.apodo_hinchada = e.target.value;
    refrescarPreviewSVG();
  };
  document.getElementById('ed-camiseta-diseno').onchange = (e) => {
    d.colores.camiseta.diseno = e.target.value;
    refrescarPreviewSVG();
  };

  document.querySelectorAll('.inp-color').forEach((inp) => {
    inp.oninput = () => {
      d.colores[inp.dataset.kit][inp.dataset.tono] = inp.value;
      refrescarPreviewSVG();
    };
  });

  document.getElementById('ed-escudo-file').onchange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      d.escudo_base64 = await comprimirEscudoCanvas100(file);
      renderEditorClub();
      toast('Escudo comprimido a 100×100 px');
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const btnQuitar = document.getElementById('ed-escudo-quitar');
  if (btnQuitar) {
    btnQuitar.onclick = () => {
      d.escudo_base64 = null;
      renderEditorClub();
    };
  }

  document.getElementById('btn-guardar-club').onclick = async () => {
    await db.actualizarPorId('clubes', club.id, {
      nombre: d.nombre.trim() || club.nombre,
      estadio: d.estadio.trim() || club.estadio,
      apodo_hinchada: d.apodo_hinchada.trim() || club.apodo_hinchada,
      escudo_base64: d.escudo_base64,
      colores: d.colores,
    });
    state.editorDraft = null;
    await abrirSala(state.sala.id);
    toast('Identidad y equipaciones del club guardadas');
  };
}

// ============================================================================
// CHAT DE LA LIGA EN TIEMPO REAL (PANEL FLOTANTE NO BLOQUEANTE)
// ============================================================================
function actualizarBotonChatHeader() {
  const btn = document.getElementById('btn-chat-liga');
  const badge = document.getElementById('chat-unread-badge');
  const drawer = document.getElementById('chat-drawer');
  if (!btn || !badge) return;

  if (!state.sala) {
    btn.classList.add('hidden');
    badge.classList.add('hidden');
    state.chatAbierto = false;
    state.chatNoLeidos = 0;
    if (drawer) drawer.classList.add('hidden');
    return;
  }

  btn.classList.remove('hidden');
  if (state.chatNoLeidos > 0 && !state.chatAbierto) {
    badge.textContent = state.chatNoLeidos > 99 ? '99+' : String(state.chatNoLeidos);
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

function toggleChatDrawer(forzarEstado = null) {
  const drawer = document.getElementById('chat-drawer');
  if (!drawer || !state.sala) return;
  const abrir = forzarEstado !== null ? Boolean(forzarEstado) : !state.chatAbierto;
  state.chatAbierto = abrir;

  if (abrir) {
    state.chatNoLeidos = 0;
    drawer.classList.remove('hidden');
    renderChatDrawer(true);
  } else {
    drawer.classList.add('hidden');
  }
  actualizarBotonChatHeader();
}

function renderListaMensajesChatHTML() {
  if (!state.chatMensajes || state.chatMensajes.length === 0) {
    return `
      <div class="py-10 text-center text-xs text-slate-400 px-3">
        Aún no hay mensajes en esta liga. Saluda a los demás técnicos o propón un fichaje.
      </div>`;
  }

  return state.chatMensajes
    .map((m) => {
      const esMio = m.autor_token === MANAGER_TOKEN;
      const esNeg = m.tipo === 'NEGOCIACION';
      const clubValido = m.club_id && state.clubes.some((c) => c.id === m.club_id);
      const hora = m.created_at
        ? new Date(m.created_at).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' })
        : '';

      return `
        <div class="flex flex-col ${esMio ? 'items-end' : 'items-start'}">
          <div class="max-w-[88%] rounded-2xl px-3 py-2 text-xs border ${
            esMio
              ? 'bg-emerald-950/70 border-emerald-500/35 text-slate-100'
              : esNeg
              ? 'bg-amber-950/45 border-amber-500/35 text-slate-100'
              : 'bg-panel/90 border-white/10 text-slate-100'
          }">
            <div class="flex items-center flex-wrap gap-1.5 mb-0.5 text-[10px]">
              <span class="font-semibold ${esMio ? 'text-emerald-300' : 'text-white'}">${esc(m.autor_nombre || 'DT')}</span>
              ${
                clubValido
                  ? `<button type="button" data-chat-club="${esc(m.club_id)}" class="btn-chat-club text-slate-400 hover:text-emerald-300 underline decoration-white/20 underline-offset-2">${esc(m.club_nombre)}</button>`
                  : `<span class="text-slate-400">${esc(m.club_nombre || 'Sin club')}</span>`
              }
              ${esNeg ? `<span class="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 font-semibold">Fichaje</span>` : ''}
              <span class="text-slate-500 font-mono tabular-nums ml-auto">${esc(hora)}</span>
            </div>
            <p class="whitespace-pre-wrap break-words leading-relaxed">${esc(m.mensaje)}</p>
          </div>
        </div>`;
    })
    .join('');
}

function enlazarEventosListaChat() {
  document.querySelectorAll('.btn-chat-club').forEach((btn) => {
    btn.onclick = () => {
      if (btn.dataset.chatClub) abrirModalVisorClub(btn.dataset.chatClub);
    };
  });
}

function renderChatDrawer(enfocarInput = false) {
  const drawer = document.getElementById('chat-drawer');
  if (!drawer || !state.sala || !state.chatAbierto) return;

  const humanos = state.clubes.filter((c) => c.es_humano).length;
  const miClub = state.clubes.find((c) => c.id === state.miClubId);

  drawer.innerHTML = `
    <div class="px-3.5 py-2.5 bg-panel/95 border-b border-white/10 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <p class="text-xs font-bold text-white truncate">Chat de la Liga · ${esc(state.sala.codigo)}</p>
        <p class="text-[11px] text-slate-400 truncate">
          ${humanos} técnico(s) humano(s)${miClub ? ` · ${esc(miClub.nombre)}` : ''}
        </p>
      </div>
      <button id="btn-cerrar-chat" type="button" class="min-h-[36px] min-w-[36px] rounded-lg bg-surface hover:bg-slate-700 text-slate-300 text-xs">✕</button>
    </div>

    <div class="px-3 py-2 border-b border-white/10 flex items-center gap-1.5 bg-canvas/50">
      <button type="button" data-chat-tipo="MENSAJE" class="btn-chat-tipo flex-1 min-h-[32px] rounded-lg text-[11px] font-semibold transition-colors ${
        state.chatTipo === 'MENSAJE' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white'
      }">
        Charla General
      </button>
      <button type="button" data-chat-tipo="NEGOCIACION" class="btn-chat-tipo flex-1 min-h-[32px] rounded-lg text-[11px] font-semibold transition-colors ${
        state.chatTipo === 'NEGOCIACION' ? 'bg-amber-500 text-slate-950' : 'bg-panel text-slate-300 hover:text-white'
      }">
        Negociar Fichaje
      </button>
    </div>

    <div id="chat-messages-list" class="p-3 space-y-2.5 max-h-[48vh] sm:max-h-[330px] overflow-y-auto bg-canvas/35">
      ${renderListaMensajesChatHTML()}
    </div>

    <form id="form-chat-liga" class="p-2.5 border-t border-white/10 bg-panel/70 flex items-center gap-2">
      <input
        id="chat-input-msg"
        type="text"
        maxlength="400"
        autocomplete="off"
        value="${esc(state.chatDraft || '')}"
        placeholder="${state.chatTipo === 'NEGOCIACION' ? 'Propón un fichaje o intercambio...' : 'Escribe un mensaje a la liga...'}"
        class="flex-1 min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
      />
      <button type="submit" class="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0">
        Enviar
      </button>
    </form>
  `;

  const listEl = document.getElementById('chat-messages-list');
  if (listEl) listEl.scrollTop = listEl.scrollHeight;
  enlazarEventosListaChat();

  document.getElementById('btn-cerrar-chat').onclick = () => toggleChatDrawer(false);
  document.querySelectorAll('.btn-chat-tipo').forEach((btn) => {
    btn.onclick = () => {
      state.chatTipo = btn.dataset.chatTipo;
      renderChatDrawer(true);
    };
  });

  const inputEl = document.getElementById('chat-input-msg');
  if (inputEl) {
    inputEl.oninput = (e) => {
      state.chatDraft = e.target.value;
    };
    if (enfocarInput) {
      inputEl.focus();
      const len = inputEl.value.length;
      inputEl.setSelectionRange(len, len);
    }
  }

  document.getElementById('form-chat-liga').onsubmit = async (e) => {
    e.preventDefault();
    await enviarMensajeChat();
  };
}

async function enviarMensajeChat() {
  if (!state.sala) return;
  const inputEl = document.getElementById('chat-input-msg');
  const texto = String(inputEl ? inputEl.value : state.chatDraft || '').trim();
  if (!texto) return;

  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const registro = {
    id: uuid(),
    sala_id: state.sala.id,
    club_id: miClub?.id || null,
    autor_token: MANAGER_TOKEN,
    autor_nombre: miClub?.manager_nombre || 'DT',
    club_nombre: miClub?.nombre || 'Sin club',
    mensaje: texto.slice(0, 500),
    tipo: state.chatTipo === 'NEGOCIACION' ? 'NEGOCIACION' : 'MENSAJE',
    created_at: new Date().toISOString(),
  };

  state.chatDraft = '';
  state.chatMensajes = [...state.chatMensajes, registro].slice(-120);
  if (inputEl) inputEl.value = '';

  const listEl = document.getElementById('chat-messages-list');
  if (listEl) {
    listEl.innerHTML = renderListaMensajesChatHTML();
    listEl.scrollTop = listEl.scrollHeight;
    enlazarEventosListaChat();
  }

  try {
    await db.enviarChatMensaje(registro);
  } catch (err) {
    state.chatMensajes = state.chatMensajes.filter((m) => m.id !== registro.id);
    state.chatDraft = texto;
    if (state.chatAbierto) renderChatDrawer(true);
    toast(err?.message || 'Error al enviar el mensaje', 'error');
  }
}

function recibirMensajeChatRealtime(msg) {
  if (!msg || !msg.id || !state.sala || msg.sala_id !== state.sala.id) return;
  if (state.chatMensajes.some((m) => m.id === msg.id)) return;

  state.chatMensajes = [...state.chatMensajes, msg]
    .sort((a, b) => (a.created_at || '').localeCompare(b.created_at || ''))
    .slice(-120);

  if (state.chatAbierto) {
    const listEl = document.getElementById('chat-messages-list');
    if (listEl) {
      listEl.innerHTML = renderListaMensajesChatHTML();
      listEl.scrollTop = listEl.scrollHeight;
      enlazarEventosListaChat();
    } else {
      renderChatDrawer(false);
    }
  } else if (msg.autor_token !== MANAGER_TOKEN) {
    state.chatNoLeidos += 1;
    actualizarBotonChatHeader();
  }
}

// ============================================================================
// INICIALIZACIÓN Y EVENTOS GLOBALES
// ============================================================================
document.addEventListener('DOMContentLoaded', async () => {
  document.querySelectorAll('[data-tab]').forEach((btn) => {
    btn.onclick = () => {
      if (!state.sala || state.sala.fase_estado === 'LOBBY') return;
      state.tab = btn.dataset.tab;
      renderizarTodo();
    };
  });

  document.getElementById('btn-salas').onclick = () => {
    state.sala = null;
    localStorage.removeItem('pcf2001_sala_id');
    renderizarTodo();
  };

  document.getElementById('btn-sync').onclick = async () => {
    if (!state.sala) return;
    await abrirSala(state.sala.id);
    toast('Sala sincronizada');
  };

  const btnChat = document.getElementById('btn-chat-liga');
  if (btnChat) {
    btnChat.onclick = () => toggleChatDrawer();
  }

  document.getElementById('modal-root').onclick = (e) => {
    if (e.target.id === 'modal-root') cerrarModal();
  };

  window.addEventListener('storage', (e) => {
    if (e.key !== LOCAL_KEY || USAR_SUPABASE || !state.sala) return;
    try {
      const store = leerLocalDB();
      const nuevos = (store.chat_liga || []).filter((m) => m.sala_id === state.sala.id);
      for (const m of nuevos) {
        recibirMensajeChatRealtime(m);
      }
    } catch {
      // ignorar
    }
  });

  const salaGuardada = localStorage.getItem('pcf2001_sala_id');
  if (salaGuardada) {
    try {
      await abrirSala(salaGuardada);
      return;
    } catch {
      localStorage.removeItem('pcf2001_sala_id');
    }
  }
  renderizarTodo();
});
