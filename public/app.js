'use strict';

/**
 * ============================================================================
 * FUTCEL · MANAGER ASÍNCRONO (FÚTBOL ARGENTINO 2026)
 * ============================================================================
 * Flujo asíncrono:
 * 1. Los usuarios crean salas y fundan clubes nuevos estándar ($7.5M, Estadio Nv. 1, 18 jugadores).
 * 2. Al iniciar la liga, se identifican los N peor rankeados de Primera Nacional
 *    y se reemplazan por los N clubes humanos creados en la sala.
 * 3. Pantalla dedicada de Táctica y Formaciones (4-4-2, 4-3-3, 3-5-2, 5-3-2, 4-2-3-1),
 *    asignación de titulares/suplentes y estilo de juego con impacto real en partidos.
 */
const SUPABASE_URL = 'https://baveakdlsrzcthskymfv.supabase.co';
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

const PLANES_CAMBIOS_DT = {
  CONSERVADOR: {
    clave: 'CONSERVADOR',
    nombre: 'Conservador',
    resumen: 'Cambios tardíos (67’-80’) para sostener el resultado sin desordenar líneas.',
  },
  AGRESIVO: {
    clave: 'AGRESIVO',
    nombre: 'Agresivo',
    resumen: 'Sustituciones ofensivas tempranas (55’-75’) si empata o va perdiendo.',
  },
  CUIDAR_TITULARES: {
    clave: 'CUIDAR_TITULARES',
    nombre: 'Cuidar titulares',
    resumen: 'Rota titulares exigidos entre los 58’ y 78’ para cuidar su forma física.',
  },
};

const ESTILO_AFINIDAD_BONO = 0.8;

const ROLES_TACTICOS = {
  POR: [
    {
      clave: 'ATAJADOR_CLASICO',
      nombre: 'Atajador Clásico',
      aptitud: 'altura',
      umbral: 185,
      estilos: ['DEFENSIVO', 'JUEGO_DIRECTO', 'EQUILIBRADO'],
      desc: 'Dominio del área chica y pelotas aéreas (Altura).',
    },
    {
      clave: 'ARQUERO_LIBERO',
      nombre: 'Arquero Líbero',
      aptitud: 'tecnica',
      umbral: 55,
      estilos: ['TOQUE', 'OFENSIVO', 'CONTRAGOLPE'],
      desc: 'Salida limpia con los pies y achique rápido (Técnica).',
    },
  ],
  DEF: [
    {
      clave: 'CENTRAL_FERREO',
      nombre: 'Central Férreo',
      aptitud: 'altura',
      umbral: 181,
      estilos: ['DEFENSIVO', 'JUEGO_DIRECTO', 'EQUILIBRADO'],
      desc: 'Fuerte en el juego aéreo y cierres (Altura).',
    },
    {
      clave: 'LATERAL_PROYECTOR',
      nombre: 'Lateral Proyector',
      aptitud: 'velocidad',
      umbral: 74,
      estilos: ['OFENSIVO', 'CONTRAGOLPE', 'TOQUE'],
      desc: 'Desborde constante por banda y retroceso rápido (Velocidad).',
    },
    {
      clave: 'MARCADOR_SALIDA',
      nombre: 'Marcador con Salida',
      aptitud: 'tecnica',
      umbral: 70,
      estilos: ['TOQUE', 'EQUILIBRADO', 'OFENSIVO'],
      desc: 'Primer pase limpio desde el fondo (Técnica).',
    },
  ],
  MED: [
    {
      clave: 'VOLANTE_MARCA',
      nombre: 'Volante de Marca',
      aptitud: 'altura',
      umbral: 177,
      estilos: ['DEFENSIVO', 'CONTRAGOLPE', 'EQUILIBRADO', 'JUEGO_DIRECTO'],
      desc: 'Recuperación, equilibrio y cobertura táctica (Físico/Altura).',
    },
    {
      clave: 'ENGANCHE',
      nombre: 'Enganche',
      aptitud: 'tecnica',
      umbral: 74,
      estilos: ['TOQUE', 'OFENSIVO', 'EQUILIBRADO'],
      desc: 'Pases filtrados y conducción entre líneas (Técnica).',
    },
    {
      clave: 'INTERIOR_DINAMICO',
      nombre: 'Volante Mixto',
      aptitud: 'velocidad',
      umbral: 74,
      estilos: ['OFENSIVO', 'CONTRAGOLPE', 'EQUILIBRADO'],
      desc: 'Llegada de área a área e intensidad física (Velocidad).',
    },
  ],
  DEL: [
    {
      clave: 'DELANTERO_AREA',
      nombre: 'Delantero de Área',
      aptitud: 'altura',
      umbral: 180,
      estilos: ['JUEGO_DIRECTO', 'EQUILIBRADO', 'OFENSIVO'],
      desc: 'Referencia ofensiva, pivoteo y cabezazo (Altura).',
    },
    {
      clave: 'EXTREMO_VELOZ',
      nombre: 'Extremo Veloz',
      aptitud: 'velocidad',
      umbral: 77,
      estilos: ['CONTRAGOLPE', 'OFENSIVO'],
      desc: 'Ruptura al espacio y transiciones letales (Velocidad).',
    },
    {
      clave: 'SEGUNDO_PUNTA',
      nombre: 'Segunda Punta',
      aptitud: 'tecnica',
      umbral: 74,
      estilos: ['TOQUE', 'OFENSIVO', 'EQUILIBRADO'],
      desc: 'Asociación corta, gambeta y asistencia (Técnica).',
    },
  ],
};

const ROLES_POR_CLAVE = Object.values(ROLES_TACTICOS)
  .flat()
  .reduce((acc, r) => {
    acc[r.clave] = r;
    return acc;
  }, {});

const PERSONALIDADES = {
  LIDER_NATO: {
    clave: 'LIDER_NATO',
    nombre: 'Líder Nato',
    color: 'text-amber-300',
    borde: 'border-amber-500/40',
    desc: 'Ordena el vestuario (+Armonía), potencia al equipo en momentos difíciles y es el mejor mentor juvenil.',
  },
  PROFESIONAL: {
    clave: 'PROFESIONAL',
    nombre: 'Profesional',
    color: 'text-emerald-300',
    borde: 'border-emerald-500/40',
    desc: 'Constante en entrenamientos y ejemplo grupal (+Armonía). Ideal para mentoría de juveniles.',
  },
  COMPETITIVO: {
    clave: 'COMPETITIVO',
    nombre: 'Competitivo',
    color: 'text-sky-300',
    borde: 'border-sky-500/40',
    desc: 'Compite al máximo cada fecha (+rendimiento), aunque espera protagonismo en partidos clave.',
  },
  TEMPERAMENTAL: {
    clave: 'TEMPERAMENTAL',
    nombre: 'Temperamental',
    color: 'text-rose-300',
    borde: 'border-rose-500/40',
    desc: 'Choque intenso en cancha, pero genera roces en el vestuario (-Armonía) y mayor riesgo de tarjetas.',
  },
  AMBICIOSO: {
    clave: 'AMBICIOSO',
    nombre: 'Ambicioso',
    color: 'text-violet-300',
    borde: 'border-violet-500/40',
    desc: 'Busca vidriera, títulos y salarios altos; progresa rápido si suma minutos.',
  },
  INDIVIDUALISTA: {
    clave: 'INDIVIDUALISTA',
    nombre: 'Individualista',
    color: 'text-orange-300',
    borde: 'border-orange-500/40',
    desc: 'Prioriza su lucimiento personal sobre el grupo (-Armonía si no hay líderes en el plantel).',
  },
};

const MENTALIDAD_ENTRENAMIENTOS = [
  {
    clave: 'CURSO_LIDERAZGO',
    nombre: 'Taller de Liderazgo y Voz de Mando',
    objetivo: 'LIDER_NATO',
    costo: 240000,
    desc: 'Convierte al futbolista en Líder Nato para potenciar la armonía del vestuario y guiar juveniles.',
  },
  {
    clave: 'DISCIPLINA_TACTICA',
    nombre: 'Clínica de Profesionalismo y Hábitos',
    objetivo: 'PROFESIONAL',
    costo: 160000,
    desc: 'Enfoca al jugador hacia una mentalidad Profesional, sumando estabilidad y orden grupal.',
  },
  {
    clave: 'MENTALIDAD_GANADORA',
    nombre: 'Entrenamiento de Alta Competencia',
    objetivo: 'COMPETITIVO',
    costo: 140000,
    desc: 'Refuerza su carácter Competitivo para rendir mejor en partidos exigentes.',
  },
];

const VIRTUDES_CATALOGO = {
  GOLEADOR_EGOISTA: {
    clave: 'GOLEADOR_EGOISTA',
    nombre: 'Goleador Egoísta',
    costoEntreno: 220000,
    pro: '+45% peso goleador propio y +0.35 pegada en ataque.',
    contra: 'Reduce asistencias al equipo (-30%) y choca si comparte delantera con otro Egoísta.',
  },
  PIERNA_FUERTE: {
    clave: 'PIERNA_FUERTE',
    nombre: 'Pierna Fuerte',
    costoEntreno: 180000,
    pro: '+0.55 solidez defensiva y recuperación en la marca.',
    contra: '+28% probabilidad de recibir amarillas o expulsiones.',
  },
  MOTOR_INCANSABLE: {
    clave: 'MOTOR_INCANSABLE',
    nombre: 'Motor Incansable',
    costoEntreno: 210000,
    pro: 'Ignora 75% de la fatiga en los últimos 35 minutos del partido.',
    contra: 'Mayor desgaste de forma física tras completar los 90 minutos.',
  },
  CEREBRO_PAUSA: {
    clave: 'CEREBRO_PAUSA',
    nombre: 'Cerebro / Pausa',
    costoEntreno: 200000,
    pro: '+0.55 dominio en el mediocampo y mayor probabilidad de asistir goles.',
    contra: 'Resta 10% al vértigo de velocidad si el equipo juega de Contragolpe.',
  },
  ESTRELLA_MEDIATICA: {
    clave: 'ESTRELLA_MEDIATICA',
    nombre: 'Estrella Mediática',
    costoEntreno: 260000,
    pro: '+12% ingresos por taquilla y comercios cuando juega de local (máx +25%).',
    contra: 'Exige +18% de salario y daña la armonía del vestuario si queda en el banco.',
  },
  SACRIFICIO_EQUIPO: {
    clave: 'SACRIFICIO_EQUIPO',
    nombre: 'Sacrificio de Equipo',
    costoEntreno: 170000,
    pro: '+4 Armonía del vestuario y +0.25 disciplina táctica colectiva.',
    contra: '-18% protagonismo individual en goles y notas brillantes.',
  },
};

const CLIMAS_PARTIDO = [
  {
    clave: 'DESPEJADO',
    nombre: 'Cielo despejado',
    icono: '☀️',
    detalle: 'Césped firme y balón rápido ideal para juego asociado.',
    multToque: 0.35,
    multDirecto: 0,
  },
  {
    clave: 'LLUVIA',
    nombre: 'Lluvia intensa',
    icono: '🌧️',
    detalle: 'Campo mojado y pique veloz: exige precisión y favorece balones largos.',
    multToque: -0.35,
    multDirecto: 0.45,
  },
  {
    clave: 'VIENTO',
    nombre: 'Viento cruzado',
    icono: '💨',
    detalle: 'Ráfagas fuertes que complican pelotazos largos y centros.',
    multToque: 0.15,
    multDirecto: -0.4,
  },
  {
    clave: 'NOCHE_FRIA',
    nombre: 'Noche fresca',
    icono: '🌙',
    detalle: 'Atmósfera eléctrica en el estadio, ritmo alto desde el arranque.',
    multToque: 0.15,
    multDirecto: 0.15,
  },
];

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
  let token = null;
  try {
    token = localStorage.getItem('pcf2001_manager_token');
  } catch {
    token = null;
  }
  if (!token) {
    token = crypto.randomUUID ? crypto.randomUUID() : 'mgr_' + Math.random().toString(36).slice(2);
    safeLocalStorageSet('pcf2001_manager_token', token);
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
  compSubTab: 'tabla',
  compStatsFiltro: 'goleadores',
  compFiltroSoloMio: false,
  compJornadaFiltro: 'ACTUAL',
  tacticaSeleccionadoId: null,
  plantillaSubtab: 'equipo',
  clubSubtab: 'finanzas',
  mercadoSubtab: 'jugadores',
  mercadoFiltroOrigen: 'TODOS',
  mercadoFiltroPais: 'TODOS',
  mercadoFiltroPos: 'TODOS',
  mercadoFiltroDisponibilidad: 'TODOS',
  mercadoFiltroEdad: 'TODAS',
  mercadoFiltroMediaMin: 0,
  mercadoFiltroRol: 'TODOS',
  mercadoFiltroVelMin: 0,
  mercadoFiltroAltMin: 0,
  mercadoFiltroTecMin: 0,
  mercadoFiltroPresupuestoMax: 'TODOS',
  mercadoOportunidad: 'TODAS',
  alertaCarpetaMostradaSalaId: null,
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
  misPartidas: [],
  vivoTimerId: null,
  vivoPartidoIdx: 0,
  vivoSubTab: 'relato',
  relojSalaTimerId: null,
  autoSimEnCurso: false,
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
  const signo = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  if (abs >= 1000000) return `${signo}$${(abs / 1000000).toFixed(2)}M`;
  if (abs >= 1000) return `${signo}$${Math.round(abs / 1000)}K`;
  return `${signo}$${Math.round(abs)}`;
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

function calcularSalarioEsperado(media, edad, virtudes = []) {
  const m = Number(media || 65);
  const e = Number(edad || 24);
  const factorEdad = e <= 20 ? 0.85 : e >= 33 ? 0.82 : 1.0;
  const factorMediatica = Array.isArray(virtudes) && virtudes.includes('ESTRELLA_MEDIATICA') ? 1.18 : 1.0;
  return Math.max(
    10000,
    Math.round((Math.pow(Math.max(1, m - 50), 2.1) * 110 * factorEdad * factorMediatica) / 1000) * 1000
  );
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

function calcularClausulaDefecto(valor, media = 70) {
  const v = Math.max(100000, Number(valor || 500000));
  const m = Number(media || 70);
  const mult = m >= 84 ? 2.4 : m >= 78 ? 2.0 : m >= 72 ? 1.8 : 1.6;
  return Math.max(250000, Math.round((v * mult) / 50000) * 50000);
}

function asignarRolTacticoDefecto(j, sec) {
  const pos = j?.posicion || 'MED';
  const opciones = ROLES_TACTICOS[pos] || ROLES_TACTICOS.MED;
  if (j?.rol_tactico && opciones.some((o) => o.clave === j.rol_tactico)) return j.rol_tactico;
  const vel = Number(j?.velocidad ?? sec?.velocidad ?? 70);
  const alt = Number(j?.altura ?? sec?.altura ?? 178);
  const tec = Number(j?.tecnica ?? sec?.tecnica ?? 70);
  if (pos === 'POR') return tec >= 60 ? 'ARQUERO_LIBERO' : 'ATAJADOR_CLASICO';
  if (pos === 'DEF') {
    if (alt >= 182 && vel < 76) return 'CENTRAL_FERREO';
    if (vel >= 75) return 'LATERAL_PROYECTOR';
    return tec >= 71 ? 'MARCADOR_SALIDA' : 'CENTRAL_FERREO';
  }
  if (pos === 'MED') {
    if (tec >= 75) return 'ENGANCHE';
    if (vel >= 75) return 'INTERIOR_DINAMICO';
    return 'VOLANTE_MARCA';
  }
  if (vel >= 78 && alt < 183) return 'EXTREMO_VELOZ';
  if (alt >= 181) return 'DELANTERO_AREA';
  return tec >= 75 ? 'SEGUNDO_PUNTA' : 'DELANTERO_AREA';
}

function asignarPersonalidadDefecto(j) {
  if (j?.personalidad && PERSONALIDADES[j.personalidad]) return j.personalidad;
  const keys = Object.keys(PERSONALIDADES);
  const seed = hashTextoUnidad(`${j?.id || ''}|${j?.nombre || ''}|pers`);
  const edad = Number(j?.edad || 24);
  if (j?.es_capitan && edad >= 27) return seed < 0.6 ? 'LIDER_NATO' : 'PROFESIONAL';
  if (edad <= 20 && seed > 0.72) return 'AMBICIOSO';
  return keys[Math.floor(seed * keys.length) % keys.length] || 'PROFESIONAL';
}

function asignarPersonalidadDtDefecto(dt) {
  if (dt?.personalidad && PERSONALIDADES[dt.personalidad]) return dt.personalidad;
  const estrellas = Number(dt?.estrellas || 2);
  const seed = hashTextoUnidad(`${dt?.id || ''}|${dt?.nombre || ''}|dtpers`);
  if (estrellas >= 4) return seed < 0.45 ? 'LIDER_NATO' : seed < 0.8 ? 'COMPETITIVO' : 'PROFESIONAL';
  const pool = ['PROFESIONAL', 'COMPETITIVO', 'LIDER_NATO', 'TEMPERAMENTAL', 'AMBICIOSO'];
  return pool[Math.floor(seed * pool.length) % pool.length] || 'PROFESIONAL';
}

function calcularMaxRanurasVirtud(j) {
  if (j?.max_ranuras_virtud) return clampNum(Math.round(Number(j.max_ranuras_virtud)), 1, 4);
  const pot = Number(j?.potencial || j?.media || 70);
  const media = Number(j?.media || 68);
  const ref = Math.max(media, pot);
  const r = hashTextoUnidad(`${j?.id || ''}|${j?.nombre || ''}|slots`);
  if (ref >= 86) return r < 0.35 ? 4 : 3;
  if (ref >= 79) return r < 0.2 ? 4 : r < 0.75 ? 3 : 2;
  if (ref >= 71) return r < 0.45 ? 2 : r < 0.88 ? 3 : 1;
  return r < 0.5 ? 1 : 2;
}

function normalizarVirtudesJugador(j, maxSlots = 2) {
  let raw = [];
  if (Array.isArray(j?.virtudes)) {
    raw = j.virtudes;
  } else if (typeof j?.virtudes === 'string' && j.virtudes.trim()) {
    try {
      const parsed = JSON.parse(j.virtudes);
      if (Array.isArray(parsed)) raw = parsed;
    } catch {
      raw = j.virtudes.split(',').map((s) => s.trim());
    }
  }
  const limpias = [];
  for (const v of raw) {
    if (VIRTUDES_CATALOGO[v] && !limpias.includes(v)) limpias.push(v);
  }
  if (limpias.length === 0 && !j?._virtudesEditadas) {
    const media = Number(j?.media || 66);
    const seed = hashTextoUnidad(`${j?.id || ''}|${j?.nombre || ''}|vinit`);
    if (media >= 74 || seed > 0.58) {
      const pos = j?.posicion || 'MED';
      const pool =
        pos === 'POR'
          ? ['SACRIFICIO_EQUIPO', 'ESTRELLA_MEDIATICA']
          : pos === 'DEF'
          ? ['PIERNA_FUERTE', 'SACRIFICIO_EQUIPO', 'MOTOR_INCANSABLE']
          : pos === 'MED'
          ? ['CEREBRO_PAUSA', 'MOTOR_INCANSABLE', 'SACRIFICIO_EQUIPO']
          : ['GOLEADOR_EGOISTA', 'ESTRELLA_MEDIATICA', 'MOTOR_INCANSABLE'];
      const v1 = pool[Math.floor(seed * pool.length) % pool.length];
      if (v1) limpias.push(v1);
      if (media >= 82 && maxSlots >= 2 && seed > 0.7) {
        const v2 = pool[(Math.floor(seed * pool.length) + 1) % pool.length];
        if (v2 && v2 !== v1) limpias.push(v2);
      }
    }
  }
  return limpias.slice(0, maxSlots);
}

function normalizarAtributosJugador(j) {
  if (!j) return null;
  const sec = generarAtributosSecundarios(j);
  const valorBase = Number(j.valor || calcularValorJugador(j.media, j.edad));
  const defaultContrato = j.club_id ? 1 + Math.floor(hashTextoUnidad(`${j.id || j.nombre}|cnt`) * 4) : 0;
  const esLibreSinClub = !j.club_id && Boolean(j.en_mercado) && !j._esCatalogo;
  const clausulaDefecto = esLibreSinClub ? 0 : calcularClausulaDefecto(valorBase, j.media);
  const vel = clampNum(Number(j.velocidad ?? sec.velocidad), 1, 99);
  const alt = clampNum(Number(j.altura ?? sec.altura), 155, 210);
  const tec = clampNum(Number(j.tecnica ?? sec.tecnica), 1, 99);
  const clubOwner = j.club_id ? state.clubes.find((c) => c.id === j.club_id) : null;
  const dirClub = clubOwner?.directiva_presidente || {};
  const dirRoles = dirClub.roles_jugadores || {};
  const dirCapId = dirClub.capitan_id || null;
  const cfgSala = state.sala?.config_competiciones || {};
  const persOverride =
    dirClub.personalidades_jugadores?.[j.id] ||
    cfgSala.personalidades_jugadores?.[j.id] ||
    null;
  const virtOverride =
    dirClub.virtudes_jugadores?.[j.id] ||
    cfgSala.virtudes_jugadores?.[j.id] ||
    null;
  const rolRaw = j.rol_tactico || dirRoles[j.id] || null;
  const rolFinal = asignarRolTacticoDefecto({ ...j, rol_tactico: rolRaw, velocidad: vel, altura: alt, tecnica: tec }, sec);
  const esCap = Boolean(j.es_capitan || (dirCapId && dirCapId === j.id));
  const persFinal = PERSONALIDADES[persOverride]
    ? persOverride
    : PERSONALIDADES[j.personalidad]
    ? j.personalidad
    : asignarPersonalidadDefecto({ ...j, es_capitan: esCap });
  const maxRanuras = calcularMaxRanurasVirtud(j);
  const virtudesFinal = normalizarVirtudesJugador(
    {
      ...j,
      virtudes: virtOverride !== null ? virtOverride : j.virtudes,
      _virtudesEditadas: virtOverride !== null || Array.isArray(j.virtudes),
    },
    maxRanuras
  );
  const salarioEsperado = calcularSalarioEsperado(j.media, j.edad, virtudesFinal);
  return {
    ...j,
    valor: valorBase,
    velocidad: vel,
    altura: alt,
    tecnica: tec,
    rol_tactico: rolFinal,
    es_capitan: esCap,
    personalidad: persFinal,
    max_ranuras_virtud: maxRanuras,
    virtudes: virtudesFinal,
    forma: clampNum(Number(j.forma ?? 3), 1, 5),
    animo: clampNum(Number(j.animo ?? 3), 1, 5),
    salario: Math.max(5000, Number(j.salario ?? salarioEsperado)),
    salarioEsperado,
    anios_contrato: j.club_id
      ? clampNum(Math.round(Number(j.anios_contrato ?? defaultContrato)), 0, 4)
      : 0,
    minutos_temporada: Math.max(0, Math.round(Number(j.minutos_temporada ?? 0))),
    pedir_continuidad: Boolean(j.pedir_continuidad),
    clausula_rescision: esLibreSinClub
      ? 0
      : Math.max(100000, Math.round(Number(j.clausula_rescision ?? clausulaDefecto))),
  };
}

function calcularArmoniaVestuario(club, xiOverride = null) {
  if (!club) {
    return { score: 70, estado: 'Estable', color: 'text-emerald-300', bonoRendimiento: 0, factores: [] };
  }
  const plantilla = state.jugadores
    .filter((j) => j.club_id === club.id && !j.retirado)
    .map(normalizarAtributosJugador);
  if (plantilla.length === 0) {
    return { score: 70, estado: 'Estable', color: 'text-emerald-300', bonoRendimiento: 0, factores: [] };
  }

  const titulares = xiOverride && xiOverride.length > 0
    ? xiOverride.map(normalizarAtributosJugador)
    : plantilla.filter((j) => j.titular).slice(0, 11);
  const titularesIds = new Set(titulares.map((t) => t.id));
  const suplentes = plantilla.filter((j) => !titularesIds.has(j.id));

  let score = 68;
  const factores = [];

  const lideres = plantilla.filter((j) => j.personalidad === 'LIDER_NATO').length;
  const profesionales = plantilla.filter((j) => j.personalidad === 'PROFESIONAL').length;
  const temperamentales = plantilla.filter((j) => j.personalidad === 'TEMPERAMENTAL').length;
  const individualistas = plantilla.filter((j) => j.personalidad === 'INDIVIDUALISTA').length;

  const dtPers = asignarPersonalidadDtDefecto(club.entrenador || { nombre: club.dt_nombre, estrellas: club.dt_estrellas, personalidad: club.dt_personalidad });
  if (dtPers === 'LIDER_NATO') {
    score += 6;
    factores.push('DT Líder Nato (+6)');
  } else if (dtPers === 'PROFESIONAL') {
    score += 4;
    factores.push('DT Profesional (+4)');
  } else if (dtPers === 'TEMPERAMENTAL') {
    score -= 4;
    factores.push('DT Temperamental (-4)');
  }

  if (lideres > 0) {
    const b = Math.min(12, lideres * 5);
    score += b;
    factores.push(`${lideres} Líder(es) Nato(s) (+${b})`);
  } else if (temperamentales + individualistas >= 3) {
    score -= 8;
    factores.push('Faltan líderes para contener egos (-8)');
  }

  if (profesionales > 0) {
    const b = Math.min(10, profesionales * 2);
    score += b;
  }

  if (temperamentales >= 2) {
    const p = Math.min(12, (temperamentales - 1) * 4);
    score -= p;
    factores.push(`${temperamentales} Temperamentales (-${p})`);
  }
  if (individualistas >= 2) {
    const p = Math.min(12, (individualistas - 1) * 4);
    score -= p;
    factores.push(`${individualistas} Individualistas (-${p})`);
  }

  // Virtudes en el vestuario y el XI
  const egoistasDel = titulares.filter(
    (j) => j.posicion === 'DEL' && j.virtudes.includes('GOLEADOR_EGOISTA')
  ).length;
  if (egoistasDel >= 2) {
    score -= 9;
    factores.push('Choque de Goleadores Egoístas en ataque (-9)');
  }

  const estrellasBanco = suplentes.filter(
    (j) => j.virtudes.includes('ESTRELLA_MEDIATICA') && j.media >= 68
  ).length;
  if (estrellasBanco > 0) {
    const p = Math.min(14, estrellasBanco * 7);
    score -= p;
    factores.push(`${estrellasBanco} Estrella(s) Mediática(s) en el banco (-${p})`);
  }

  const sacrificios = plantilla.filter((j) => j.virtudes.includes('SACRIFICIO_EQUIPO')).length;
  if (sacrificios > 0) {
    const b = Math.min(12, sacrificios * 4);
    score += b;
    factores.push(`${sacrificios} c/ Sacrificio de Equipo (+${b})`);
  }

  const dir = obtenerDirectivaPresidente(club);
  if (dir.crisis_financiera) {
    score -= 10;
    factores.push('Crisis financiera (-10)');
  }
  const avgAnimo = plantilla.reduce((s, j) => s + Number(j.animo || 3), 0) / plantilla.length;
  score += Math.round((avgAnimo - 3) * 4);

  score = clampNum(Math.round(score), 15, 100);
  const estado =
    score >= 82 ? 'Vestuario Unido' : score >= 62 ? 'Armonía Sólida' : score >= 45 ? 'Tensión Leve' : 'Vestuario Fracturado';
  const color =
    score >= 82 ? 'text-emerald-300' : score >= 62 ? 'text-sky-300' : score >= 45 ? 'text-amber-300' : 'text-rose-400';
  const bonoRendimiento =
    score >= 82 ? 1.15 : score >= 65 ? 0.45 : score < 45 ? -1.45 : score < 55 ? -0.55 : 0;

  return { score, estado, color, bonoRendimiento, factores: factores.slice(0, 4) };
}

function calcularProbabilidadAcuerdo({
  tipo = 'CPU',
  jug,
  clubOrigen = null,
  catClub = null,
  miClub,
  monto = 0,
  pctSueldo = 50,
  opcionCompra = 0,
  pctCop = 50,
  salarioOfrecido = 0,
  esCeder = false,
} = {}) {
  if (!jug || !miClub) return { pct: 50, etiqueta: 'Media', color: 'text-amber-300', barraColor: 'bg-amber-400', detalle: '' };
  const valorBase = Number(jug.valor || calcularValorJugador(jug.media, jug.edad));
  let pct = 50;
  let detalle = '';

  if (tipo === 'LIBRE') {
    const salBase = calcularSalarioAgenteLibre(jug.media, jug.edad);
    const ratio = salBase > 0 ? Number(salarioOfrecido || salBase) / salBase : 1;
    const pujas = state.ofertas.filter(
      (o) => o.jugador_id === jug.id && o.estado === 'PENDIENTE' && o.club_ofertante_id !== miClub.id
    );
    const mejorRival = pujas.reduce((m, o) => Math.max(m, Number(o.salario_ofrecido || 0)), 0);
    pct = Math.round(clampNum(48 + (ratio - 1) * 110 - (mejorRival > salarioOfrecido ? 35 : 0), 8, 97));
    detalle = mejorRival > salarioOfrecido ? 'Hay una oferta salarial rival superior' : 'Frente al salario pedido por el agente libre';
  } else if (tipo === 'PRESTAMO') {
    if (esCeder) {
      pct = pctSueldo <= 50 ? 88 : pctSueldo <= 75 ? 64 : 18;
      if (monto > 0) pct -= Math.min(35, Math.round((monto / Math.max(1, valorBase * 0.2)) * 20));
      detalle = pctSueldo <= 75 ? 'El club receptor suele aceptar <= 75% del sueldo' : 'Pide asumir <= 75% del salario';
    } else {
      const minOpc = Math.round(valorBase * 1.05);
      const cubreSueldo = pctSueldo >= 50;
      const ratioOpc = opcionCompra === 0 ? 0.85 : opcionCompra / Math.max(1, minOpc);
      const boostCargo = monto > 0 ? Math.min(24, (monto / Math.max(1, valorBase * 0.15)) * 20) : 0;
      pct = cubreSueldo ? Math.round(clampNum(35 + ratioOpc * 40 + boostCargo, 15, 96)) : 12;
      detalle = cubreSueldo ? 'Según reparto de sueldo, cargo y opción de compra' : 'Exigen que cubras al menos 50% del sueldo';
    }
  } else if (tipo === 'COPROPIEDAD') {
    const justo = Math.max(100000, valorBase * (pctCop / 100));
    const ratio = justo > 0 ? Number(monto || 0) / justo : 1;
    pct = Math.round(clampNum(40 + (ratio - 0.85) * 130, 8, 95));
    detalle = `Valor proporcional ${pctCop}%: ${formatoDinero(Math.round(justo))}`;
  } else if (tipo === 'HUMANO') {
    const ratio = valorBase > 0 ? Number(monto || 0) / valorBase : 1;
    pct = Math.round(clampNum(25 + (ratio - 0.75) * 95, 10, 92));
    detalle = ratio >= 1.15 ? 'Oferta por encima de su valor de mercado' : 'Sujeta a decisión del presidente rival';
  } else if (tipo === 'CATALOGO') {
    const factorMedia = 1.15 + Math.max(0, jug.media - 70) * 0.018;
    const repClub = catClub?.reputacion || catClub?.ranking || 76;
    const factorRep = repClub >= 88 ? 1.05 : repClub >= 80 ? 1.01 : 0.96;
    const reserva = Math.max(250000, Math.round((valorBase * factorMedia * factorRep) / 50000) * 50000);
    const ratio = reserva > 0 ? Number(monto || 0) / reserva : 1;
    pct = ratio >= 1 ? Math.round(clampNum(74 + (ratio - 1) * 90, 74, 98)) : Math.round(clampNum(ratio * 45, 5, 45));
    detalle = ratio >= 1 ? `Supera la pretensión de ${catClub?.nombre || 'club'} (${formatoDinero(reserva)})` : `Debajo del mínimo pedido (${formatoDinero(reserva)})`;
  } else {
    const crisis = clubOrigen ? obtenerPrecioCrisisJugador(jug, clubOrigen) : { enCrisis: false };
    const factorMedia = 1.12 + Math.max(0, jug.media - 68) * 0.016;
    const reserva = crisis.enCrisis
      ? Math.max(100000, Math.round(crisis.valor / 50000) * 50000)
      : Math.max(200000, Math.round((valorBase * factorMedia) / 50000) * 50000);
    const ratio = reserva > 0 ? Number(monto || 0) / reserva : 1;
    pct = ratio >= 1 ? Math.round(clampNum(76 + (ratio - 1) * 85, 76, 98)) : Math.round(clampNum(ratio * 42, 5, 42));
    detalle = ratio >= 1 ? `Cumple la pretensión (${formatoDinero(reserva)})` : `Por debajo de la pretensión (${formatoDinero(reserva)})`;
  }

  pct = clampNum(pct, 5, 99);
  const etiqueta = pct >= 75 ? 'Muy Alta' : pct >= 50 ? 'Moderada' : pct >= 28 ? 'Baja' : 'Muy Difícil';
  const color = pct >= 75 ? 'text-emerald-400' : pct >= 50 ? 'text-sky-300' : pct >= 28 ? 'text-amber-300' : 'text-rose-400';
  const barraColor = pct >= 75 ? 'bg-emerald-500' : pct >= 50 ? 'bg-sky-400' : pct >= 28 ? 'bg-amber-400' : 'bg-rose-500';
  return { pct, etiqueta, color, barraColor, detalle };
}

function renderHtmlMedidorProbabilidad(evalProb) {
  return `
    <div class="p-3 rounded-xl bg-panel/80 border border-white/10 space-y-1.5">
      <div class="flex items-center justify-between text-xs tabular-nums">
        <span class="font-semibold text-slate-300">Probabilidad de Acuerdo</span>
        <span class="font-mono font-bold ${evalProb.color}">${evalProb.pct}% · ${esc(evalProb.etiqueta)}</span>
      </div>
      <div class="h-2 rounded-full bg-canvas overflow-hidden">
        <div class="h-full ${evalProb.barraColor} transition-all duration-200" style="width: ${evalProb.pct}%"></div>
      </div>
      ${evalProb.detalle ? `<p class="text-[11px] text-slate-400">${esc(evalProb.detalle)}</p>` : ''}
    </div>
  `;
}

function renderOptionsPersonalidad(selectedKey = 'PROFESIONAL') {
  return Object.values(PERSONALIDADES)
    .map(
      (p) => `<option value="${esc(p.clave)}" ${selectedKey === p.clave ? 'selected' : ''}>${esc(p.nombre)}</option>`
    )
    .join('');
}

function obtenerCarpetaDeseadosClub(club = null) {
  const target = club || state.clubes.find((c) => c.id === state.miClubId);
  if (!target) return [];
  const dirList = Array.isArray(target.directiva_presidente?.carpeta_deseados)
    ? target.directiva_presidente.carpeta_deseados
    : null;
  if (dirList) return dirList;
  const cfgList = state.sala?.config_competiciones?.carpetas_por_club?.[target.id];
  return Array.isArray(cfgList) ? cfgList : [];
}

function esObjetivoEnCarpeta(tipo, id, club = null) {
  if (!id) return false;
  return obtenerCarpetaDeseadosClub(club).some((x) => x.tipo === tipo && x.id === id);
}

async function toggleDeseadoCarpeta({ tipo = 'JUGADOR', id, clubCodigo = null, nombre = '', clubNombre = '', posicion = '', media = 0, valor = 0, estrellas = 0, pais = '' }, { recargar = true } = {}) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !state.sala || !id) return false;

  const actual = obtenerCarpetaDeseadosClub(club).slice();
  const idx = actual.findIndex((x) => x.tipo === tipo && x.id === id);
  let agregado = false;
  if (idx !== -1) {
    actual.splice(idx, 1);
  } else {
    agregado = true;
    actual.unshift({
      tipo,
      id,
      club_codigo: clubCodigo || null,
      nombre: nombre || 'Objetivo',
      club_nombre: clubNombre || '',
      posicion: posicion || '',
      media: Number(media || 0),
      valor: Number(valor || 0),
      estrellas: Number(estrellas || 0),
      pais: pais || '',
      agregado_en: new Date().toISOString(),
    });
  }

  const nuevaLista = actual.slice(0, 40);
  const dir = obtenerDirectivaPresidente(club);
  const nuevaDir = { ...dir, carpeta_deseados: nuevaLista };
  club.directiva_presidente = nuevaDir;

  await Promise.all([
    db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDir }),
    guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
      cfg.carpetas_por_club = { ...(cfg.carpetas_por_club || {}), [club.id]: nuevaLista };
      return cfg;
    }),
  ]);

  toast(agregado ? `${nombre || 'Objetivo'} guardado en tu Carpeta de Seguimiento.` : `${nombre || 'Objetivo'} quitado de la Carpeta.`);
  if (recargar) {
    if (state.tab === 'mercado') renderMercado();
    else renderizarTodo();
  }
  return agregado;
}

function evaluarAlertasCarpetaDeseados(club = null) {
  const target = club || state.clubes.find((c) => c.id === state.miClubId);
  if (!target) return [];
  const carpeta = obtenerCarpetaDeseadosClub(target);
  if (carpeta.length === 0) return [];

  const jugMap = new Map(state.jugadores.map((j) => [j.id, j]));
  const clubMap = new Map(state.clubes.map((c) => [c.id, c]));
  const precontratosSet = new Set(obtenerPrecontratosSala().map((p) => p.jugador_id));
  const alertas = [];

  for (const item of carpeta) {
    if (item.tipo === 'JUGADOR') {
      const jugRaw = jugMap.get(item.id);
      if (!jugRaw || jugRaw.retirado || jugRaw.club_id === target.id) continue;
      const jug = normalizarAtributosJugador(jugRaw);
      const esLibre = !jug.club_id && jug.en_mercado;
      const ofertaHumana = state.ofertas.find(
        (o) =>
          o.jugador_id === jug.id &&
          ['PENDIENTE', 'CONTRAOFERTA', 'ACEPTADA'].includes(o.estado) &&
          o.club_ofertante_id !== target.id &&
          clubMap.get(o.club_ofertante_id)?.es_humano
      );
      if (esLibre) {
        alertas.push({
          item,
          jug,
          nivel: 'LIBRE',
          titulo: 'Quedó Agente Libre ($0)',
          detalle: `${jug.nombre} está libre y disponible sin costo de pase.`,
        });
      } else if (jug.club_id && jug.anios_contrato <= 1 && !precontratosSet.has(jug.id)) {
        alertas.push({
          item,
          jug,
          nivel: 'PRECONTRATO',
          titulo: 'Último año de contrato',
          detalle: `${jug.nombre} (${clubMap.get(jug.club_id)?.nombre || 'Club'}) ya puede firmar pre-contrato gratis.`,
        });
      }
      if (ofertaHumana) {
        alertas.push({
          item,
          jug,
          nivel: 'OFERTA_RIVAL',
          titulo: 'Oferta de otro Presidente',
          detalle: `${clubMap.get(ofertaHumana.club_ofertante_id)?.nombre || 'Un rival'} ofertó ${formatoDinero(ofertaHumana.monto_oferta || ofertaHumana.salario_ofrecido || 0)} por ${jug.nombre}.`,
        });
      }
    } else if (item.tipo === 'CATALOGO') {
      const keyExt = `${item.club_codigo || ''}::${item.id}`;
      const ofertaRival = state.ofertas.find(
        (o) =>
          o.tipo_objetivo === 'CATALOGO' &&
          o.codigo_externo_jugador === keyExt &&
          o.estado === 'PENDIENTE' &&
          o.club_ofertante_id !== target.id &&
          clubMap.get(o.club_ofertante_id)?.es_humano
      );
      if (ofertaRival) {
        alertas.push({
          item,
          nivel: 'OFERTA_RIVAL',
          titulo: 'Puja internacional activa',
          detalle: `${clubMap.get(ofertaRival.club_ofertante_id)?.nombre || 'Otro usuario'} pujó por ${item.nombre}.`,
        });
      }
    }
  }
  return alertas;
}

async function cambiarPersonalidadJugador(jugadorId, nuevaPers, { silencioso = false } = {}) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jug || !PERSONALIDADES[nuevaPers]) return;

  const dir = obtenerDirectivaPresidente(club);
  const nuevasPers = { ...(dir.personalidades_jugadores || {}), [jug.id]: nuevaPers };
  const nuevaDir = { ...dir, personalidades_jugadores: nuevasPers };
  club.directiva_presidente = nuevaDir;
  jug.personalidad = nuevaPers;

  await Promise.all([
    db.actualizarPorId('jugadores', jug.id, { personalidad: nuevaPers }),
    db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDir }),
  ]);
  if (!silencioso) {
    await abrirSala(state.sala.id);
    toast(`Personalidad de ${jug.nombre}: ${PERSONALIDADES[nuevaPers].nombre}`);
  }
}

async function entrenarMentalidadJugador(jugadorId, entKey) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  const plan = MENTALIDAD_ENTRENAMIENTOS.find((e) => e.clave === entKey);
  if (!club || !jugRaw || !plan || !state.sala) return;

  const jug = normalizarAtributosJugador(jugRaw);
  if (jug.personalidad === plan.objetivo) {
    toast(`${jug.nombre} ya posee la personalidad ${PERSONALIDADES[plan.objetivo].nombre}.`);
    return;
  }
  const dir = obtenerDirectivaPresidente(club);
  const tempActual = Number(state.sala.temporada_actual || 1);
  if (Number(dir.entrenamientos_mentales?.[jug.id] || 0) >= tempActual) {
    toast(`${jug.nombre} ya realizó un entrenamiento mental esta temporada.`, 'error');
    return;
  }
  if (club.presupuesto < plan.costo) {
    toast(`Presupuesto insuficiente (${formatoDinero(plan.costo)}).`, 'error');
    return;
  }

  const nuevasPers = { ...(dir.personalidades_jugadores || {}), [jug.id]: plan.objetivo };
  const nuevosEnts = { ...(dir.entrenamientos_mentales || {}), [jug.id]: tempActual };
  const nuevaDir = { ...dir, personalidades_jugadores: nuevasPers, entrenamientos_mentales: nuevosEnts };

  await Promise.all([
    db.actualizarPorId('jugadores', jug.id, {
      personalidad: plan.objetivo,
      animo: clampNum(jug.animo + 1, 1, 5),
    }),
    db.actualizarPorId('clubes', club.id, {
      presupuesto: club.presupuesto - plan.costo,
      directiva_presidente: nuevaDir,
    }),
    registrarMovimientoFinanciero(
      club.id,
      'ENTRENAMIENTO_MENTAL',
      -plan.costo,
      `Coaching mental (${PERSONALIDADES[plan.objetivo].nombre}): ${jug.nombre}`
    ),
  ]);
  await abrirSala(state.sala.id);
  toast(`¡${jug.nombre} completó "${plan.nombre}" y ahora es ${PERSONALIDADES[plan.objetivo].nombre}!`);
}

async function asignarMentoriaJuvenil(juvenilId, mentorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const juvRaw = state.jugadores.find((j) => j.id === juvenilId && j.club_id === club?.id && !j.retirado);
  const menRaw = state.jugadores.find((j) => j.id === mentorId && j.club_id === club?.id && !j.retirado);
  if (!club || !juvRaw || !menRaw || !state.sala) return;

  const juv = normalizarAtributosJugador(juvRaw);
  const men = normalizarAtributosJugador(menRaw);
  if (juv.edad < 16 || juv.edad > 19) {
    toast('Solo los juveniles de 16 a 19 años pueden recibir mentoría.', 'error');
    return;
  }
  const esCap = Boolean(men.es_capitan || obtenerCapitanClub(club)?.id === men.id);
  const aptoPers = men.personalidad === 'LIDER_NATO' || men.personalidad === 'PROFESIONAL';
  if (!esCap && !(men.edad >= 27 && aptoPers)) {
    toast('El mentor debe ser Capitán o veterano (27+ años) Líder Nato / Profesional.', 'error');
    return;
  }
  if (!aptoPers && !esCap) {
    toast('El mentor necesita mentalidad Líder Nato o Profesional.', 'error');
    return;
  }

  const dir = obtenerDirectivaPresidente(club);
  const lista = Array.isArray(dir.mentorias_juveniles) ? dir.mentorias_juveniles.filter((m) => m.juvenil_id !== juv.id) : [];
  lista.push({
    juvenil_id: juv.id,
    juvenil_nombre: juv.nombre,
    mentor_id: men.id,
    mentor_nombre: men.nombre,
    mentor_personalidad: aptoPers ? men.personalidad : 'PROFESIONAL',
    temporada: Number(state.sala.temporada_actual || 1),
  });
  const nuevaDir = { ...dir, mentorias_juveniles: lista };
  club.directiva_presidente = nuevaDir;

  await db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDir });
  await abrirSala(state.sala.id);
  toast(`Mentoría activa: ${men.nombre} guiará a ${juv.nombre} esta temporada.`);
}

async function entrenarEquiparVirtudJugador(jugadorId, virtudKey) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  const virtud = VIRTUDES_CATALOGO[virtudKey];
  if (!club || !jugRaw || !virtud) return;

  const jug = normalizarAtributosJugador(jugRaw);
  if (jug.virtudes.includes(virtudKey)) {
    toast(`${jug.nombre} ya tiene engarzada la virtud ${virtud.nombre}.`);
    return;
  }
  if (jug.virtudes.length >= jug.max_ranuras_virtud) {
    toast(`Límite alcanzado: ${jug.nombre} solo admite ${jug.max_ranuras_virtud} virtud(es). Quita una primero.`, 'error');
    return;
  }
  if (club.presupuesto < virtud.costoEntreno) {
    toast(`Necesitas ${formatoDinero(virtud.costoEntreno)} para entrenar esta virtud.`, 'error');
    return;
  }

  const nuevasVirtudes = [...jug.virtudes, virtudKey];
  const dir = obtenerDirectivaPresidente(club);
  const nuevoMapaVirt = { ...(dir.virtudes_jugadores || {}), [jug.id]: nuevasVirtudes };
  const nuevaDir = { ...dir, virtudes_jugadores: nuevoMapaVirt };

  await Promise.all([
    db.actualizarPorId('jugadores', jug.id, { virtudes: nuevasVirtudes }),
    db.actualizarPorId('clubes', club.id, {
      presupuesto: club.presupuesto - virtud.costoEntreno,
      directiva_presidente: nuevaDir,
    }),
    registrarMovimientoFinanciero(
      club.id,
      'ENTRENAMIENTO_VIRTUD',
      -virtud.costoEntreno,
      `Entrenamiento de virtud "${virtud.nombre}" para ${jug.nombre}`
    ),
  ]);
  await abrirSala(state.sala.id);
  toast(`¡Virtud "${virtud.nombre}" engarzada en ${jug.nombre}!`);
}

async function quitarVirtudJugador(jugadorId, virtudKey) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jugRaw) return;
  const jug = normalizarAtributosJugador(jugRaw);
  const nuevasVirtudes = jug.virtudes.filter((v) => v !== virtudKey);
  const dir = obtenerDirectivaPresidente(club);
  const nuevaDir = {
    ...dir,
    virtudes_jugadores: { ...(dir.virtudes_jugadores || {}), [jug.id]: nuevasVirtudes },
  };
  await Promise.all([
    db.actualizarPorId('jugadores', jug.id, { virtudes: nuevasVirtudes }),
    db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDir }),
  ]);
  await abrirSala(state.sala.id);
  toast(`Virtud liberada de las ranuras de ${jug.nombre}.`);
}

async function guardarPersonalidadDtClub(nuevaPers) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !PERSONALIDADES[nuevaPers]) return;
  const dtAct = normalizarEntrenadorClub(club);
  const nuevoEnt = { ...dtAct, personalidad: nuevaPers };
  await db.actualizarPorId('clubes', club.id, {
    dt_personalidad: nuevaPers,
    entrenador: nuevoEnt,
  });
  await abrirSala(state.sala.id);
  toast(`Personalidad del DT actualizada a ${PERSONALIDADES[nuevaPers].nombre}.`);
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
  const dir = obtenerDirectivaPresidente(club);
  rep += Number(dir?.bono_reputacion || 0);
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

function evaluarReputacionClausula(miClub, jug, { clubOrigen = null, catClub = null } = {}) {
  if (!miClub || !jug) return { aceptado: true, motivo: '', repClub: 60, repRequerida: 0 };
  if (catClub || !clubOrigen?.es_humano) {
    return evaluarReputacionFichaje(miClub, jug, { clubOrigen, catClub });
  }
  const ligaMiClub = state.competiciones.find((c) => c.id === miClub.liga_id);
  const enSegunda = ligaMiClub?.codigo_externo !== 'LIGA_PROFESIONAL';
  const repMiClub = calcularReputacionClub(miClub);
  const repOrigen = calcularReputacionClub(clubOrigen);

  if (enSegunda && jug.media >= 76) {
    return {
      aceptado: false,
      repClub: repMiClub,
      repRequerida: 72,
      motivo: `${jug.nombre} (${jug.media} MED) no acepta ejecutar su cláusula para jugar en Segunda División.`,
    };
  }
  if (jug.media >= 80 && repMiClub < 74) {
    return {
      aceptado: false,
      repClub: repMiClub,
      repRequerida: 74,
      motivo: `${jug.nombre} exige un club con Reputación ≥ 74 para aceptar la cláusula (tu club tiene ${repMiClub}).`,
    };
  }
  if (repOrigen >= 80 && repMiClub < repOrigen - 16) {
    const req = repOrigen - 16;
    return {
      aceptado: false,
      repClub: repMiClub,
      repRequerida: req,
      motivo: `Reputación insuficiente (${repMiClub}/${req}) para convencer a ${jug.nombre} vía cláusula.`,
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

function abrirModal(html, { ancho = 'normal', esChat = false } = {}) {
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  if (!esChat && state.chatAbierto) {
    state.chatAbierto = false;
    actualizarBotonChatHeader();
  }
  card.classList.remove('sm:max-w-lg', 'sm:max-w-2xl');
  card.classList.add(ancho === 'wide' ? 'sm:max-w-2xl' : 'sm:max-w-lg');
  card.innerHTML = html;
  root.classList.remove('hidden');
}

function cerrarModal() {
  if (state.vivoTimerId) {
    clearInterval(state.vivoTimerId);
    state.vivoTimerId = null;
  }
  const root = document.getElementById('modal-root');
  const card = document.getElementById('modal-card');
  root.classList.add('hidden');
  card.classList.remove('sm:max-w-2xl');
  card.classList.add('sm:max-w-lg');
  card.innerHTML = '';
  if (state.chatAbierto) {
    state.chatAbierto = false;
    actualizarBotonChatHeader();
  }
}

function abrirModalConfirmacion({
  titulo = 'Confirmar acción',
  mensaje = '',
  textoConfirmar = 'Confirmar',
  textoCancelar = 'Cancelar',
  peligroso = false,
} = {}) {
  return new Promise((resolve) => {
    let resuelto = false;
    const finalizar = (val) => {
      if (resuelto) return;
      resuelto = true;
      cerrarModal();
      resolve(val);
    };
    const html = `
      <div class="space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <h3 class="font-display text-2xl font-bold text-white">${esc(titulo)}</h3>
          <button id="btn-conf-cerrar" type="button" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
        </div>
        <p class="text-sm text-slate-300 leading-relaxed">${esc(mensaje)}</p>
        <div class="grid grid-cols-2 gap-2.5 pt-1">
          <button id="btn-conf-cancel" type="button" class="min-h-[44px] rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-semibold text-slate-200">
            ${esc(textoCancelar)}
          </button>
          <button id="btn-conf-ok" type="button" class="min-h-[44px] rounded-xl ${
            peligroso ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white'
          } text-xs font-bold">
            ${esc(textoConfirmar)}
          </button>
        </div>
      </div>
    `;
    abrirModal(html);
    document.getElementById('btn-conf-cerrar').onclick = () => finalizar(false);
    document.getElementById('btn-conf-cancel').onclick = () => finalizar(false);
    document.getElementById('btn-conf-ok').onclick = () => finalizar(true);
  });
}

// ============================================================================
// PERSISTENCIA DUAL (SUPABASE REAL + FALLBACK LOCAL EN LOCALSTORAGE)
// ============================================================================
const LOCAL_KEY = 'pcf2001_ar_2026_db_v2';
const MIS_PARTIDAS_KEY = 'pcf2001_mis_partidas_v1';
const SALAS_OCULTAS_KEY = 'futcel_salas_ocultas_v1';
const IDB_NAME = 'futcel_local_db_v1';
const IDB_STORE = 'kv';
const IDB_RECORD_KEY = 'db_store';

let localDBCache = null;
let localDBHydratedPromise = null;

function crearLocalDBBase() {
  return {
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
    ofertas_mercado: [],
    chat_liga: [],
  };
}

function normalizarLocalDBShape(parsed) {
  const base = crearLocalDBBase();
  if (!parsed || typeof parsed !== 'object') return base;
  return {
    ...base,
    ...parsed,
    ofertas_mercado: parsed.ofertas_mercado || parsed.ofertas_fichajes || [],
  };
}

function safeLocalStorageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    try {
      localStorage.removeItem(LOCAL_KEY);
      localStorage.setItem(key, value);
      return true;
    } catch {
      return false;
    }
  }
}

function leerSalasOcultasLocal() {
  try {
    const raw = localStorage.getItem(SALAS_OCULTAS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function guardarSalasOcultasLocal(ids) {
  const unicas = [...new Set((Array.isArray(ids) ? ids : []).filter(Boolean))].slice(-100);
  safeLocalStorageSet(SALAS_OCULTAS_KEY, JSON.stringify(unicas));
}

function agregarSalasOcultasLocal(ids) {
  const actuales = leerSalasOcultasLocal();
  guardarSalasOcultasLocal([...actuales, ...(Array.isArray(ids) ? ids : [ids])]);
}

function quitarSalaOcultaLocal(salaId) {
  if (!salaId) return;
  const next = leerSalasOcultasLocal().filter((id) => id !== salaId);
  guardarSalasOcultasLocal(next);
}

function abrirIndexedDB() {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !window.indexedDB) {
      resolve(null);
      return;
    }
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const dbInst = req.result;
        if (!dbInst.objectStoreNames.contains(IDB_STORE)) {
          dbInst.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbLeerDB() {
  const dbInst = await abrirIndexedDB();
  if (!dbInst) return null;
  return new Promise((resolve) => {
    try {
      const tx = dbInst.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(IDB_RECORD_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbEscribirDB(dbData) {
  const dbInst = await abrirIndexedDB();
  if (!dbInst) return false;
  return new Promise((resolve) => {
    try {
      const tx = dbInst.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(dbData, IDB_RECORD_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

async function hidratarLocalDB() {
  if (localDBHydratedPromise) return localDBHydratedPromise;
  localDBHydratedPromise = (async () => {
    const idbData = await idbLeerDB();
    let legacyData = null;
    try {
      const rawLegacy = localStorage.getItem(LOCAL_KEY);
      if (rawLegacy) legacyData = JSON.parse(rawLegacy);
    } catch {
      legacyData = null;
    }

    if (idbData) {
      localDBCache = normalizarLocalDBShape(idbData);
      try {
        localStorage.removeItem(LOCAL_KEY);
      } catch {
        // ignorar
      }
    } else if (legacyData) {
      localDBCache = normalizarLocalDBShape(legacyData);
      const okIdb = await idbEscribirDB(localDBCache);
      if (okIdb) {
        try {
          localStorage.removeItem(LOCAL_KEY);
        } catch {
          // ignorar
        }
      }
    } else {
      localDBCache = crearLocalDBBase();
    }
    return localDBCache;
  })();
  return localDBHydratedPromise;
}

function leerMisPartidasLocal() {
  try {
    const raw = localStorage.getItem(MIS_PARTIDAS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x) => x && x.sala_id) : [];
  } catch {
    return [];
  }
}

function guardarMisPartidasLocal(lista) {
  const limpia = (Array.isArray(lista) ? lista : []).filter((x) => x && x.sala_id).slice(0, 25);
  safeLocalStorageSet(MIS_PARTIDAS_KEY, JSON.stringify(limpia));
}

function registrarPartidaGuardada(sala, club = null) {
  if (!sala || !sala.id) return;
  const lista = leerMisPartidasLocal();
  const prev = lista.find((p) => p.sala_id === sala.id);
  const esCreador = Boolean(sala?.config_competiciones?.creador_token === MANAGER_TOKEN || prev?.es_creador);
  const entry = {
    sala_id: sala.id,
    codigo: sala.codigo || prev?.codigo || '',
    nombre_sala: sala.nombre || prev?.nombre_sala || 'Liga Asíncrona',
    club_id: club?.id || prev?.club_id || null,
    club_nombre: club?.nombre || prev?.club_nombre || 'Sin club',
    manager_nombre: club?.manager_nombre || prev?.manager_nombre || 'Presidente',
    temporada: Number(sala.temporada_actual || 1),
    jornada: Number(sala.jornada_actual || 1),
    fase_estado: sala.fase_estado || 'EN_CURSO',
    es_creador: esCreador,
    updated_at: new Date().toISOString(),
  };
  const next = [entry, ...lista.filter((p) => p.sala_id !== sala.id)];
  guardarMisPartidasLocal(next);
  state.misPartidas = next;
}

function quitarPartidaGuardadaLocal(salaId) {
  const next = leerMisPartidasLocal().filter((p) => p.sala_id !== salaId);
  guardarMisPartidasLocal(next);
  state.misPartidas = next;
}

function leerLocalDB() {
  if (localDBCache) return localDBCache;
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    if (raw) {
      localDBCache = normalizarLocalDBShape(JSON.parse(raw));
      return localDBCache;
    }
  } catch {
    // ignorar error de parseo
  }
  localDBCache = crearLocalDBBase();
  return localDBCache;
}

function compactarLocalDB(dbData, preservarSalaId = null) {
  const copia = normalizarLocalDBShape(dbData);
  const activaId = preservarSalaId || state.sala?.id || null;
  copia.partidos = (copia.partidos || []).map((p) =>
    p.sala_id !== activaId && Array.isArray(p.cronica) && p.cronica.length > 0 ? { ...p, cronica: [] } : p
  );
  if ((copia.salas || []).length > 1) {
    const ordenadas = copia.salas
      .slice()
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    const mantener = new Set(
      ordenadas
        .filter((s, idx) => s.id === activaId || idx === 0)
        .map((s) => s.id)
    );
    const compKeep = new Set((copia.competiciones || []).filter((c) => mantener.has(c.sala_id)).map((c) => c.id));
    copia.salas = copia.salas.filter((s) => mantener.has(s.id));
    copia.competiciones = (copia.competiciones || []).filter((c) => mantener.has(c.sala_id));
    copia.participantes_competicion = (copia.participantes_competicion || []).filter((p) => compKeep.has(p.competicion_id));
    copia.clubes = (copia.clubes || []).filter((c) => mantener.has(c.sala_id));
    copia.jugadores = (copia.jugadores || []).filter((j) => mantener.has(j.sala_id));
    copia.partidos = (copia.partidos || []).filter((p) => mantener.has(p.sala_id));
    copia.historial_temporadas = (copia.historial_temporadas || []).filter((h) => mantener.has(h.sala_id));
    copia.movimientos_financieros = (copia.movimientos_financieros || []).filter((m) => mantener.has(m.sala_id));
    copia.entrenadores = (copia.entrenadores || []).filter((e) => mantener.has(e.sala_id));
    copia.ofertas_mercado = (copia.ofertas_mercado || []).filter((o) => mantener.has(o.sala_id));
    copia.ofertas_fichajes = (copia.ofertas_fichajes || []).filter((o) => mantener.has(o.sala_id));
    copia.chat_liga = (copia.chat_liga || []).filter((m) => mantener.has(m.sala_id)).slice(-60);
  }
  return copia;
}

async function guardarLocalDB(dbData) {
  localDBCache = normalizarLocalDBShape(dbData);
  const okIdb = await idbEscribirDB(localDBCache);
  if (okIdb) {
    try {
      localStorage.removeItem(LOCAL_KEY);
    } catch {
      // ignorar
    }
    return true;
  }

  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(localDBCache));
    return true;
  } catch {
    try {
      const compacta = compactarLocalDB(localDBCache, state.sala?.id);
      localDBCache = compacta;
      localStorage.setItem(LOCAL_KEY, JSON.stringify(compacta));
      return true;
    } catch {
      try {
        localStorage.removeItem(LOCAL_KEY);
      } catch {
        // ignorar
      }
      return false;
    }
  }
}

let tablaOfertasRemota = 'ofertas_mercado';

function esErrorTablaInexistente(error) {
  const msg = String(error?.message || '').toLowerCase();
  return error?.code === '42P01' || error?.code === 'PGRST205' || msg.includes('ofertas_mercado');
}

const db = {
  async listarSalas() {
    if (USAR_SUPABASE) {
      const { data, error } = await sbClient.from('salas').select('*').order('created_at', { ascending: false }).limit(15);
      if (error) throw error;
      return data || [];
    }
    await hidratarLocalDB();
    return leerLocalDB().salas.slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
  },

  async buscarSalaPorCodigo(codigo) {
    const clean = codigo.trim().toUpperCase();
    if (USAR_SUPABASE) {
      const { data, error } = await sbClient.from('salas').select('*').eq('codigo', clean).maybeSingle();
      if (error) throw error;
      return data;
    }
    await hidratarLocalDB();
    return leerLocalDB().salas.find((s) => s.codigo === clean) || null;
  },

  async cargarMundoCompleto(salaId) {
    if (USAR_SUPABASE) {
      const cargarPaginadoSupabase = async (construirConsulta, pageSize = 1000) => {
        const acumulado = [];
        let desde = 0;
        while (true) {
          const { data, error } = await construirConsulta().range(desde, desde + pageSize - 1);
          if (error) return { data: null, error };
          if (!Array.isArray(data) || data.length === 0) break;
          acumulado.push(...data);
          if (data.length < pageSize) break;
          desde += pageSize;
        }
        return { data: acumulado, error: null };
      };

      const [
        { data: sala, error: e1 },
        { data: competiciones, error: e2 },
        { data: clubes, error: e3 },
        { data: jugadores, error: e4 },
        { data: partidos, error: e5 },
        { data: historial, error: e6 },
        { data: movimientos, error: e7 },
        { data: entrenadores, error: e8 },
      ] = await Promise.all([
        sbClient.from('salas').select('*').eq('id', salaId).single(),
        sbClient.from('competiciones').select('*').eq('sala_id', salaId).order('orden', { ascending: true }),
        sbClient.from('clubes').select('*').eq('sala_id', salaId).order('nombre', { ascending: true }),
        cargarPaginadoSupabase(() =>
          sbClient.from('jugadores').select('*').eq('sala_id', salaId).eq('retirado', false).order('id', { ascending: true })
        ),
        cargarPaginadoSupabase(() =>
          sbClient
            .from('partidos')
            .select('*')
            .eq('sala_id', salaId)
            .order('jornada', { ascending: true })
            .order('id', { ascending: true })
        ),
        sbClient.from('historial_temporadas').select('*').eq('sala_id', salaId).order('temporada', { ascending: false }),
        sbClient
          .from('movimientos_financieros')
          .select('*')
          .eq('sala_id', salaId)
          .order('created_at', { ascending: false })
          .limit(300),
        sbClient.from('entrenadores').select('*').eq('sala_id', salaId).order('estrellas', { ascending: false }),
      ]);
      if (e1 || e2 || e3 || e4 || e5 || e6 || e7 || e8) throw e1 || e2 || e3 || e4 || e5 || e6 || e7 || e8;

      let ofertas_mercado = [];
      try {
        const { data: oMkt, error: eMkt } = await sbClient
          .from('ofertas_mercado')
          .select('*')
          .eq('sala_id', salaId)
          .order('created_at', { ascending: false });
        if (!eMkt) {
          tablaOfertasRemota = 'ofertas_mercado';
          ofertas_mercado = oMkt || [];
        } else if (esErrorTablaInexistente(eMkt)) {
          tablaOfertasRemota = 'ofertas_fichajes';
          const { data: oFic } = await sbClient
            .from('ofertas_fichajes')
            .select('*')
            .eq('sala_id', salaId)
            .order('created_at', { ascending: false });
          ofertas_mercado = oFic || [];
        }
      } catch {
        ofertas_mercado = [];
      }

      const compIds = (competiciones || []).map((c) => c.id);
      let participantes = [];
      if (compIds.length > 0) {
        const { data: pData, error: eP } = await cargarPaginadoSupabase(() =>
          sbClient.from('participantes_competicion').select('*').in('competicion_id', compIds).order('id', { ascending: true })
        );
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
        ofertas_mercado,
        ofertas_fichajes: ofertas_mercado,
        chat_liga,
      };
    }

    await hidratarLocalDB();
    const store = leerLocalDB();
    const sala = store.salas.find((s) => s.id === salaId);
    if (!sala) return null;
    const competiciones = store.competiciones
      .filter((c) => c.sala_id === salaId)
      .sort((a, b) => a.orden - b.orden);
    const compIds = new Set(competiciones.map((c) => c.id));
    const ofertasLista = (store.ofertas_mercado && store.ofertas_mercado.length > 0 ? store.ofertas_mercado : store.ofertas_fichajes) || [];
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
      ofertas_mercado: ofertasLista
        .filter((o) => o.sala_id === salaId)
        .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')),
      ofertas_fichajes: ofertasLista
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
    const tablaReal = tabla === 'ofertas_mercado' ? tablaOfertasRemota : tabla;
    if (USAR_SUPABASE) {
      const resultado = [];
      const lote = 250;
      for (let i = 0; i < rows.length; i += lote) {
        const slice = rows.slice(i, i + lote);
        const sliceFinal = tablaReal === 'ofertas_fichajes' ? slice.map((r) => sanitizarCompatibilidadSupabase('ofertas_fichajes', r)) : slice;
        let { data, error } = await sbClient.from(tablaReal).insert(sliceFinal).select();
        if (error && (error.code === 'PGRST204' || error.code === '42703' || error.code === '23514')) {
          const sliceCompat = sliceFinal.map((r) => sanitizarCompatibilidadSupabase(tablaReal, r));
          const retry = await sbClient.from(tablaReal).insert(sliceCompat).select();
          data = retry.data;
          error = retry.error;
        }
        if (error) throw error;
        if (data) resultado.push(...data);
      }
      return resultado;
    }
    await hidratarLocalDB();
    const store = leerLocalDB();
    const keyLocal = tabla === 'ofertas_fichajes' ? 'ofertas_mercado' : tabla;
    if (!store[keyLocal]) store[keyLocal] = [];
    store[keyLocal].push(...rows);
    await guardarLocalDB(store);
    return rows;
  },

  async actualizarPorId(tabla, id, cambios) {
    const tablaReal = tabla === 'ofertas_mercado' ? tablaOfertasRemota : tabla;
    if (USAR_SUPABASE) {
      const cambiosIni = tablaReal === 'ofertas_fichajes' ? sanitizarCompatibilidadSupabase('ofertas_fichajes', cambios) : cambios;
      let { data, error } = await sbClient.from(tablaReal).update(cambiosIni).eq('id', id).select().single();
      if (error && (error.code === 'PGRST204' || error.code === '42703' || error.code === '23514')) {
        const cambiosCompat = sanitizarCompatibilidadSupabase(tablaReal, cambiosIni);
        if (Object.keys(cambiosCompat).length === 0) return null;
        const retry = await sbClient.from(tablaReal).update(cambiosCompat).eq('id', id).select().single();
        data = retry.data;
        error = retry.error;
      }
      if (error) throw error;
      return data;
    }
    await hidratarLocalDB();
    const store = leerLocalDB();
    const keyLocal = tabla === 'ofertas_fichajes' ? 'ofertas_mercado' : tabla;
    if (!store[keyLocal]) store[keyLocal] = [];
    const idx = store[keyLocal].findIndex((r) => r.id === id);
    if (idx !== -1) {
      store[keyLocal][idx] = { ...store[keyLocal][idx], ...cambios };
      await guardarLocalDB(store);
      return store[keyLocal][idx];
    }
    return null;
  },

  async actualizarLote(tabla, listaActualizaciones) {
    if (!listaActualizaciones || listaActualizaciones.length === 0) return;
    const tablaReal = tabla === 'ofertas_mercado' ? tablaOfertasRemota : tabla;
    if (USAR_SUPABASE) {
      const lote = 40;
      for (let i = 0; i < listaActualizaciones.length; i += lote) {
        const slice = listaActualizaciones.slice(i, i + lote);
        await Promise.all(
          slice.map(async ({ id, ...cambios }) => {
            const cambiosIni = tablaReal === 'ofertas_fichajes' ? sanitizarCompatibilidadSupabase('ofertas_fichajes', cambios) : cambios;
            let { error } = await sbClient.from(tablaReal).update(cambiosIni).eq('id', id);
            if (error && (error.code === 'PGRST204' || error.code === '42703' || error.code === '23514')) {
              const cambiosCompat = sanitizarCompatibilidadSupabase(tablaReal, cambiosIni);
              if (Object.keys(cambiosCompat).length === 0) return;
              const retry = await sbClient.from(tablaReal).update(cambiosCompat).eq('id', id);
              error = retry.error;
            }
            if (error) throw error;
          })
        );
      }
      return;
    }
    await hidratarLocalDB();
    const store = leerLocalDB();
    const keyLocal = tabla === 'ofertas_fichajes' ? 'ofertas_mercado' : tabla;
    if (!store[keyLocal]) store[keyLocal] = [];
    const mapa = new Map(listaActualizaciones.map((u) => [u.id, u]));
    store[keyLocal] = store[keyLocal].map((item) => (mapa.has(item.id) ? { ...item, ...mapa.get(item.id) } : item));
    await guardarLocalDB(store);
  },

  async reemplazarParticipantesCompeticion(competicionIds, nuevosRegistros) {
    if (USAR_SUPABASE) {
      await sbClient.from('participantes_competicion').delete().in('competicion_id', competicionIds);
      await db.insertar('participantes_competicion', nuevosRegistros);
      return;
    }
    await hidratarLocalDB();
    const store = leerLocalDB();
    const setIds = new Set(competicionIds);
    store.participantes_competicion = store.participantes_competicion.filter((p) => !setIds.has(p.competicion_id));
    store.participantes_competicion.push(...nuevosRegistros);
    await guardarLocalDB(store);
  },

  async enviarChatMensaje(registro) {
    if (USAR_SUPABASE) {
      const { data, error } = await sbClient.from('chat_liga').insert(registro).select().single();
      if (error) throw error;
      return data;
    }
    await hidratarLocalDB();
    const store = leerLocalDB();
    if (!store.chat_liga) store.chat_liga = [];
    store.chat_liga.push(registro);
    if (store.chat_liga.length > 400) store.chat_liga = store.chat_liga.slice(-400);
    await guardarLocalDB(store);
    return registro;
  },

  async eliminarSala(salaId) {
    if (!salaId) return;
    if (USAR_SUPABASE) {
      const { error } = await sbClient.from('salas').delete().eq('id', salaId);
      if (error) throw error;
    }
    await hidratarLocalDB();
    const store = leerLocalDB();
    const compIds = new Set((store.competiciones || []).filter((c) => c.sala_id === salaId).map((c) => c.id));
    store.salas = (store.salas || []).filter((s) => s.id !== salaId);
    store.competiciones = (store.competiciones || []).filter((c) => c.sala_id !== salaId);
    store.participantes_competicion = (store.participantes_competicion || []).filter((p) => !compIds.has(p.competicion_id));
    store.clubes = (store.clubes || []).filter((c) => c.sala_id !== salaId);
    store.jugadores = (store.jugadores || []).filter((j) => j.sala_id !== salaId);
    store.partidos = (store.partidos || []).filter((p) => p.sala_id !== salaId);
    store.historial_temporadas = (store.historial_temporadas || []).filter((h) => h.sala_id !== salaId);
    store.movimientos_financieros = (store.movimientos_financieros || []).filter((m) => m.sala_id !== salaId);
    store.entrenadores = (store.entrenadores || []).filter((e) => e.sala_id !== salaId);
    store.ofertas_mercado = (store.ofertas_mercado || []).filter((o) => o.sala_id !== salaId);
    store.ofertas_fichajes = (store.ofertas_fichajes || []).filter((o) => o.sala_id !== salaId);
    store.chat_liga = (store.chat_liga || []).filter((m) => m.sala_id !== salaId);
    await guardarLocalDB(store);
    quitarPartidaGuardadaLocal(salaId);
    agregarSalasOcultasLocal(salaId);
  },

  async limpiarTodasLasSalasLocales() {
    localDBCache = crearLocalDBBase();
    await guardarLocalDB(localDBCache);
    try {
      localStorage.removeItem(LOCAL_KEY);
      localStorage.removeItem(MIS_PARTIDAS_KEY);
      localStorage.removeItem('pcf2001_sala_id');
      localStorage.removeItem('pcf2001_mi_club_id');
    } catch {
      // ignorar
    }
    state.misPartidas = [];
  },

  async cargarMisPartidasSincronizadas() {
    const locales = leerMisPartidasLocal();
    const ocultasSet = new Set(leerSalasOcultasLocal());
    let salas = [];
    let misClubesRemotos = [];

    if (USAR_SUPABASE) {
      const [{ data: sData, error: eS }, { data: cData, error: eC }] = await Promise.all([
        sbClient.from('salas').select('*').order('created_at', { ascending: false }).limit(25),
        sbClient
          .from('clubes')
          .select('id,sala_id,nombre,manager_token,manager_nombre,presupuesto,liga_id,es_humano')
          .eq('manager_token', MANAGER_TOKEN),
      ]);
      if (eS) throw eS;
      salas = sData || [];
      if (!eC && Array.isArray(cData)) misClubesRemotos = cData;

      // Si alguna partida guardada localmente no está en el top 25 pero sí existe en Supabase, verificarla
      const idsSalasSet = new Set(salas.map((s) => s.id));
      const faltantes = [...new Set([...locales.map((l) => l.sala_id), ...misClubesRemotos.map((c) => c.sala_id)])].filter(
        (id) => id && !idsSalasSet.has(id)
      );
      if (faltantes.length > 0) {
        const { data: extraSalas } = await sbClient.from('salas').select('*').in('id', faltantes);
        if (Array.isArray(extraSalas)) {
          salas = [...salas, ...extraSalas];
        }
      }
    } else {
      await hidratarLocalDB();
      const store = leerLocalDB();
      salas = (store.salas || []).slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
      misClubesRemotos = (store.clubes || []).filter((c) => c.manager_token === MANAGER_TOKEN);
    }

    const salaPorId = new Map(salas.map((s) => [s.id, s]));
    const clubPorSala = new Map();
    for (const c of misClubesRemotos) {
      if (c && c.sala_id) clubPorSala.set(c.sala_id, c);
    }
    const localPorSala = new Map(locales.map((l) => [l.sala_id, l]));

    const sincronizadas = [];
    const candidatosIds = new Set([
      ...misClubesRemotos.map((c) => c.sala_id),
      ...salas.filter((s) => s.config_competiciones?.creador_token === MANAGER_TOKEN).map((s) => s.id),
      ...locales.map((l) => l.sala_id),
    ]);

    for (const sid of candidatosIds) {
      if (ocultasSet.has(sid) && !clubPorSala.has(sid)) continue;
      const sala = salaPorId.get(sid);
      if (!sala) continue;
      const miClub = clubPorSala.get(sid);
      const loc = localPorSala.get(sid);
      const esCreador = Boolean(sala.config_competiciones?.creador_token === MANAGER_TOKEN || loc?.es_creador);
      if (!miClub && !esCreador) continue;
      sincronizadas.push({
        sala_id: sala.id,
        codigo: sala.codigo || '',
        nombre_sala: sala.nombre || 'Liga Asíncrona',
        club_id: miClub?.id || loc?.club_id || null,
        club_nombre: miClub?.nombre || loc?.club_nombre || 'Sin club',
        manager_nombre: miClub?.manager_nombre || loc?.manager_nombre || 'Presidente',
        temporada: Number(sala.temporada_actual || 1),
        jornada: Number(sala.jornada_actual || 1),
        fase_estado: sala.fase_estado || 'EN_CURSO',
        es_creador: esCreador,
        updated_at: loc?.updated_at || sala.created_at || new Date().toISOString(),
      });
    }

    sincronizadas.sort((a, b) => (b.updated_at || '').localeCompare(a.updated_at || ''));
    guardarMisPartidasLocal(sincronizadas);
    state.misPartidas = sincronizadas;
    const salasVisibles = salas.filter((s) => !ocultasSet.has(s.id));
    return { misPartidas: sincronizadas, salas: salasVisibles };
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
    delete copia.pedir_continuidad;
    delete copia.clausula_rescision;
    delete copia.rol_tactico;
    delete copia.es_capitan;
    delete copia.personalidad;
    delete copia.max_ranuras_virtud;
    delete copia.virtudes;
  } else if (tabla === 'clubes') {
    delete copia.moral_hinchada;
    delete copia.dt_nombre;
    delete copia.dt_estrellas;
    delete copia.dt_estilo;
    delete copia.dt_plan_cambios;
    delete copia.dt_personalidad;
    delete copia.armonia_vestuario;
    delete copia.directiva_presidente;
    if (copia.estilo_juego && !['DEFENSIVO', 'EQUILIBRADO', 'OFENSIVO'].includes(copia.estilo_juego)) {
      copia.estilo_juego = 'EQUILIBRADO';
    }
  } else if (tabla === 'entrenadores') {
    if (copia.estilo_preferido && !['DEFENSIVO', 'EQUILIBRADO', 'OFENSIVO'].includes(copia.estilo_preferido)) {
      copia.estilo_preferido = 'EQUILIBRADO';
    }
  } else if (tabla === 'ofertas_mercado') {
    delete copia.es_clausula;
  } else if (tabla === 'ofertas_fichajes') {
    delete copia.codigo_externo_jugador;
    delete copia.tipo_objetivo;
    delete copia.ultimo_emisor_club_id;
    delete copia.salario_ofrecido;
    delete copia.contraoferta_monto;
    delete copia.nombre_deseado;
    delete copia.anios_contrato;
    delete copia.jornada_creada;
    delete copia.jornada_expira;
    delete copia.es_clausula;
    if (copia.estado === 'CONTRAOFERTA') copia.estado = 'PENDIENTE';
    if (copia.estado === 'EXPIRADA') copia.estado = 'RECHAZADA';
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

    const valorBase = calcularValorJugador(s.media, s.edad);
    const idNuevo = uuid();
    const maxSlots = calcularMaxRanurasVirtud({ id: idNuevo, nombre, media: s.media, potencial: s.pot });
    const persInit = asignarPersonalidadDefecto({ id: idNuevo, nombre, edad: s.edad });
    return {
      id: idNuevo,
      sala_id: salaId,
      club_id: clubId,
      nombre,
      posicion: s.pos,
      edad: s.edad,
      media: s.media,
      potencial: s.pot,
      valor: valorBase,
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
      clausula_rescision: calcularClausulaDefecto(valorBase, s.media),
      personalidad: persInit,
      max_ranuras_virtud: maxSlots,
      virtudes: [],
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

async function registrarMovimientoFinanciero(clubId, tipo, monto, concepto) {
  if (!state.sala?.id || !clubId) return;
  const mov = crearMovimiento(
    state.sala.id,
    clubId,
    state.sala.temporada_actual || 1,
    tipo,
    concepto,
    monto
  );
  state.movimientos = [mov, ...(state.movimientos || [])];
  await db.insertar('movimientos_financieros', mov);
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
  if (raw.filial && typeof raw.filial === 'object') {
    cfg.filial = { ...raw.filial };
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

function normalizarHitosObject(raw) {
  const base = {
    titulos: [],
    ascensos: [],
    venta_record: null,
    compra_record: null,
    logros: [],
  };
  if (!raw || typeof raw !== 'object') return base;
  return {
    titulos: Array.isArray(raw.titulos) ? raw.titulos.slice(0, 40) : [],
    ascensos: Array.isArray(raw.ascensos) ? raw.ascensos.slice(0, 30) : [],
    venta_record: raw.venta_record && typeof raw.venta_record === 'object' ? { ...raw.venta_record } : null,
    compra_record: raw.compra_record && typeof raw.compra_record === 'object' ? { ...raw.compra_record } : null,
    logros: Array.isArray(raw.logros) ? raw.logros.slice(0, 40) : [],
  };
}

function cargarHitosLocales(token) {
  if (!token) return null;
  try {
    const raw = localStorage.getItem(`pcf2001_hitos_${token}`);
    return raw ? normalizarHitosObject(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

function guardarHitosLocales(token, hitos) {
  if (!token || !hitos) return;
  try {
    localStorage.setItem(`pcf2001_hitos_${token}`, JSON.stringify(normalizarHitosObject(hitos)));
  } catch {
    // ignorar
  }
}

function obtenerDirectivaPresidente(club) {
  const raw = club?.directiva_presidente && typeof club.directiva_presidente === 'object' ? club.directiva_presidente : {};
  const planRaw = club?.dt_plan_cambios || raw.plan_cambios || 'CONSERVADOR';
  const planCambios = PLANES_CAMBIOS_DT[planRaw] ? planRaw : 'CONSERVADOR';
  const continuidadIds = Array.isArray(raw.continuidad_ids) ? raw.continuidad_ids.filter(Boolean) : [];
  const crisisJugIds = Array.isArray(raw.crisis_jugadores_ids) ? raw.crisis_jugadores_ids.filter(Boolean) : [];
  const cedidosFilial = Array.isArray(raw.cedidos_a_filial) ? raw.cedidos_a_filial.filter(Boolean) : [];
  const incRaw = raw.incentivos && typeof raw.incentivos === 'object' ? raw.incentivos : {};
  let hitos = normalizarHitosObject(raw.hitos_presidente);
  if (
    club?.es_humano &&
    club?.manager_token &&
    hitos.titulos.length === 0 &&
    hitos.ascensos.length === 0 &&
    !hitos.venta_record &&
    !hitos.compra_record &&
    hitos.logros.length === 0
  ) {
    const localHitos = cargarHitosLocales(club.manager_token);
    if (localHitos) hitos = localHitos;
  }
  return {
    plan_cambios: planCambios,
    continuidad_ids: continuidadIds,
    fechas_negativo: Math.max(0, Math.round(Number(raw.fechas_negativo || 0))),
    crisis_financiera: Boolean(raw.crisis_financiera),
    crisis_jugadores_ids: crisisJugIds,
    incentivos: {
      ascenso: Math.max(0, Math.round(Number(incRaw.ascenso || 0))),
      copas: Math.max(0, Math.round(Number(incRaw.copas || 0))),
      titulo: Math.max(0, Math.round(Number(incRaw.titulo || 0))),
      clasicos: Math.max(0, Math.round(Number(incRaw.clasicos || 0))),
    },
    bono_reputacion: clampNum(Math.round(Number(raw.bono_reputacion || 0)), -10, 20),
    pretemporada_temp: Number(raw.pretemporada_temp || 0),
    pretemporada_resumen: raw.pretemporada_resumen || null,
    oferta_dt_pendiente: raw.oferta_dt_pendiente || null,
    cedidos_a_filial: cedidosFilial,
    hitos_presidente: hitos,
    modo_vacaciones: Boolean(raw.modo_vacaciones),
    roles_jugadores: raw.roles_jugadores && typeof raw.roles_jugadores === 'object' ? raw.roles_jugadores : {},
    capitan_id: raw.capitan_id || null,
    carpeta_deseados: Array.isArray(raw.carpeta_deseados) ? raw.carpeta_deseados : [],
    personalidades_jugadores: raw.personalidades_jugadores && typeof raw.personalidades_jugadores === 'object' ? raw.personalidades_jugadores : {},
    virtudes_jugadores: raw.virtudes_jugadores && typeof raw.virtudes_jugadores === 'object' ? raw.virtudes_jugadores : {},
    entrenamientos_mentales: raw.entrenamientos_mentales && typeof raw.entrenamientos_mentales === 'object' ? raw.entrenamientos_mentales : {},
    mentorias_juveniles: Array.isArray(raw.mentorias_juveniles) ? raw.mentorias_juveniles : [],
  };
}

function obtenerContinuidadClubSet(club) {
  const set = new Set(obtenerDirectivaPresidente(club).continuidad_ids);
  if (club?.id) {
    for (const j of state.jugadores) {
      if (j.club_id === club.id && !j.retirado && j.pedir_continuidad) {
        set.add(j.id);
      }
    }
  }
  return set;
}

function normalizarEntrenadorClub(club) {
  const raw = club?.entrenador && typeof club.entrenador === 'object' ? club.entrenador : null;
  const dir = obtenerDirectivaPresidente(club);
  const nombreDt = String(club?.dt_nombre || raw?.nombre || '').trim();
  const estrellasDt = club?.dt_estrellas ?? raw?.estrellas ?? (club?.es_humano ? 2 : 1);
  const estiloDt = club?.dt_estilo || raw?.estilo_preferido || club?.estilo_juego || 'EQUILIBRADO';
  const persDtRaw = club?.dt_personalidad || raw?.personalidad || null;

  if (nombreDt || raw) {
    return {
      id: raw?.id || null,
      nombre: nombreDt || 'DT Inicial',
      nacionalidad: raw?.nacionalidad || 'Argentina',
      estrellas: clampNum(Math.round(Number(estrellasDt || 2)), 1, 5),
      estilo_preferido: ESTILOS_JUEGO[estiloDt] ? estiloDt : 'EQUILIBRADO',
      personalidad: asignarPersonalidadDtDefecto({ id: raw?.id, nombre: nombreDt || 'DT Inicial', estrellas: estrellasDt, personalidad: persDtRaw }),
      plan_cambios: dir.plan_cambios,
      rating_catalogo: raw?.rating_catalogo || null,
    };
  }
  return {
    id: null,
    nombre: 'DT Inicial',
    nacionalidad: 'Argentina',
    estrellas: club?.es_humano ? 2 : 1,
    estilo_preferido: ESTILOS_JUEGO[club?.estilo_juego] ? club.estilo_juego : 'EQUILIBRADO',
    personalidad: asignarPersonalidadDtDefecto({ id: null, nombre: 'DT Inicial', estrellas: club?.es_humano ? 2 : 1, personalidad: persDtRaw }),
    plan_cambios: dir.plan_cambios,
    rating_catalogo: null,
  };
}

async function guardarNombreDtClub(nuevoNombre) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const limpio = String(nuevoNombre || '').trim().slice(0, 42);
  if (!limpio) {
    toast('Ingresa un nombre válido para tu Director Técnico.', 'error');
    return;
  }
  const dtAct = normalizarEntrenadorClub(club);
  const nuevoEntrenador = { ...dtAct, nombre: limpio };
  await db.actualizarPorId('clubes', club.id, {
    dt_nombre: limpio,
    entrenador: nuevoEntrenador,
  });
  await abrirSala(state.sala.id);
  toast(`Nombre del DT actualizado a ${limpio}`);
}

async function cambiarPlanCambiosDt(nuevoPlan) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !PLANES_CAMBIOS_DT[nuevoPlan]) return;
  const dir = obtenerDirectivaPresidente(club);
  const nuevaDirectiva = { ...dir, plan_cambios: nuevoPlan };
  await db.actualizarPorId('clubes', club.id, {
    dt_plan_cambios: nuevoPlan,
    directiva_presidente: nuevaDirectiva,
  });
  await abrirSala(state.sala.id);
  toast(`Plan de cambios del DT: ${PLANES_CAMBIOS_DT[nuevoPlan].nombre}`);
}

async function toggleContinuidadJugador(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jug) return;

  const dir = obtenerDirectivaPresidente(club);
  const set = obtenerContinuidadClubSet(club);
  const activar = !set.has(jug.id);

  if (activar) set.add(jug.id);
  else set.delete(jug.id);

  const nuevaDirectiva = { ...dir, continuidad_ids: Array.from(set) };
  await Promise.all([
    db.actualizarPorId('jugadores', jug.id, { pedir_continuidad: activar }),
    db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDirectiva }),
  ]);
  await abrirSala(state.sala.id);
  toast(
    activar
      ? `Directiva al DT: dar continuidad a ${jug.nombre} (55'-80').`
      : `Se quitó la directiva de continuidad para ${jug.nombre}.`
  );
}

function obtenerInfoRolTactico(rolClave, pos = 'MED') {
  if (rolClave && ROLES_POR_CLAVE[rolClave]) return ROLES_POR_CLAVE[rolClave];
  const lista = ROLES_TACTICOS[pos] || ROLES_TACTICOS.MED;
  return lista[0];
}

function evaluarCompatibilidadRolJugador(jNorm, estiloKey = 'EQUILIBRADO') {
  const rol = obtenerInfoRolTactico(jNorm.rol_tactico, jNorm.posicion);
  const aptVal = Number(jNorm[rol.aptitud] ?? 72);
  const cumpleAptitud = aptVal >= rol.umbral;
  const difAptitud = aptVal - rol.umbral;
  const afinEstilo = rol.estilos.includes(estiloKey);
  const bonoEstilo = afinEstilo ? 0.36 : -0.08;
  const bonoApt = cumpleAptitud
    ? clampNum(0.18 + difAptitud * 0.025, 0.18, 0.55)
    : clampNum(difAptitud * 0.02, -0.3, 0);
  const total = bonoEstilo + bonoApt;
  return {
    rol,
    afinEstilo,
    cumpleAptitud,
    aptVal,
    score: total,
    etiqueta: total >= 0.45 ? 'Óptimo' : total >= 0.15 ? 'Compatible' : 'Desajustado',
  };
}

function obtenerCapitanClub(club, listaBase = null) {
  if (!club) return null;
  const pool = (listaBase && listaBase.length > 0
    ? listaBase
    : state.jugadores.filter((j) => j.club_id === club.id && !j.retirado)
  ).map(normalizarAtributosJugador);
  if (pool.length === 0) return null;

  const dirCapId = obtenerDirectivaPresidente(club).capitan_id;
  const explicito = pool.find((j) => j.es_capitan || (dirCapId && j.id === dirCapId));
  if (explicito) return explicito;

  // Fallback automático determinista por experiencia + jerarquía
  return pool
    .slice()
    .sort((a, b) => {
      const scoreA = (a.titular ? 15 : 0) + clampNum(a.edad - 20, 0, 14) * 1.4 + a.media * 0.4;
      const scoreB = (b.titular ? 15 : 0) + clampNum(b.edad - 20, 0, 14) * 1.4 + b.media * 0.4;
      return scoreB - scoreA;
    })[0];
}

function calcularLiderazgoCapitan(club, listaEnCancha = null) {
  const cap = obtenerCapitanClub(club, listaEnCancha);
  if (!cap) {
    return {
      capitan: null,
      enCancha: false,
      experiencia: 0,
      moralBuena: false,
      bonoColectivo: 0,
      proteccionAnimo: 0,
      reduccionRojas: 0,
      resumen: 'Sin capitán designado',
    };
  }
  const enCancha = !listaEnCancha || listaEnCancha.some((j) => j.id === cap.id || j.nombre === cap.nombre);
  const edad = Number(cap.edad || 25);
  const animo = Number(cap.animo || 3);
  const expScore = clampNum((edad - 22) / 9, 0, 1); // >=31 = 1.0, 27 = 0.55, 22 = 0
  const moralScore = animo >= 5 ? 1.0 : animo === 4 ? 0.85 : animo === 3 ? 0.5 : 0.15;
  const liderazgo = enCancha ? expScore * 0.55 + moralScore * 0.45 : expScore * 0.2;
  const esLiderPleno = enCancha && edad >= 26 && animo >= 3;

  const bonoColectivo = enCancha
    ? clampNum(Number((liderazgo * 1.75).toFixed(2)), 0.1, 1.85)
    : Number((liderazgo * 0.4).toFixed(2));
  const proteccionAnimo = enCancha ? clampNum(Number((liderazgo * 0.85).toFixed(2)), 0.1, 0.85) : 0;
  const reduccionRojas = enCancha ? clampNum(Number((liderazgo * 0.52).toFixed(2)), 0.05, 0.52) : 0;

  return {
    capitan: cap,
    enCancha,
    experiencia: edad,
    moralBuena: animo >= 4,
    esLiderPleno,
    bonoColectivo,
    proteccionAnimo,
    reduccionRojas,
    resumen:
      edad >= 27 && animo >= 4
        ? `Liderazgo pleno (+${bonoColectivo.toFixed(1)} rend. · -${Math.round(reduccionRojas * 100)}% rojas)`
        : animo <= 2
        ? 'Ánimo bajo limita su influencia en cancha'
        : edad < 25
        ? 'Capitán joven: liderazgo en desarrollo'
        : `Buen liderazgo (+${bonoColectivo.toFixed(1)} rend.)`,
  };
}

async function cambiarRolTacticoJugador(jugadorId, nuevoRol) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jug) return;
  const opciones = ROLES_TACTICOS[jug.posicion] || [];
  if (!opciones.some((o) => o.clave === nuevoRol)) return;

  const dir = obtenerDirectivaPresidente(club);
  const nuevosRoles = { ...dir.roles_jugadores, [jug.id]: nuevoRol };
  await Promise.all([
    db.actualizarPorId('jugadores', jug.id, { rol_tactico: nuevoRol }),
    db.actualizarPorId('clubes', club.id, { directiva_presidente: { ...dir, roles_jugadores: nuevosRoles } }),
  ]);
  await abrirSala(state.sala.id);
  toast(`Rol de ${jug.nombre}: ${obtenerInfoRolTactico(nuevoRol, jug.posicion).nombre}`);
}

async function designarCapitanClub(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jug) return;

  const dir = obtenerDirectivaPresidente(club);
  const plantel = state.jugadores.filter((j) => j.club_id === club.id && !j.retirado);
  const updatesJug = plantel
    .filter((j) => j.id === jug.id || j.es_capitan)
    .map((j) => ({ id: j.id, es_capitan: j.id === jug.id }));

  await Promise.all([
    updatesJug.length > 0 ? db.actualizarLote('jugadores', updatesJug) : Promise.resolve(),
    db.actualizarPorId('clubes', club.id, { directiva_presidente: { ...dir, capitan_id: jug.id } }),
  ]);
  await abrirSala(state.sala.id);
  toast(`${jug.nombre} es el nuevo Capitán de ${club.nombre}`);
}

async function renombrarJugadorClub(jugadorId, nuevoNombre) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jug) return;
  const limpio = String(nuevoNombre || '').trim().slice(0, 42);
  if (!limpio) {
    toast('Ingresa un nombre válido para el futbolista.', 'error');
    return;
  }
  if (limpio === jug.nombre) return;
  await db.actualizarPorId('jugadores', jug.id, { nombre: limpio });
  await abrirSala(state.sala.id);
  toast(`Nombre actualizado a ${limpio}`);
}

function obtenerClimaPartido(partido) {
  const key = `${partido?.id || 'p'}|${partido?.jornada || 1}`;
  const idx = Math.floor(hashTextoUnidad(key) * CLIMAS_PARTIDO.length) % CLIMAS_PARTIDO.length;
  return CLIMAS_PARTIDO[idx] || CLIMAS_PARTIDO[0];
}

function expandirRelatoEventoCliente(ev, partido, locClub, visClub, clima = null) {
  const c = clima || obtenerClimaPartido(partido);
  const seed = `${partido?.id || 'p'}|${ev?.min || 0}|${ev?.tipo || ''}|${ev?.jugador || ev?.entra || ev?.sub || ''}`;
  const pick = (arr) => arr[Math.floor(hashTextoUnidad(seed) * arr.length) % arr.length];
  const clubEv = ev?.lado === 'L' ? (locClub?.nombre || 'Local') : (visClub?.nombre || 'Visitante');
  const rivalEv = ev?.lado === 'L' ? (visClub?.nombre || 'Visitante') : (locClub?.nombre || 'Local');

  if (ev?.tipo === 'GOL') {
    const jug = esc(ev.jugador || 'Delantero');
    const asis = ev.asistencia ? esc(ev.asistencia) : null;
    if (asis) {
      return {
        titulo: `⚽ ¡GOOOL DE ${clubEv.toUpperCase()}! ${jug}`,
        texto: pick([
          `Gran triangulación que deja solo a ${jug} tras pase filtrado de ${asis}; define cruzado al rincón imposible para el arquero de ${rivalEv}.`,
          `Centro preciso de ${asis} al corazón del área y ${jug} conecta de primera para desatar la locura de ${clubEv}.`,
          `Contragolpe eléctrico conducido por ${asis}, descarga justa y ${jug} la clava junto al palo.`,
          `${asis} rompe líneas con un pase quirúrgico y ${jug} define con jerarquía ante la salida del portero.`,
        ]),
      };
    }
    return {
      titulo: `⚽ ¡GOOOL DE ${clubEv.toUpperCase()}! ${jug}`,
      texto: pick([
        `Remate potente desde la medialuna de ${jug} que se mete pegado al ángulo.`,
        `${jug} aprovecha un rebote suelto en el área de ${rivalEv} y fusila sin piedad.`,
        `Gran jugada individual de ${jug}, deja dos marcas en el camino y define al primer palo.`,
      ]),
    };
  }

  if (ev?.tipo === 'OCASION') {
    const j = esc(ev.j || 'El atacante');
    const p = esc(ev.p || 'el arquero');
    if (ev.sub === 'PALO') {
      return {
        titulo: `🥅 ¡SE SALVA ${rivalEv.toUpperCase()}!`,
        texto: pick([
          `¡Travesaño! ${j} sacó un derechazo tremendo que hizo temblar el arco de ${rivalEv}.`,
          `¡En el palo! ${j} ganó en el área tras la pelota parada y el poste le negó el grito a ${clubEv}.`,
          `Bombazo de ${j} bajo ${c.nombre.toLowerCase()}; la pelota besó el poste izquierdo y salió afuera.`,
        ]),
      };
    }
    if (ev.sub === 'ATAJADA') {
      return {
        titulo: `🧤 ¡ATAJADÓN DE ${p.toUpperCase()}!`,
        texto: pick([
          `Reflejo felino de ${p} para desviar al córner un remate a quemarropa de ${j}.`,
          `Vuelo espectacular de ${p} al ángulo superior cuando ${clubEv} ya gritaba el gol de ${j}.`,
          `Mano cambiada salvadora de ${p} ante un zurdazo venenoso de ${j} sobre el césped rápido.`,
        ]),
      };
    }
    if (ev.sub === 'CAPITAN') {
      return {
        titulo: `🫡 Voz de mando del Capitán ${j}`,
        texto: pick([
          `${j} junta a sus compañeros en mitad de cancha, ordena la presión de ${clubEv} y levanta al equipo.`,
          `El capitán ${j} arenga desde el fondo, evita que ${clubEv} baje los brazos y pide máxima concentración.`,
          `Gran cruce y liderazgo de ${j}: calma los ánimos calientes y ordena las líneas de ${clubEv}.`,
        ]),
      };
    }
    return {
      titulo: `${c.icono} Clima y ritmo del partido`,
      texto: `${c.nombre}: ${c.detalle}`,
    };
  }

  if (ev?.tipo === 'CAMBIO') {
    const entra = esc(ev.entra || '');
    const sale = esc(ev.sale || '');
    return {
      titulo: `🔄 Ajuste táctico del DT (${clubEv})`,
      texto: `Ingresa ${entra} en reemplazo de ${sale}. ${ev.motivo ? esc(ev.motivo) : 'Busca aire fresco y variantes tácticas.'}`,
    };
  }

  if (ev?.tipo === 'TARJETA') {
    const jug = esc(ev.jugador || 'Jugador');
    if (ev.tarjeta === 'ROJA') {
      return {
        titulo: `🟥 ¡EXPULSADO EN ${clubEv.toUpperCase()}!`,
        texto: `${jug} ve la tarjeta roja (${esc(ev.motivo || 'falta grave')}) y deja a ${clubEv} con un hombre menos.`,
      };
    }
    return {
      titulo: `🟨 Amonestado: ${jug}`,
      texto: pick([
        `Tarjeta amarilla para ${jug} (${clubEv}) tras cortar un avance prometedor de ${rivalEv}.`,
        `${jug} llega tarde al cruce sobre el sector medio y el árbitro le muestra la amarilla.`,
      ]),
    };
  }

  return {
    titulo: `🚑 Alarma médica en ${clubEv}`,
    texto: `${esc(ev?.jugador || 'Jugador')} siente una molestia (${esc(ev?.motivo || 'lesión')}) y debe dejar el campo.`,
  };
}

// ============================================================================
// PRESUPUESTO DISPONIBLE, PRÉSTAMOS, COPROPIEDAD, VACACIONES Y MODO EN VIVO
// ============================================================================
function obtenerNegociacionesAvanzadasSala(sala = state.sala) {
  const raw = sala?.config_competiciones?.negociaciones_avanzadas;
  return raw && typeof raw === 'object' ? raw : {};
}

function obtenerNegociacionAvanzadaOferta(ofertaId, sala = state.sala) {
  if (!ofertaId) return null;
  const map = obtenerNegociacionesAvanzadasSala(sala);
  return map[ofertaId] || null;
}

function obtenerPrestamosActivosSala(sala = state.sala) {
  const raw = sala?.config_competiciones?.prestamos_activos;
  return Array.isArray(raw) ? raw.filter((p) => p && !p.ejecutado) : [];
}

function obtenerPrestamoActivoJugador(jugadorId, sala = state.sala) {
  if (!jugadorId) return null;
  return obtenerPrestamosActivosSala(sala).find((p) => p.jugador_id === jugadorId) || null;
}

function obtenerCopropiedadesSala(sala = state.sala) {
  const raw = sala?.config_competiciones?.copropiedades;
  return raw && typeof raw === 'object' ? raw : {};
}

function obtenerCopropiedadJugador(jugadorId, sala = state.sala) {
  if (!jugadorId) return null;
  return obtenerCopropiedadesSala(sala)[jugadorId] || null;
}

function calcularPresupuestoComprometido(clubId, { excluirOfertaId = null, ofertas = state.ofertas, sala = state.sala } = {}) {
  if (!clubId) return 0;
  const negMap = obtenerNegociacionesAvanzadasSala(sala);
  let total = 0;
  for (const o of ofertas || []) {
    if (!o || o.id === excluirOfertaId) continue;
    if (o.club_ofertante_id !== clubId) continue;
    if (!['PENDIENTE', 'CONTRAOFERTA', 'ACEPTADA'].includes(o.estado)) continue;
    const extra = negMap[o.id];
    if (extra?.subtipo === 'PRESTAMO') {
      total += extra.es_cesion_saliente ? 0 : Math.max(0, Number(extra.cargo_prestamo || o.monto_oferta || 0));
    } else if (extra?.subtipo === 'COPROPIEDAD' && extra.es_venta_pct) {
      total += 0;
    } else {
      total += Math.max(0, Number(o.contraoferta_monto || o.monto_oferta || 0));
    }
  }
  return Math.round(total);
}

function calcularPresupuestoDisponible(club, opts = {}) {
  if (!club) return 0;
  const comprometido = calcularPresupuestoComprometido(club.id, opts);
  return Math.round(Number(club.presupuesto || 0) - comprometido);
}

async function repartirPagoConCopropiedad({
  jugadorId,
  jugadorNombre = 'Jugador',
  clubVendedorId,
  clubCompradorId = null,
  montoTotal,
  concepto = '',
  temporada = state.sala?.temporada_actual || 1,
  salaId = state.sala?.id,
  clubMap = null,
} = {}) {
  const monto = Math.max(0, Math.round(Number(montoTotal || 0)));
  if (!jugadorId || !clubVendedorId || monto <= 0) {
    return { montoVendedor: monto, montoSocio: 0, copropiedad: null, limpioCopropiedad: false };
  }
  const cop = obtenerCopropiedadJugador(jugadorId);
  if (!cop || !cop.socio_id || cop.socio_id === clubVendedorId) {
    return { montoVendedor: monto, montoSocio: 0, copropiedad: null, limpioCopropiedad: false };
  }

  const socioClub = clubMap ? clubMap.get(cop.socio_id) : state.clubes.find((c) => c.id === cop.socio_id);
  if (!socioClub) {
    return { montoVendedor: monto, montoSocio: 0, copropiedad: null, limpioCopropiedad: false };
  }

  // Si el propio socio compra el resto, paga al club federativo el 100% del monto acordado por su parte
  if (clubCompradorId && clubCompradorId === socioClub.id) {
    if (salaId) {
      await guardarConfigCompeticionesSala(salaId, (cfg) => {
        const cops = { ...(cfg.copropiedades || {}) };
        delete cops[jugadorId];
        cfg.copropiedades = cops;
        return cfg;
      });
    }
    return { montoVendedor: monto, montoSocio: 0, copropiedad: cop, limpioCopropiedad: true };
  }

  const pctSocio = clampNum(Number(cop.pct_socio || 50), 1, 99);
  const montoSocio = Math.round((monto * pctSocio) / 100);
  const montoVendedor = Math.max(0, monto - montoSocio);

  if (montoSocio > 0) {
    await db.actualizarPorId('clubes', socioClub.id, {
      presupuesto: (socioClub.presupuesto || 0) + montoSocio,
    });
    if (salaId) {
      await db.insertar(
        'movimientos_financieros',
        crearMovimiento(
          salaId,
          socioClub.id,
          temporada,
          'VENTA_COPROPIEDAD',
          `Copropiedad (${pctSocio}%) por pase de ${jugadorNombre}${concepto ? ` · ${concepto}` : ''}`,
          montoSocio
        )
      );
      await publicarNoticiaChat(
        salaId,
        socioClub,
        'Mercado Oficial',
        `🤝 COPROPIEDAD LIQUIDADA: ${socioClub.nombre} cobró ${formatoDinero(montoSocio)} (${pctSocio}%) por la transferencia de ${jugadorNombre}.`,
        'NEGOCIACION'
      );
    }
  }
  if (salaId) {
    await guardarConfigCompeticionesSala(salaId, (cfg) => {
      const cops = { ...(cfg.copropiedades || {}) };
      delete cops[jugadorId];
      cfg.copropiedades = cops;
      return cfg;
    });
  }
  return { montoVendedor, montoSocio, copropiedad: cop, limpioCopropiedad: true };
}

async function ejecutarPrestamoEntreClubes({
  jugadorId,
  clubCedenteId,
  clubReceptorId,
  esCatalogo = false,
  catJug = null,
  catClub = null,
  pctSueldoReceptor = 50,
  opcionCompraMonto = 0,
  cargoPrestamo = 0,
  nombreDeseado = '',
} = {}) {
  if (!state.sala) return false;
  const receptor = state.clubes.find((c) => c.id === clubReceptorId);
  const cedente = clubCedenteId ? state.clubes.find((c) => c.id === clubCedenteId) : null;
  if (!receptor) return false;

  const cargo = Math.max(0, Math.round(Number(cargoPrestamo || 0)));
  const opcion = Math.max(0, Math.round(Number(opcionCompraMonto || 0)));
  const pctRec = clampNum(Math.round(Number(pctSueldoReceptor || 50)), 0, 100);
  if (calcularPresupuestoDisponible(receptor) < cargo) {
    toast('Presupuesto disponible insuficiente para abonar el cargo del préstamo.', 'error');
    return false;
  }

  let jugFinalId = jugadorId;
  let jugNombreFinal = String(nombreDeseado || '').trim();
  const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === receptor.id && !p.retirado).map((p) => p.dorsal));
  let dorsalLibre = 1;
  while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;

  if (esCatalogo && catJug && catClub) {
    jugNombreFinal = jugNombreFinal || catJug.nombre;
    const valorBase = catJug.valor || calcularValorJugador(catJug.media, catJug.edad);
    const sal = calcularSalarioEsperado(catJug.media, catJug.edad);
    const sec = generarAtributosSecundarios({ nombre: jugNombreFinal, posicion: catJug.posicion, media: catJug.media, dorsal: dorsalLibre });
    jugFinalId = uuid();
    await db.insertar('jugadores', {
      id: jugFinalId,
      sala_id: state.sala.id,
      club_id: receptor.id,
      nombre: jugNombreFinal,
      posicion: catJug.posicion,
      edad: catJug.edad,
      media: catJug.media,
      potencial: catJug.potencial || catJug.media,
      valor: valorBase,
      dorsal: dorsalLibre,
      titular: false,
      en_mercado: false,
      es_canterano: false,
      retirado: false,
      pedir_continuidad: false,
      velocidad: catJug.velocidad ?? sec.velocidad,
      altura: catJug.altura ?? sec.altura,
      tecnica: catJug.tecnica ?? sec.tecnica,
      forma: 4,
      animo: 4,
      salario: sal,
      anios_contrato: 1,
      minutos_temporada: 0,
      clausula_rescision: Math.max(opcion || calcularClausulaDefecto(valorBase, catJug.media), 150000),
      personalidad: catJug.personalidad || asignarPersonalidadDefecto({ id: jugFinalId, nombre: jugNombreFinal, edad: catJug.edad }),
      max_ranuras_virtud: calcularMaxRanurasVirtud({ id: jugFinalId, nombre: jugNombreFinal, media: catJug.media, potencial: catJug.potencial }),
      virtudes: Array.isArray(catJug.virtudes) ? catJug.virtudes : [],
    });
    await registrarCambioCatalogoSala({ agregarFichadoId: catJug.id });
  } else {
    const jug = state.jugadores.find((j) => j.id === jugadorId);
    if (!jug || !cedente || jug.club_id !== cedente.id) {
      toast('El futbolista ya no pertenece al club cedente.', 'error');
      return false;
    }
    const plantillaCed = state.jugadores.filter((p) => p.club_id === cedente.id && !p.retirado);
    if (plantillaCed.length <= 11) {
      toast(`${cedente.nombre} debe conservar al menos 11 jugadores.`, 'error');
      return false;
    }
    jugNombreFinal = jugNombreFinal || jug.nombre;
    await db.actualizarPorId('jugadores', jug.id, {
      club_id: receptor.id,
      nombre: jugNombreFinal,
      titular: false,
      en_mercado: false,
      pedir_continuidad: false,
      dorsal: dorsalLibre,
      forma: 4,
      animo: 4,
      minutos_temporada: 0,
    });
  }

  const updatesClubes = [];
  const movs = [];
  if (cargo > 0) {
    updatesClubes.push({ id: receptor.id, presupuesto: receptor.presupuesto - cargo });
    movs.push(
      crearMovimiento(
        state.sala.id,
        receptor.id,
        state.sala.temporada_actual,
        'PRESTAMO_CARGO',
        `Préstamo de ${jugNombreFinal} (${pctRec}% sueldo${opcion > 0 ? ` · Opción ${formatoDinero(opcion)}` : ''})`,
        -cargo
      )
    );
    if (cedente) {
      updatesClubes.push({ id: cedente.id, presupuesto: (cedente.presupuesto || 0) + cargo });
      if (cedente.es_humano || cedente.id === state.miClubId) {
        movs.push(
          crearMovimiento(
            state.sala.id,
            cedente.id,
            state.sala.temporada_actual,
            'PRESTAMO_INGRESO',
            `Cesión de ${jugNombreFinal} a ${receptor.nombre}`,
            cargo
          )
        );
      }
    }
  }
  if (updatesClubes.length > 0) await db.actualizarLote('clubes', updatesClubes);
  if (movs.length > 0) await db.insertar('movimientos_financieros', movs);

  const nuevoPrestamo = {
    id: uuid(),
    jugador_id: jugFinalId,
    jugador_nombre: jugNombreFinal,
    club_cedente_id: cedente?.id || null,
    club_receptor_id: receptor.id,
    es_catalogo: Boolean(esCatalogo),
    cat_club_codigo: catClub?.codigo || null,
    cat_jugador_id: catJug?.id || null,
    pct_sueldo_receptor: pctRec,
    opcion_compra_monto: opcion,
    cargo_prestamo: cargo,
    temporada_fin: Number(state.sala.temporada_actual || 1),
    ejecutado: false,
  };

  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    const prev = Array.isArray(cfg.prestamos_activos) ? cfg.prestamos_activos.filter((p) => p.jugador_id !== jugFinalId) : [];
    cfg.prestamos_activos = [...prev, nuevoPrestamo];
    return cfg;
  });

  const origenNombre = esCatalogo ? catClub?.nombre || 'Exterior' : cedente?.nombre || 'Club';
  await publicarNoticiaChat(
    state.sala.id,
    receptor,
    'Mercado Oficial',
    `📋 PRÉSTAMO ACORDADO: ${jugNombreFinal} pasa de ${origenNombre} a ${receptor.nombre} por 1 temp. (Sueldo ${pctRec}% receptor${opcion > 0 ? ` · Opción compra ${formatoDinero(opcion)}` : ''}).`,
    'NEGOCIACION'
  );
  return true;
}

async function ejecutarOpcionCompraPrestamo(prestamoId, recargar = true) {
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const prest = obtenerPrestamosActivosSala().find((p) => p.id === prestamoId);
  if (!miClub || !prest || prest.club_receptor_id !== miClub.id) return false;

  const jug = state.jugadores.find((j) => j.id === prest.jugador_id && j.club_id === miClub.id && !j.retirado);
  if (!jug) {
    toast('El jugador ya no forma parte de tu plantilla.', 'error');
    return false;
  }
  const monto = Math.max(50000, Number(prest.opcion_compra_monto || 0));
  if (monto <= 0) {
    toast('Este préstamo no tiene opción de compra fijada.', 'error');
    return false;
  }
  if (calcularPresupuestoDisponible(miClub) < monto) {
    toast(`Presupuesto disponible insuficiente: necesitas ${formatoDinero(monto)}.`, 'error');
    return false;
  }

  const cedente = prest.club_cedente_id ? state.clubes.find((c) => c.id === prest.club_cedente_id) : null;
  const updatesClubes = [{ id: miClub.id, presupuesto: miClub.presupuesto - monto }];
  const movs = [
    crearMovimiento(
      state.sala.id,
      miClub.id,
      state.sala.temporada_actual,
      'OPCION_COMPRA',
      `Opción de compra ejecutada por ${jug.nombre}`,
      -monto
    ),
  ];

  if (cedente) {
    const rep = await repartirPagoConCopropiedad({
      jugadorId: jug.id,
      jugadorNombre: jug.nombre,
      clubVendedorId: cedente.id,
      clubCompradorId: miClub.id,
      montoTotal: monto,
      concepto: `Opción compra ${miClub.nombre}`,
    });
    if (rep.montoVendedor > 0) {
      updatesClubes.push({ id: cedente.id, presupuesto: (cedente.presupuesto || 0) + rep.montoVendedor });
      if (cedente.es_humano || cedente.id === state.miClubId) {
        movs.push(
          crearMovimiento(
            state.sala.id,
            cedente.id,
            state.sala.temporada_actual,
            'VENTA',
            `Opción de compra cobrada por ${jug.nombre} (${miClub.nombre})`,
            rep.montoVendedor
          )
        );
      }
    }
  }

  await db.actualizarLote('clubes', updatesClubes);
  await db.actualizarPorId('jugadores', jug.id, {
    anios_contrato: 3,
    clausula_rescision: Math.max(calcularClausulaDefecto(jug.valor, jug.media), Math.round((monto * 1.5) / 50000) * 50000),
  });
  await db.insertar('movimientos_financieros', movs);
  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    cfg.prestamos_activos = (cfg.prestamos_activos || []).filter((p) => p.id !== prest.id);
    return cfg;
  });
  await persistirHitoClub(miClub.id, 'COMPRA', {
    jugador: jug.nombre,
    monto,
    origen: cedente?.nombre || 'Préstamo',
    temporada: state.sala.temporada_actual,
  });
  await publicarNoticiaChat(
    state.sala.id,
    miClub,
    'Mercado Oficial',
    `✅ OPCIÓN DE COMPRA EJECUTADA: ${miClub.nombre} adquirió en definitiva a ${jug.nombre} por ${formatoDinero(monto)}.`,
    'NEGOCIACION'
  );
  if (recargar) {
    await abrirSala(state.sala.id);
  }
  toast(`¡${jug.nombre} comprado definitivamente por ${formatoDinero(monto)}!`);
  return true;
}

function abrirModalPrestamoJugador(jugadorOrId, { catClub = null, esCatalogo = false, modo = 'PEDIR' } = {}) {
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const raw = typeof jugadorOrId === 'string' && !esCatalogo ? state.jugadores.find((x) => x.id === jugadorOrId) : jugadorOrId;
  if (!miClub || !raw || !state.sala) return;

  const jug = normalizarAtributosJugador(raw);
  if (!esCatalogo && obtenerPrestamoActivoJugador(jug.id)) {
    toast('Este jugador ya se encuentra en medio de un préstamo activo.', 'error');
    return;
  }

  const esCederMio = modo === 'CEDER';
  const clubOrigen = esCatalogo ? catClub : jug.club_id ? state.clubes.find((c) => c.id === jug.club_id) : null;
  if (!esCederMio) {
    if (!clubOrigen || (!esCatalogo && clubOrigen.id === miClub.id)) return;
    if (!esCatalogo) {
      const plantillaOrig = state.jugadores.filter((p) => p.club_id === clubOrigen.id && !p.retirado);
      if (plantillaOrig.length <= 11) {
        toast(`${clubOrigen.nombre} está en el mínimo de 11 futbolistas y no puede ceder jugadores.`, 'error');
        return;
      }
    }
    const repEval = evaluarReputacionFichaje(miClub, jug, {
      clubOrigen: esCatalogo ? null : clubOrigen,
      catClub: esCatalogo ? catClub : null,
    });
    if (!repEval.aceptado) {
      toast(repEval.motivo, 'error');
      return;
    }
  } else {
    const miPlantilla = state.jugadores.filter((p) => p.club_id === miClub.id && !p.retirado);
    if (jug.club_id !== miClub.id || miPlantilla.length <= 11) {
      toast('Debes conservar al menos 11 futbolistas en tu plantilla.', 'error');
      return;
    }
  }

  const clubesDestino = esCederMio
    ? state.clubes
        .filter((c) => c.id !== miClub.id && (c.pais === 'Argentina' || c.es_humano))
        .sort((a, b) => Number(b.es_humano) - Number(a.es_humano) || a.nombre.localeCompare(b.nombre))
    : [];
  const valorBase = jug.valor || calcularValorJugador(jug.media, jug.edad);
  const opcionSugerida = Math.max(150000, Math.round((valorBase * 1.15) / 50000) * 50000);
  const disponible = calcularPresupuestoDisponible(miClub);

  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p class="text-xs font-semibold text-sky-400">${esCederMio ? 'Ceder Futbolista (1 Temporada)' : `Solicitar Préstamo · ${esc(clubOrigen?.nombre || '')}`}</p>
          <h3 class="font-display text-2xl font-bold text-white">${esCederMio ? 'Ofrecer a Préstamo' : 'Negociar Préstamo con Opción'}</h3>
        </div>
        <button id="cerrar-modal-prestamo" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between gap-3">
        <div>
          <p class="font-semibold text-white">${esc(jug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad}a · ${jug.media} MED · Sueldo ${formatoDinero(jug.salario)}/f</p>
        </div>
        <div class="text-right tabular-nums shrink-0">
          <p class="text-[11px] text-slate-400">Valor</p>
          <p class="font-mono text-sm font-bold text-emerald-400">${formatoDinero(valorBase)}</p>
        </div>
      </div>

      ${
        esCederMio
          ? `<div>
              <label for="sel-prest-destino" class="block text-xs font-semibold text-slate-300 mb-1.5">Club Destino de la Cesión</label>
              <select id="sel-prest-destino" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
                ${clubesDestino
                  .map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)} (${c.es_humano ? 'Humano' : 'CPU'})</option>`)
                  .join('')}
              </select>
            </div>`
          : ''
      }

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="sel-prest-sueldo" class="block text-xs font-semibold text-slate-300 mb-1.5">Reparto de Sueldo (Paga Receptor)</label>
          <select id="sel-prest-sueldo" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="25">25% Receptor / 75% Cedente</option>
            <option value="50" selected>50% Receptor / 50% Cedente</option>
            <option value="75">75% Receptor / 25% Cedente</option>
            <option value="100">100% Receptor / 0% Cedente</option>
          </select>
        </div>
        <div>
          <div class="flex justify-between text-xs mb-1.5 tabular-nums">
            <label for="inp-prest-cargo" class="font-semibold text-slate-300">Cargo del Préstamo ($)</label>
            ${!esCederMio ? `<span class="text-slate-400">Disp: <strong class="text-emerald-400">${formatoDinero(disponible)}</strong></span>` : ''}
          </div>
          <input id="inp-prest-cargo" type="number" step="50000" min="0" value="0" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
        </div>
      </div>

      <div>
        <div class="flex justify-between text-xs mb-1.5 tabular-nums">
          <label for="inp-prest-opcion" class="font-semibold text-slate-300">Opción de Compra Preferencial ($ · 0 = sin opción)</label>
          <span class="text-slate-400">Sugerido: ${formatoDinero(opcionSugerida)}</span>
        </div>
        <input id="inp-prest-opcion" type="number" step="50000" min="0" value="${opcionSugerida}" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
      </div>

      <div id="prest-prob-meter">
        ${renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({
            tipo: 'PRESTAMO',
            jug,
            clubOrigen,
            miClub,
            monto: 0,
            pctSueldo: 50,
            opcionCompra: opcionSugerida,
            esCeder: esCederMio,
          })
        )}
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancel-prestamo" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-confirm-prestamo" class="flex-1 min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold">
          ${esCederMio ? 'Enviar Propuesta de Cesión' : clubOrigen?.es_humano ? 'Enviar Propuesta al Presidente' : 'Solicitar Préstamo'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-prestamo').onclick = cerrarModal;
  document.getElementById('btn-cancel-prestamo').onclick = cerrarModal;

  const actualizarMedidorPrestamo = () => {
    const meter = document.getElementById('prest-prob-meter');
    if (!meter) return;
    const pctS = clampNum(Number(document.getElementById('sel-prest-sueldo')?.value || 50), 0, 100);
    const cg = Math.max(0, Number(document.getElementById('inp-prest-cargo')?.value || 0));
    const opc = Math.max(0, Number(document.getElementById('inp-prest-opcion')?.value || 0));
    meter.innerHTML = renderHtmlMedidorProbabilidad(
      calcularProbabilidadAcuerdo({
        tipo: 'PRESTAMO',
        jug,
        clubOrigen,
        miClub,
        monto: cg,
        pctSueldo: pctS,
        opcionCompra: opc,
        esCeder: esCederMio,
      })
    );
  };
  document.getElementById('sel-prest-sueldo').onchange = actualizarMedidorPrestamo;
  document.getElementById('inp-prest-cargo').oninput = actualizarMedidorPrestamo;
  document.getElementById('inp-prest-opcion').oninput = actualizarMedidorPrestamo;

  document.getElementById('btn-confirm-prestamo').onclick = async () => {
    const btn = document.getElementById('btn-confirm-prestamo');
    btn.disabled = true;
    const pctRec = clampNum(Number(document.getElementById('sel-prest-sueldo').value || 50), 0, 100);
    const cargo = Math.max(0, Math.round(Number(document.getElementById('inp-prest-cargo').value || 0)));
    const opcion = Math.max(0, Math.round(Number(document.getElementById('inp-prest-opcion').value || 0)));
    const jornadaActual = Number(state.sala?.jornada_actual || 1);

    if (esCederMio) {
      const destId = document.getElementById('sel-prest-destino')?.value;
      const destClub = state.clubes.find((c) => c.id === destId);
      if (!destClub) {
        btn.disabled = false;
        return;
      }
      if (destClub.es_humano) {
        const ofertaId = uuid();
        await db.insertar('ofertas_mercado', {
          id: ofertaId,
          sala_id: state.sala.id,
          jugador_id: jug.id,
          codigo_externo_jugador: null,
          tipo_objetivo: 'HUMANO',
          club_origen_id: destClub.id,
          club_ofertante_id: miClub.id,
          ultimo_emisor_club_id: miClub.id,
          monto_oferta: cargo,
          salario_ofrecido: Math.round((jug.salario * pctRec) / 100),
          contraoferta_monto: null,
          nombre_deseado: jug.nombre,
          anios_contrato: 1,
          estado: 'PENDIENTE',
          jornada_creada: jornadaActual,
          jornada_expira: jornadaActual + 2,
          mensaje: `Ofrece préstamo: sueldo ${pctRec}% · opción ${formatoDinero(opcion)}`,
          created_at: new Date().toISOString(),
        });
        await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
          cfg.negociaciones_avanzadas = {
            ...(cfg.negociaciones_avanzadas || {}),
            [ofertaId]: {
              subtipo: 'PRESTAMO',
              es_cesion_saliente: true,
              club_cedente_id: miClub.id,
              club_receptor_id: destClub.id,
              pct_sueldo_receptor: pctRec,
              opcion_compra_monto: opcion,
              cargo_prestamo: cargo,
            },
          };
          return cfg;
        });
        cerrarModal();
        state.mercadoSubtab = 'negociaciones';
        await abrirSala(state.sala.id);
        toast(`Propuesta de cesión enviada a ${destClub.nombre}.`);
        return;
      }
      // CPU acepta cesión si paga <= 75% sueldo (o cargo accesible) y tiene caja
      if (pctRec > 75 || (destClub.presupuesto || 0) < cargo) {
        toast(`${destClub.nombre} rechazó la cesión (pide <= 75% del sueldo o menor cargo).`, 'error');
        btn.disabled = false;
        return;
      }
      const ok = await ejecutarPrestamoEntreClubes({
        jugadorId: jug.id,
        clubCedenteId: miClub.id,
        clubReceptorId: destClub.id,
        pctSueldoReceptor: pctRec,
        opcionCompraMonto: opcion,
        cargoPrestamo: cargo,
      });
      cerrarModal();
      if (ok) {
        await abrirSala(state.sala.id);
        toast(`¡${jug.nombre} cedido a préstamo a ${destClub.nombre}!`);
      }
      return;
    }

    if (cargo > disponible) {
      toast(`Presupuesto disponible insuficiente (Disp: ${formatoDinero(disponible)}).`, 'error');
      btn.disabled = false;
      return;
    }

    if (!esCatalogo && clubOrigen.es_humano) {
      const ofertaId = uuid();
      await db.insertar('ofertas_mercado', {
        id: ofertaId,
        sala_id: state.sala.id,
        jugador_id: jug.id,
        codigo_externo_jugador: null,
        tipo_objetivo: 'HUMANO',
        club_origen_id: clubOrigen.id,
        club_ofertante_id: miClub.id,
        ultimo_emisor_club_id: miClub.id,
        monto_oferta: cargo,
        salario_ofrecido: Math.round((jug.salario * pctRec) / 100),
        contraoferta_monto: null,
        nombre_deseado: jug.nombre,
        anios_contrato: 1,
        estado: 'PENDIENTE',
        jornada_creada: jornadaActual,
        jornada_expira: jornadaActual + 2,
        mensaje: `Pedido de préstamo: ${pctRec}% sueldo · opción ${formatoDinero(opcion)}`,
        created_at: new Date().toISOString(),
      });
      await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
        cfg.negociaciones_avanzadas = {
          ...(cfg.negociaciones_avanzadas || {}),
          [ofertaId]: {
            subtipo: 'PRESTAMO',
            es_cesion_saliente: false,
            club_cedente_id: clubOrigen.id,
            club_receptor_id: miClub.id,
            pct_sueldo_receptor: pctRec,
            opcion_compra_monto: opcion,
            cargo_prestamo: cargo,
          },
        };
        return cfg;
      });
      cerrarModal();
      state.mercadoSubtab = 'negociaciones';
      await abrirSala(state.sala.id);
      toast(`Pedido de préstamo enviado a ${clubOrigen.nombre}.`);
      return;
    }

    // CPU o Catálogo
    const minOpcion = Math.round(valorBase * 1.05);
    if (pctRec < 50 || (opcion > 0 && opcion < minOpcion && cargo < Math.round(valorBase * 0.15))) {
      toast(`${clubOrigen.nombre} exige al menos 50% del sueldo a tu cargo y opción >= ${formatoDinero(minOpcion)}.`, 'error');
      btn.disabled = false;
      return;
    }

    const ok = await ejecutarPrestamoEntreClubes({
      jugadorId: jug.id,
      clubCedenteId: esCatalogo ? null : clubOrigen.id,
      clubReceptorId: miClub.id,
      esCatalogo,
      catJug: esCatalogo ? jug : null,
      catClub: esCatalogo ? catClub : null,
      pctSueldoReceptor: pctRec,
      opcionCompraMonto: opcion,
      cargoPrestamo: cargo,
    });
    cerrarModal();
    if (ok) {
      await abrirSala(state.sala.id);
      toast(`¡Préstamo cerrado! ${jug.nombre} se suma por 1 temporada.`);
    }
  };
}

async function ejecutarCompraVentaCopropiedad({
  jugadorId,
  clubFederativoId,
  clubSocioId,
  pctComprado,
  precio,
  esVentaPct = false,
} = {}) {
  const jug = state.jugadores.find((j) => j.id === jugadorId && !j.retirado);
  const clubFed = state.clubes.find((c) => c.id === clubFederativoId);
  const clubSoc = state.clubes.find((c) => c.id === clubSocioId);
  if (!jug || !clubFed || !clubSoc || clubFed.id === clubSoc.id) return false;

  const monto = Math.max(50000, Math.round(Number(precio || 0)));
  const comprador = esVentaPct ? clubSoc : clubSoc;
  const vendedor = clubFed;

  const actualCop = obtenerCopropiedadJugador(jug.id);
  const pct = clampNum(Math.round(Number(pctComprado || 50)), 10, 80);

  let nuevoPctFed = actualCop ? Number(actualCop.pct_federativo || 50) : 100;
  let nuevoPctSoc = actualCop ? Number(actualCop.pct_socio || 0) : 0;
  let ganadorFederativoId = clubFed.id;
  let socioFinalId = clubSoc.id;
  let consolidado = false;

  if (actualCop && actualCop.socio_id === clubSoc.id) {
    // Socio existente compra porcentaje adicional del club federativo
    nuevoPctSoc = clampNum(nuevoPctSoc + pct, 1, 100);
    nuevoPctFed = Math.max(0, 100 - nuevoPctSoc);
    if (nuevoPctSoc >= 100) {
      consolidado = true;
      ganadorFederativoId = clubSoc.id;
    } else if (nuevoPctSoc > nuevoPctFed) {
      ganadorFederativoId = clubSoc.id;
      socioFinalId = clubFed.id;
      const tmp = nuevoPctFed;
      nuevoPctFed = nuevoPctSoc;
      nuevoPctSoc = tmp;
    }
  } else if (actualCop && actualCop.club_federativo_id === clubSoc.id) {
    // Club federativo recompra la parte del socio
    nuevoPctFed = clampNum(nuevoPctFed + pct, 1, 100);
    nuevoPctSoc = Math.max(0, 100 - nuevoPctFed);
    if (nuevoPctSoc <= 0) consolidado = true;
  } else {
    // Nueva copropiedad entre clubFed (100%) y clubSoc (0%)
    nuevoPctSoc = pct;
    nuevoPctFed = 100 - pct;
    if (nuevoPctSoc > nuevoPctFed) {
      ganadorFederativoId = clubSoc.id;
      socioFinalId = clubFed.id;
      nuevoPctFed = pct;
      nuevoPctSoc = 100 - pct;
    }
  }

  const realComprador = actualCop && actualCop.club_federativo_id === clubSoc.id ? clubSoc : clubSoc;
  const realVendedor = actualCop && actualCop.club_federativo_id === clubSoc.id ? state.clubes.find((c) => c.id === actualCop.socio_id) : clubFed;
  if (!realComprador || !realVendedor) return false;
  if (calcularPresupuestoDisponible(realComprador) < monto) {
    toast(`${realComprador.nombre} no tiene presupuesto disponible para esta operación.`, 'error');
    return false;
  }

  await db.actualizarLote('clubes', [
    { id: realComprador.id, presupuesto: (realComprador.presupuesto || 0) - monto },
    { id: realVendedor.id, presupuesto: (realVendedor.presupuesto || 0) + monto },
  ]);

  const movs = [
    crearMovimiento(state.sala.id, realComprador.id, state.sala.temporada_actual, 'COPROPIEDAD', `Compra ${pct}% pase de ${jug.nombre}`, -monto),
    crearMovimiento(state.sala.id, realVendedor.id, state.sala.temporada_actual, 'VENTA_COPROPIEDAD', `Venta ${pct}% pase de ${jug.nombre}`, monto),
  ];
  await db.insertar('movimientos_financieros', movs);

  if (jug.club_id !== ganadorFederativoId) {
    const usados = new Set(state.jugadores.filter((p) => p.club_id === ganadorFederativoId && !p.retirado).map((p) => p.dorsal));
    let d = Math.max(1, Number(jug.dorsal || 10));
    while (usados.has(d)) d++;
    await db.actualizarPorId('jugadores', jug.id, {
      club_id: ganadorFederativoId,
      titular: false,
      pedir_continuidad: false,
      dorsal: d,
    });
  }

  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    const cops = { ...(cfg.copropiedades || {}) };
    if (consolidado) {
      delete cops[jug.id];
    } else {
      cops[jug.id] = {
        jugador_id: jug.id,
        jugador_nombre: jug.nombre,
        club_federativo_id: ganadorFederativoId,
        socio_id: socioFinalId,
        pct_federativo: nuevoPctFed,
        pct_socio: nuevoPctSoc,
      };
    }
    cfg.copropiedades = cops;
    return cfg;
  });

  const fedClubName = state.clubes.find((c) => c.id === ganadorFederativoId)?.nombre || 'Club';
  await publicarNoticiaChat(
    state.sala.id,
    realComprador,
    'Mercado Oficial',
    consolidado
      ? `🤝 COPROPIEDAD CONSOLIDADA: ${realComprador.nombre} adquirió el resto del pase de ${jug.nombre} por ${formatoDinero(monto)}.`
      : `🤝 COPROPIEDAD (${nuevoPctFed}% / ${nuevoPctSoc}%): ${realComprador.nombre} compró el ${pct}% de ${jug.nombre} por ${formatoDinero(monto)}. Derechos federativos: ${fedClubName}.`,
    'NEGOCIACION'
  );
  return true;
}

function abrirModalCopropiedadJugador(jugadorId, { modo = 'COMPRAR_PCT' } = {}) {
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId && !j.retirado);
  if (!miClub || !jugRaw || !jugRaw.club_id || !state.sala) return;
  if (obtenerPrestamoActivoJugador(jugRaw.id)) {
    toast('No se puede negociar copropiedad mientras el jugador está a préstamo.', 'error');
    return;
  }

  const jug = normalizarAtributosJugador(jugRaw);
  const valorBase = jug.valor || calcularValorJugador(jug.media, jug.edad);
  const copAct = obtenerCopropiedadJugador(jug.id);
  const clubFed = state.clubes.find((c) => c.id === (copAct?.club_federativo_id || jug.club_id));
  if (!clubFed) return;

  const esVenderPct = modo === 'VENDER_PCT';
  const soySocioComprandoResto = Boolean(copAct && copAct.socio_id === miClub.id);
  const soyFedComprandoSocio = Boolean(copAct && copAct.club_federativo_id === miClub.id);
  const maxPct = soySocioComprandoResto
    ? Number(copAct.pct_federativo || 50)
    : soyFedComprandoSocio
    ? Number(copAct.pct_socio || 50)
    : esVenderPct
    ? 50
    : 80;
  const defaultPct = soySocioComprandoResto || soyFedComprandoSocio ? maxPct : 50;

  const sociosDisponibles = esVenderPct
    ? state.clubes
        .filter((c) => c.id !== miClub.id && (c.pais === 'Argentina' || c.es_humano))
        .sort((a, b) => Number(b.es_humano) - Number(a.es_humano) || a.nombre.localeCompare(b.nombre))
    : [];
  const disponible = calcularPresupuestoDisponible(miClub);

  const calcSugerido = (pctVal) => Math.max(100000, Math.round(((valorBase * (pctVal / 100)) * 1.05) / 50000) * 50000);

  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p class="text-xs font-semibold text-amber-400">Copropiedad de Derechos Económicos</p>
          <h3 class="font-display text-2xl font-bold text-white">
            ${esVenderPct ? 'Vender % del Pase' : soyFedComprandoSocio ? 'Recomprar % del Socio' : 'Ofertar Copropiedad (%)'}
          </h3>
        </div>
        <button id="cerrar-modal-cop" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between gap-3">
        <div>
          <p class="font-semibold text-white">${esc(jug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.media} MED · Valor 100%: ${formatoDinero(valorBase)}</p>
        </div>
        <div class="text-right tabular-nums shrink-0">
          <p class="text-[11px] text-slate-400">Club Federativo</p>
          <p class="text-xs font-bold text-white">${esc(clubFed.nombre)}</p>
        </div>
      </div>

      <p class="text-xs text-slate-300 p-3 rounded-xl bg-canvas border border-white/10">
        El club con mayor porcentaje (o el federativo en caso de empate 50/50) retiene al futbolista en su plantel. En toda venta o cláusula futura el ingreso se repartirá automáticamente según los porcentajes.
      </p>

      ${
        esVenderPct
          ? `<div>
              <label for="sel-cop-socio" class="block text-xs font-semibold text-slate-300 mb-1.5">Club Comprador del Porcentaje</label>
              <select id="sel-cop-socio" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
                ${sociosDisponibles.map((c) => `<option value="${esc(c.id)}">${esc(c.nombre)} (${c.es_humano ? 'Humano' : 'CPU'})</option>`).join('')}
              </select>
            </div>`
          : ''
      }

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="inp-cop-pct" class="block text-xs font-semibold text-slate-300 mb-1.5">Porcentaje (% · máx ${maxPct}%)</label>
          <input id="inp-cop-pct" type="number" min="10" max="${maxPct}" step="5" value="${defaultPct}" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
        </div>
        <div>
          <div class="flex justify-between text-xs mb-1.5 tabular-nums">
            <label for="inp-cop-monto" class="font-semibold text-slate-300">Monto por el %</label>
            ${!esVenderPct ? `<span class="text-slate-400">Disp: <strong class="text-emerald-400">${formatoDinero(disponible)}</strong></span>` : ''}
          </div>
          <input id="inp-cop-monto" type="number" step="50000" min="50000" value="${calcSugerido(defaultPct)}" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
        </div>
      </div>

      <div id="cop-prob-meter">
        ${renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({
            tipo: 'COPROPIEDAD',
            jug,
            clubOrigen: clubFed,
            miClub,
            pctCop: defaultPct,
            monto: calcSugerido(defaultPct),
          })
        )}
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancel-cop" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-confirm-cop" class="flex-1 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold">
          ${esVenderPct ? 'Ofrecer %' : soyFedComprandoSocio ? 'Recomprar %' : 'Enviar Oferta de Copropiedad'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-cop').onclick = cerrarModal;
  document.getElementById('btn-cancel-cop').onclick = cerrarModal;

  const inpPct = document.getElementById('inp-cop-pct');
  const inpMonto = document.getElementById('inp-cop-monto');
  const actualizarMedidorCop = () => {
    const meter = document.getElementById('cop-prob-meter');
    if (!meter) return;
    const p = clampNum(Number(inpPct.value || defaultPct), 10, maxPct);
    const m = Math.max(0, Number(inpMonto.value || 0));
    meter.innerHTML = renderHtmlMedidorProbabilidad(
      calcularProbabilidadAcuerdo({
        tipo: 'COPROPIEDAD',
        jug,
        clubOrigen: clubFed,
        miClub,
        pctCop: p,
        monto: m,
      })
    );
  };
  inpPct.oninput = () => {
    const p = clampNum(Number(inpPct.value || 50), 10, maxPct);
    inpMonto.value = calcSugerido(p);
    actualizarMedidorCop();
  };
  inpMonto.oninput = actualizarMedidorCop;

  document.getElementById('btn-confirm-cop').onclick = async () => {
    const btn = document.getElementById('btn-confirm-cop');
    btn.disabled = true;
    const pct = clampNum(Math.round(Number(inpPct.value || defaultPct)), 10, maxPct);
    const monto = Math.max(50000, Math.round(Number(inpMonto.value || 0)));
    const jornadaActual = Number(state.sala?.jornada_actual || 1);

    if (!esVenderPct && monto > disponible) {
      toast(`Presupuesto disponible insuficiente (Disp: ${formatoDinero(disponible)}).`, 'error');
      btn.disabled = false;
      return;
    }

    if (esVenderPct) {
      const socioId = document.getElementById('sel-cop-socio')?.value;
      const socioClub = state.clubes.find((c) => c.id === socioId);
      if (!socioClub) { btn.disabled = false; return; }
      if (socioClub.es_humano) {
        const ofertaId = uuid();
        await db.insertar('ofertas_mercado', {
          id: ofertaId,
          sala_id: state.sala.id,
          jugador_id: jug.id,
          codigo_externo_jugador: null,
          tipo_objetivo: 'HUMANO',
          club_origen_id: socioClub.id,
          club_ofertante_id: miClub.id,
          ultimo_emisor_club_id: miClub.id,
          monto_oferta: monto,
          salario_ofrecido: jug.salario,
          contraoferta_monto: null,
          nombre_deseado: jug.nombre,
          anios_contrato: jug.anios_contrato,
          estado: 'PENDIENTE',
          jornada_creada: jornadaActual,
          jornada_expira: jornadaActual + 2,
          mensaje: `Venta de ${pct}% de copropiedad por ${formatoDinero(monto)}`,
          created_at: new Date().toISOString(),
        });
        await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
          cfg.negociaciones_avanzadas = {
            ...(cfg.negociaciones_avanzadas || {}),
            [ofertaId]: {
              subtipo: 'COPROPIEDAD',
              es_venta_pct: true,
              club_federativo_id: miClub.id,
              club_socio_id: socioClub.id,
              pct_pase: pct,
            },
          };
          return cfg;
        });
        cerrarModal();
        state.mercadoSubtab = 'negociaciones';
        await abrirSala(state.sala.id);
        toast(`Propuesta de copropiedad (${pct}%) enviada a ${socioClub.nombre}.`);
        return;
      }
      const valorJusto = Math.round(valorBase * (pct / 100) * 0.95);
      if ((socioClub.presupuesto || 0) < monto || monto > valorJusto * 1.15) {
        toast(`${socioClub.nombre} no aceptó pagar ${formatoDinero(monto)} por el ${pct}% (tope ~${formatoDinero(valorJusto)}).`, 'error');
        btn.disabled = false;
        return;
      }
      const ok = await ejecutarCompraVentaCopropiedad({
        jugadorId: jug.id,
        clubFederativoId: miClub.id,
        clubSocioId: socioClub.id,
        pctComprado: pct,
        precio: monto,
        esVentaPct: true,
      });
      cerrarModal();
      if (ok) {
        await abrirSala(state.sala.id);
        toast(`¡Vendiste el ${pct}% de ${jug.nombre} a ${socioClub.nombre}!`);
      }
      return;
    }

    const clubRival = soyFedComprandoSocio ? state.clubes.find((c) => c.id === copAct.socio_id) : clubFed;
    if (!clubRival) { btn.disabled = false; return; }

    if (clubRival.es_humano) {
      const ofertaId = uuid();
      await db.insertar('ofertas_mercado', {
        id: ofertaId,
        sala_id: state.sala.id,
        jugador_id: jug.id,
        codigo_externo_jugador: null,
        tipo_objetivo: 'HUMANO',
        club_origen_id: clubRival.id,
        club_ofertante_id: miClub.id,
        ultimo_emisor_club_id: miClub.id,
        monto_oferta: monto,
        salario_ofrecido: jug.salario,
        contraoferta_monto: null,
        nombre_deseado: jug.nombre,
        anios_contrato: jug.anios_contrato,
        estado: 'PENDIENTE',
        jornada_creada: jornadaActual,
        jornada_expira: jornadaActual + 2,
        mensaje: `Oferta por el ${pct}% del pase (${formatoDinero(monto)})`,
        created_at: new Date().toISOString(),
      });
      await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
        cfg.negociaciones_avanzadas = {
          ...(cfg.negociaciones_avanzadas || {}),
          [ofertaId]: {
            subtipo: 'COPROPIEDAD',
            es_venta_pct: false,
            club_federativo_id: clubFed.id,
            club_socio_id: miClub.id,
            pct_pase: pct,
          },
        };
        return cfg;
      });
      cerrarModal();
      state.mercadoSubtab = 'negociaciones';
      await abrirSala(state.sala.id);
      toast(`Oferta por ${pct}% enviada a ${clubRival.nombre}.`);
      return;
    }

    const minCpu = Math.round(valorBase * (pct / 100) * 1.08);
    if (monto < minCpu) {
      toast(`${clubRival.nombre} exige al menos ${formatoDinero(minCpu)} por el ${pct}% de ${jug.nombre}.`, 'error');
      btn.disabled = false;
      return;
    }
    const ok = await ejecutarCompraVentaCopropiedad({
      jugadorId: jug.id,
      clubFederativoId: clubFed.id,
      clubSocioId: miClub.id,
      pctComprado: pct,
      precio: monto,
      esVentaPct: false,
    });
    cerrarModal();
    if (ok) {
      await abrirSala(state.sala.id);
      toast(`¡Adquiriste el ${pct}% de ${jug.nombre} por ${formatoDinero(monto)}!`);
    }
  };
}

// ============================================================================
// MODO AUTOMÁTICO / VACACIONES, HORARIO PACTADO Y RELATO MINUTO A MINUTO EN VIVO
// ============================================================================
function isTransmisionEnVivoActiva(sala = state.sala) {
  const tv = sala?.config_competiciones?.transmision_vivo;
  if (!tv || !tv.inicio_ms || !Array.isArray(tv.partido_ids) || tv.partido_ids.length === 0) return false;
  const dur = Number(tv.duracion_ms || 90000);
  if (dur <= 0) return false;
  return Date.now() - Number(tv.inicio_ms) < dur;
}

function obtenerMinutoEnVivo(sala = state.sala) {
  const tv = sala?.config_competiciones?.transmision_vivo;
  if (!tv || !tv.inicio_ms) return 90;
  const elapsed = Math.max(0, Date.now() - Number(tv.inicio_ms));
  const dur = Math.max(1000, Number(tv.duracion_ms || 90000));
  const min = Math.floor((elapsed / dur) * 90) + 1;
  return clampNum(min, 1, 90);
}

function calcularMarcadorEnVivo(partido, minutoActual) {
  if (!partido) return { gl: 0, gv: 0 };
  if (minutoActual >= 90) {
    return { gl: Number(partido.goles_local || 0), gv: Number(partido.goles_visitante || 0) };
  }
  const evs = Array.isArray(partido.cronica) ? partido.cronica : [];
  let gl = 0;
  let gv = 0;
  for (const ev of evs) {
    if (!ev || ev.tipo !== 'GOL') continue;
    if (Number(ev.min || 0) <= minutoActual) {
      if (ev.lado === 'L') gl++;
      else if (ev.lado === 'V') gv++;
    }
  }
  return { gl, gv };
}

function calcularTablaEnVivo(compId, grupo = null, minutoActual = 90) {
  const comp = state.competiciones.find((c) => c.id === compId);
  const tv = state.sala?.config_competiciones?.transmision_vivo;
  const liveSet = new Set(Array.isArray(tv?.partido_ids) ? tv.partido_ids : []);
  const filas = state.participantes
    .filter((p) => p.competicion_id === compId && (grupo === null || p.grupo === grupo))
    .map((p) => ({ ...p }));
  const mapFila = new Map(filas.map((f) => [f.club_id, f]));

  if (liveSet.size > 0 && comp && (comp.formato === 'LIGA' || (comp.formato === 'GRUPOS_Y_ELIMINATORIA' && comp.fase_actual === 'GRUPOS'))) {
    for (const m of state.partidos) {
      if (!liveSet.has(m.id) || m.competicion_id !== compId) continue;
      const loc = mapFila.get(m.local_id);
      const vis = mapFila.get(m.visitante_id);
      if (!loc || !vis) continue;

      const fGl = Number(m.goles_local || 0);
      const fGv = Number(m.goles_visitante || 0);
      loc.pj = Math.max(0, loc.pj - 1);
      vis.pj = Math.max(0, vis.pj - 1);
      loc.gf -= fGl; loc.gc -= fGv;
      vis.gf -= fGv; vis.gc -= fGl;
      if (fGl > fGv) { loc.pg -= 1; loc.puntos -= 3; vis.pp -= 1; }
      else if (fGl < fGv) { vis.pg -= 1; vis.puntos -= 3; loc.pp -= 1; }
      else { loc.pe -= 1; vis.pe -= 1; loc.puntos -= 1; vis.puntos -= 1; }

      const { gl, gv } = calcularMarcadorEnVivo(m, minutoActual);
      loc.pj += 1; vis.pj += 1;
      loc.gf += gl; loc.gc += gv;
      vis.gf += gv; vis.gc += gl;
      if (gl > gv) { loc.pg += 1; loc.puntos += 3; vis.pp += 1; }
      else if (gl < gv) { vis.pg += 1; vis.puntos += 3; loc.pp += 1; }
      else { loc.pe += 1; vis.pe += 1; loc.puntos += 1; vis.puntos += 1; }
    }
  }
  return ordenarTabla(filas);
}

async function finalizarTransmisionEnVivo() {
  if (!state.sala) return;
  if (state.vivoTimerId) {
    clearInterval(state.vivoTimerId);
    state.vivoTimerId = null;
  }
  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    if (cfg.transmision_vivo) {
      cfg.transmision_vivo = { ...cfg.transmision_vivo, duracion_ms: 0 };
    }
    return cfg;
  });
  cerrarModal();
  await abrirSala(state.sala.id);
}

function abrirModalTransmisionEnVivo() {
  if (!state.sala) return;
  const tv = state.sala?.config_competiciones?.transmision_vivo;
  if (!tv || !Array.isArray(tv.partido_ids) || tv.partido_ids.length === 0) return;

  const partidosTv = tv.partido_ids
    .map((id) => state.partidos.find((p) => p.id === id))
    .filter(Boolean);
  if (partidosTv.length === 0) return;

  // Priorizar partido del usuario al abrir
  if (state.vivoPartidoIdx >= partidosTv.length) state.vivoPartidoIdx = 0;
  const idxMio = partidosTv.findIndex((m) => m.local_id === state.miClubId || m.visitante_id === state.miClubId);
  if (idxMio >= 0 && !state.vivoTimerId) state.vivoPartidoIdx = idxMio;

  const clubMap = new Map(state.clubes.map((c) => [c.id, c]));
  const compMap = new Map(state.competiciones.map((c) => [c.id, c]));
  const miClub = clubMap.get(state.miClubId);
  const compTablaId = miClub?.liga_id || state.competicionActivaId || state.competiciones[0]?.id;
  const miPart = state.participantes.find((p) => p.club_id === miClub?.id && p.competicion_id === compTablaId);

  const renderVivo = () => {
    const minAct = obtenerMinutoEnVivo();
    const terminado = minAct >= 90 || !isTransmisionEnVivoActiva();
    const m = partidosTv[state.vivoPartidoIdx] || partidosTv[0];
    const loc = clubMap.get(m.local_id);
    const vis = clubMap.get(m.visitante_id);
    const comp = compMap.get(m.competicion_id);
    const { gl, gv } = calcularMarcadorEnVivo(m, minAct);

    const climaVivo = obtenerClimaPartido(m);
    const eventosRaw = (Array.isArray(m.cronica) ? m.cronica : [])
      .filter((ev) => ev && ev.tipo !== 'VALORACIONES' && Number(ev.min || 0) <= minAct);
    const eventos = [
      ...eventosRaw,
      ...(minAct >= 1 ? [{ tipo: 'OCASION', min: 1, lado: 'L', sub: 'CLIMA' }] : []),
    ].sort((a, b) => Number(b.min || 0) - Number(a.min || 0));

    let tablaHtml = '';
    if (state.vivoSubTab === 'tabla' && compTablaId) {
      const compTabla = compMap.get(compTablaId);
      const grupoTabla = miPart?.grupo || null;
      const filas = calcularTablaEnVivo(compTablaId, grupoTabla, minAct);
      tablaHtml = `
        <div class="space-y-2 max-h-[52vh] overflow-y-auto pr-1">
          <p class="text-xs font-semibold text-emerald-400">${esc(compTabla?.nombre || 'Liga')}${grupoTabla ? ` · Zona ${esc(grupoTabla)}` : ''} · Tabla en Vivo (${minAct}')</p>
          <div class="rounded-xl border border-white/10 overflow-hidden">
            <table class="w-full text-xs tabular-nums">
              <thead class="bg-panel text-slate-400">
                <tr>
                  <th class="py-2 px-2 text-left">#</th>
                  <th class="py-2 px-2 text-left">Club</th>
                  <th class="py-2 px-1.5 text-center">PJ</th>
                  <th class="py-2 px-1.5 text-center">DG</th>
                  <th class="py-2 px-2 text-right">Pts</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-white/5">
                ${filas
                  .map((f, i) => {
                    const cl = clubMap.get(f.club_id);
                    const esMio = f.club_id === state.miClubId;
                    const dg = (f.gf || 0) - (f.gc || 0);
                    return `
                      <tr class="${esMio ? 'bg-emerald-950/40 text-emerald-200 font-semibold' : 'bg-surface/60 text-slate-200'}">
                        <td class="py-2 px-2 font-mono">${i + 1}</td>
                        <td class="py-2 px-2 truncate max-w-[150px]">${esc(cl?.nombre || 'Club')}</td>
                        <td class="py-2 px-1.5 text-center font-mono">${f.pj}</td>
                        <td class="py-2 px-1.5 text-center font-mono">${dg >= 0 ? `+${dg}` : dg}</td>
                        <td class="py-2 px-2 text-right font-mono font-bold text-white">${f.puntos}</td>
                      </tr>`;
                  })
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    }

    const html = `
      <div class="space-y-4">
        <div class="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <span class="px-2 py-0.5 rounded-md ${terminado ? 'bg-slate-700 text-slate-200' : 'bg-rose-600 text-white animate-pulse'} text-[10px] font-bold tracking-wider uppercase shrink-0">
              ${terminado ? 'FINAL' : 'EN VIVO'}
            </span>
            <div class="min-w-0">
              <p class="text-xs font-semibold text-emerald-400 truncate">Jornada ${tv.jornada} · ${minAct}' / 90' · ${climaVivo.icono} ${esc(climaVivo.nombre)}</p>
              <h3 class="font-display text-xl font-bold text-white truncate">${esc(comp?.nombre || 'Transmisión Simultánea')}</h3>
            </div>
          </div>
          <button id="cerrar-modal-vivo" class="min-h-[40px] min-w-[40px] rounded-xl bg-panel text-slate-300 shrink-0">✕</button>
        </div>

        <!-- Barra de progreso 90 minutos -->
        <div class="w-full h-2 rounded-full bg-canvas overflow-hidden border border-white/10">
          <div class="h-full bg-emerald-500 transition-all duration-500" style="width: ${Math.round((minAct / 90) * 100)}%"></div>
        </div>

        <!-- Carrusel horizontal de partidos simultáneos -->
        <div class="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          ${partidosTv
            .map((pItem, idx) => {
              const cL = clubMap.get(pItem.local_id);
              const cV = clubMap.get(pItem.visitante_id);
              const score = calcularMarcadorEnVivo(pItem, minAct);
              const esMioMatch = pItem.local_id === state.miClubId || pItem.visitante_id === state.miClubId;
              const activo = idx === state.vivoPartidoIdx;
              return `
                <button type="button" data-vivo-idx="${idx}" class="btn-vivo-pick shrink-0 min-h-[48px] px-3 py-1.5 rounded-xl border text-left transition-colors ${
                  activo
                    ? 'bg-emerald-600/25 border-emerald-400 text-white'
                    : esMioMatch
                    ? 'bg-amber-950/30 border-amber-500/35 text-amber-100'
                    : 'bg-panel/70 border-white/10 text-slate-300'
                }">
                  <p class="text-[11px] font-semibold truncate max-w-[140px]">${esc(cL?.nombre_corto || cL?.nombre?.slice(0, 6) || 'LOC')} ${score.gl}-${score.gv} ${esc(cV?.nombre_corto || cV?.nombre?.slice(0, 6) || 'VIS')}</p>
                  <p class="text-[10px] text-slate-400 truncate max-w-[140px]">${esMioMatch ? 'Tu partido' : esc(compMap.get(pItem.competicion_id)?.nombre || '')}</p>
                </button>`;
            })
            .join('')}
        </div>

        <!-- Marcador principal del partido enfocado -->
        <div class="p-4 rounded-2xl bg-panel/80 border border-white/10 flex items-center justify-between gap-3">
          <div class="flex items-center gap-2.5 min-w-0 flex-1">
            ${renderEscudoHTML(loc, 'w-9 h-9 shrink-0')}
            <p class="text-sm sm:text-base font-bold text-white truncate">${esc(loc?.nombre || 'Local')}</p>
          </div>
          <div class="px-3.5 py-2 rounded-xl bg-canvas border border-emerald-500/35 text-center shrink-0 tabular-nums">
            <p class="font-mono text-2xl font-bold text-emerald-400">${gl} - ${gv}</p>
            <p class="text-[10px] text-slate-400 font-mono">${minAct}'</p>
          </div>
          <div class="flex items-center justify-end gap-2.5 min-w-0 flex-1 text-right">
            <p class="text-sm sm:text-base font-bold text-white truncate">${esc(vis?.nombre || 'Visitante')}</p>
            ${renderEscudoHTML(vis, 'w-9 h-9 shrink-0')}
          </div>
        </div>

        <!-- Sub-tabs: Relato / Tabla en Vivo -->
        <div class="grid grid-cols-2 gap-2">
          <button id="btn-vivo-tab-relato" class="min-h-[40px] rounded-xl text-xs font-semibold ${state.vivoSubTab === 'relato' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300'}">
            Relato Minuto a Minuto (${eventos.length})
          </button>
          <button id="btn-vivo-tab-tabla" class="min-h-[40px] rounded-xl text-xs font-semibold ${state.vivoSubTab === 'tabla' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300'}">
            Tabla en Vivo
          </button>
        </div>

        ${
          state.vivoSubTab === 'tabla'
            ? tablaHtml
            : `<div class="space-y-2 max-h-[38vh] overflow-y-auto pr-1">
                ${
                  eventos.length === 0
                    ? `<p class="text-xs text-slate-400 text-center py-6">Iniciando el encuentro... esperando acciones destacadas.</p>`
                    : eventos
                        .map((ev) => {
                          const rel = expandirRelatoEventoCliente(ev, m, loc, vis, climaVivo);
                          const borde =
                            ev.tipo === 'GOL'
                              ? 'bg-emerald-950/35 border-emerald-500/35'
                              : ev.tipo === 'CAMBIO'
                              ? 'bg-sky-950/25 border-sky-500/30'
                              : ev.tipo === 'TARJETA' && ev.tarjeta === 'ROJA'
                              ? 'bg-rose-950/35 border-rose-500/35'
                              : ev.tipo === 'TARJETA'
                              ? 'bg-amber-950/20 border-amber-500/25'
                              : ev.tipo === 'LESION'
                              ? 'bg-rose-950/25 border-rose-500/30'
                              : ev.sub === 'CAPITAN'
                              ? 'bg-amber-950/25 border-amber-400/30'
                              : 'bg-panel/75 border-white/10';
                          const minCol =
                            ev.tipo === 'GOL'
                              ? 'text-emerald-400'
                              : ev.tipo === 'CAMBIO'
                              ? 'text-sky-400'
                              : ev.tipo === 'TARJETA' && ev.tarjeta === 'ROJA'
                              ? 'text-rose-400'
                              : ev.tipo === 'TARJETA' || ev.sub === 'CAPITAN'
                              ? 'text-amber-300'
                              : ev.tipo === 'LESION'
                              ? 'text-rose-400'
                              : 'text-slate-300';
                          return `<div class="p-2.5 rounded-xl border ${borde} flex items-start gap-2.5 text-xs">
                            <span class="font-mono font-bold ${minCol} w-7 shrink-0 pt-0.5 tabular-nums">${ev.min}'</span>
                            <div class="min-w-0 flex-1">
                              <p class="font-semibold text-white leading-snug">${rel.titulo}</p>
                              <p class="text-[11px] text-slate-300 leading-relaxed mt-0.5">${rel.texto}</p>
                            </div>
                          </div>`;
                        })
                        .join('')
                }
              </div>`
        }

        <div class="flex gap-2 pt-1">
          <button id="btn-vivo-prev" class="min-h-[44px] px-3.5 rounded-xl bg-panel text-slate-300 text-xs font-semibold">◀ Ant.</button>
          <button id="btn-vivo-saltar" class="flex-1 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold">
            ${terminado ? 'Cerrar Resumen Final' : 'Saltar al Final (90\')'}
          </button>
          <button id="btn-vivo-next" class="min-h-[44px] px-3.5 rounded-xl bg-panel text-slate-300 text-xs font-semibold">Sig. ▶</button>
        </div>
      </div>
    `;

    abrirModal(html, 'wide');
    document.getElementById('cerrar-modal-vivo').onclick = cerrarModal;
    document.getElementById('btn-vivo-tab-relato').onclick = () => { state.vivoSubTab = 'relato'; renderVivo(); };
    document.getElementById('btn-vivo-tab-tabla').onclick = () => { state.vivoSubTab = 'tabla'; renderVivo(); };
    document.getElementById('btn-vivo-prev').onclick = () => {
      state.vivoPartidoIdx = (state.vivoPartidoIdx - 1 + partidosTv.length) % partidosTv.length;
      renderVivo();
    };
    document.getElementById('btn-vivo-next').onclick = () => {
      state.vivoPartidoIdx = (state.vivoPartidoIdx + 1) % partidosTv.length;
      renderVivo();
    };
    document.querySelectorAll('.btn-vivo-pick').forEach((b) => {
      b.onclick = () => {
        state.vivoPartidoIdx = Number(b.dataset.vivoIdx || 0);
        renderVivo();
      };
    });
    document.getElementById('btn-vivo-saltar').onclick = async (e) => {
      e.currentTarget.disabled = true;
      await finalizarTransmisionEnVivo();
    };
  };

  renderVivo();
  if (state.vivoTimerId) clearInterval(state.vivoTimerId);
  state.vivoTimerId = setInterval(() => {
    const rootModal = document.getElementById('modal-root');
    if (!rootModal || rootModal.classList.contains('hidden')) {
      clearInterval(state.vivoTimerId);
      state.vivoTimerId = null;
      return;
    }
    const minNow = obtenerMinutoEnVivo();
    renderVivo();
    if (minNow >= 90 && state.vivoTimerId) {
      clearInterval(state.vivoTimerId);
      state.vivoTimerId = null;
    }
  }, 1000);
}

async function verificarInicioAutomaticoFecha() {
  if (!state.sala || state.sala.fase_estado !== 'EN_CURSO' || state.autoSimEnCurso) return;
  if (isTransmisionEnVivoActiva(state.sala)) return;
  const pendientes = state.partidos.filter((p) => p.temporada === state.sala.temporada_actual && !p.jugado);
  if (pendientes.length === 0) return;

  const humanos = state.clubes.filter((c) => c.es_humano);
  const todosListos =
    humanos.length >= 2 &&
    humanos.every((c) => Boolean(c.listo_siguiente_jornada || obtenerDirectivaPresidente(c).modo_vacaciones));

  const horarioIso = state.sala?.config_competiciones?.horario_proxima_fecha;
  const tsHorario = horarioIso ? Date.parse(horarioIso) : NaN;
  const horaVencida = Number.isFinite(tsHorario) && Date.now() >= tsHorario;
  const esCreadorOPrimero =
    !state.sala?.config_competiciones?.creador_token ||
    state.sala.config_competiciones.creador_token === MANAGER_TOKEN ||
    humanos[0]?.id === state.miClubId;

  if (todosListos || (horaVencida && esCreadorOPrimero)) {
    state.autoSimEnCurso = true;
    try {
      await jugarProximaJornada();
    } finally {
      state.autoSimEnCurso = false;
    }
  }
}

function iniciarRelojSala() {
  if (state.relojSalaTimerId) {
    clearInterval(state.relojSalaTimerId);
    state.relojSalaTimerId = null;
  }
  if (!state.sala || state.sala.fase_estado !== 'EN_CURSO') return;
  state.relojSalaTimerId = setInterval(() => {
    if (!state.sala || state.sala.fase_estado !== 'EN_CURSO') return;
    const lblRest = document.getElementById('lbl-horario-restante');
    const horarioIso = state.sala?.config_competiciones?.horario_proxima_fecha;
    if (lblRest && horarioIso) {
      const diff = Math.max(0, Date.parse(horarioIso) - Date.now());
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      lblRest.textContent = diff <= 0 ? '¡Hora pactada alcanzada!' : `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    const lblVivo = document.getElementById('lbl-en-vivo-min');
    if (lblVivo && isTransmisionEnVivoActiva(state.sala)) {
      lblVivo.textContent = `${obtenerMinutoEnVivo(state.sala)}' / 90'`;
    } else if (lblVivo && !isTransmisionEnVivoActiva(state.sala)) {
      renderResumen();
    }
    if (horarioIso && Date.now() >= Date.parse(horarioIso)) {
      verificarInicioAutomaticoFecha();
    }
  }, 1000);
}

async function toggleModoVacaciones() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const dir = obtenerDirectivaPresidente(club);
  const nuevo = !dir.modo_vacaciones;
  await db.actualizarPorId('clubes', club.id, {
    listo_siguiente_jornada: nuevo ? true : Boolean(club.listo_siguiente_jornada),
    directiva_presidente: { ...dir, modo_vacaciones: nuevo },
  });
  await abrirSala(state.sala.id);
  toast(nuevo ? 'Modo Automático / Vacaciones ACTIVADO: tu equipo marcará Listo solo.' : 'Modo Automático / Vacaciones desactivado.');
  await verificarInicioAutomaticoFecha();
}

async function toggleListoJornada() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const dir = obtenerDirectivaPresidente(club);
  const nuevo = !Boolean(club.listo_siguiente_jornada);
  await db.actualizarPorId('clubes', club.id, {
    listo_siguiente_jornada: nuevo,
    directiva_presidente: !nuevo && dir.modo_vacaciones ? { ...dir, modo_vacaciones: false } : dir,
  });
  await abrirSala(state.sala.id);
  toast(nuevo ? 'Marcaste tu club como Listo para la próxima fecha.' : 'Quitaste la marca de Listo.');
  await verificarInicioAutomaticoFecha();
}

async function guardarHorarioProximaFecha(localInputVal) {
  if (!state.sala) return;
  if (!localInputVal) {
    await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
      cfg.horario_proxima_fecha = null;
      return cfg;
    });
    await abrirSala(state.sala.id);
    toast('Horario pactado eliminado.');
    return;
  }
  const ts = Date.parse(localInputVal);
  if (!Number.isFinite(ts) || ts <= Date.now()) {
    toast('Elige una fecha y hora futura válida.', 'error');
    return;
  }
  const iso = new Date(ts).toISOString();
  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    cfg.horario_proxima_fecha = iso;
    return cfg;
  });
  await publicarNoticiaChat(
    state.sala.id,
    state.clubes.find((c) => c.id === state.miClubId) || { id: null, nombre: 'Liga' },
    'Boletín de la Liga',
    `⏰ HORARIO PACTADO: La Jornada ${state.sala.jornada_actual} comenzará automáticamente el ${new Date(ts).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' })}.`,
    'MENSAJE'
  );
  await abrirSala(state.sala.id);
  toast('Horario pactado guardado para toda la sala.');
}

// ============================================================================
// HITOS DEL PRESIDENTE, CRISIS FINANCIERA, VENTANAS, PRE-CONTRATOS, FILIALES Y EVENTOS
// ============================================================================
const DESCRIPCIONES_LOGROS = {
  PRIMER_CLUB: 'Fundador de Club',
  RESCATE_EN_CURSO: 'Rescate en Curso (2ª Div)',
  PRIMER_FICHAJE: 'Primer Refuerzo',
  PRIMERA_VENTA: 'Primera Venta de Club',
  CLAUSULAZO: 'Cláusula Ejecutada',
  CONVENIO_FILIAL: 'Alianza de Filiales',
  INCENTIVO_CUMPLIDO: 'Palabra Cumplida',
  SOBREVIVIO_CRISIS: 'Saneamiento Financiero',
  REVELACION_CLASICOS: 'Rey de los Clásicos',
  GIRA_ELITE: 'Campeón de Gira Internacional',
};

function registrarHitoEnObj(hitosRaw, tipo, payload) {
  const hitos = normalizarHitosObject(hitosRaw);
  const temp = Number(payload?.temporada || state.sala?.temporada_actual || 1);
  if (tipo === 'TITULO' && payload?.competicion) {
    if (!hitos.titulos.some((t) => t.competicion === payload.competicion && Number(t.temporada) === temp && t.club === payload.club)) {
      hitos.titulos.unshift({ competicion: payload.competicion, temporada: temp, club: payload.club || '' });
    }
  } else if (tipo === 'ASCENSO' && payload?.club) {
    if (!hitos.ascensos.some((a) => Number(a.temporada) === temp && a.club === payload.club)) {
      hitos.ascensos.unshift({ temporada: temp, club: payload.club, categoria: 'Primera División' });
    }
  } else if (tipo === 'VENTA' && payload?.monto > 0) {
    if (!hitos.venta_record || payload.monto > Number(hitos.venta_record.monto || 0)) {
      hitos.venta_record = { jugador: payload.jugador, monto: payload.monto, temporada: temp, destino: payload.destino || '' };
    }
  } else if (tipo === 'COMPRA' && payload?.monto > 0) {
    if (!hitos.compra_record || payload.monto > Number(hitos.compra_record.monto || 0)) {
      hitos.compra_record = { jugador: payload.jugador, monto: payload.monto, temporada: temp, origen: payload.origen || '' };
    }
  } else if (tipo === 'LOGRO' && payload?.codigo) {
    if (!hitos.logros.some((l) => l.codigo === payload.codigo)) {
      hitos.logros.unshift({
        codigo: payload.codigo,
        titulo: DESCRIPCIONES_LOGROS[payload.codigo] || payload.titulo || payload.codigo,
        detalle: payload.detalle || '',
        temporada: temp,
      });
    }
  }
  return hitos;
}

async function persistirHitoClub(clubId, tipo, payload) {
  const club = state.clubes.find((c) => c.id === clubId);
  if (!club || !club.es_humano) return;
  const dir = obtenerDirectivaPresidente(club);
  const nuevosHitos = registrarHitoEnObj(dir.hitos_presidente, tipo, payload);
  const nuevaDir = { ...dir, hitos_presidente: nuevosHitos };
  club.directiva_presidente = nuevaDir;
  if (club.manager_token) guardarHitosLocales(club.manager_token, nuevosHitos);
  try {
    await db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDir });
  } catch {
    // El respaldo local conserva el historial si falla sincronización
  }
}

// ============================================================================
// INVITACIONES DE PRETEMPORADA POR PRESTIGIO
// ============================================================================
function generarOpcionesPretemporada(club) {
  if (!club) return { rep: 55, tier: 'LOCAL', tierNombre: 'Prestigio Local', opciones: [] };
  const rep = calcularReputacionClub(club);
  const catClubes = (state.catalogo?.clubes || []).filter(
    (c) => String(c.nombre || '').toLowerCase() !== String(club.nombre || '').toLowerCase()
  );
  const locales = state.clubes.filter((c) => c.id !== club.id);
  const seedBase = `${state.sala?.id || 'sala'}|T${state.sala?.temporada_actual || 1}|${club.id}`;

  const tomarRivalesCat = (lista, cantidad, tagSeed) => {
    const ordenada = lista
      .slice()
      .sort((a, b) => hashTextoUnidad(`${seedBase}|${tagSeed}|${a.codigo || a.nombre}`) - hashTextoUnidad(`${seedBase}|${tagSeed}|${b.codigo || b.nombre}`));
    return ordenada.slice(0, cantidad).map((c) => ({
      nombre: c.nombre,
      pais: c.pais || 'Internacional',
      media: clampNum(Math.round(Number(c.media_general || c.ranking || c.reputacion || 74)), 60, 90),
      codigo: c.codigo || null,
    }));
  };

  const tomarRivalesLocales = (lista, cantidad, tagSeed, mediaFallback = 68) => {
    const ordenada = lista
      .slice()
      .sort((a, b) => hashTextoUnidad(`${seedBase}|${tagSeed}|${a.id}`) - hashTextoUnidad(`${seedBase}|${tagSeed}|${b.id}`));
    return ordenada.slice(0, cantidad).map((c) => {
      const jugC = state.jugadores.filter((j) => j.club_id === c.id && !j.retirado);
      const top = jugC.slice().sort((a, b) => b.media - a.media).slice(0, 11);
      const med = top.length ? Math.round(top.reduce((s, p) => s + p.media, 0) / top.length) : mediaFallback;
      return {
        nombre: c.nombre,
        pais: 'Argentina',
        media: clampNum(med, 58, 84),
        codigo: c.codigo_externo || null,
      };
    });
  };

  const primeraLiga = state.competiciones.find((c) => c.codigo_externo === 'LIGA_PROFESIONAL');
  const clubsPrimera = locales.filter((c) => c.liga_id === primeraLiga?.id);
  const clubsSegunda = locales.filter((c) => c.liga_id !== primeraLiga?.id);

  if (rep < 70) {
    const rivInterior = tomarRivalesLocales(clubsSegunda.length >= 2 ? clubsSegunda : locales, 2, 'int', 65);
    const rivMetro = tomarRivalesLocales(locales, 3, 'met', 68);
    const catSur = catClubes.filter((c) => ['Uruguay', 'Chile', 'Colombia'].includes(c.pais) && Number(c.reputacion || 75) <= 78);
    const rivSur = catSur.length >= 3
      ? tomarRivalesCat(catSur, 3, 'sur')
      : tomarRivalesLocales(clubsPrimera.length >= 3 ? clubsPrimera : locales, 3, 'sur_loc', 71);

    return {
      rep,
      tier: 'LOCAL',
      tierNombre: 'Prestigio Local / Regional',
      opciones: [
        {
          id: 'pre_local_interior',
          titulo: 'Amistosos del Interior',
          ambito: 'Local · 2 partidos',
          descripcion: 'Gira cercana de bajo desgaste frente a rivales de categoría regional para tomar ritmo.',
          rivales: rivInterior,
          premioBase: 190000,
          bonoVictoria: 65000,
          formaBonus: 1,
          repBonus: 1,
          esElite: false,
        },
        {
          id: 'pre_local_triangular',
          titulo: 'Cuadrangular Metropolitano',
          ambito: 'Nacional · 3 partidos',
          descripcion: 'Certamen corto de preparación con buena asistencia local y roce competitivo.',
          rivales: rivMetro,
          premioBase: 280000,
          bonoVictoria: 90000,
          formaBonus: 1,
          repBonus: 1,
          esElite: false,
        },
        {
          id: 'pre_local_sur',
          titulo: 'Copa Preparación Cono Sur',
          ambito: 'Regional · 3 partidos',
          descripcion: 'Invitación especial ante clubes exigentes. Ideal para elevar prestigio antes del debut.',
          rivales: rivSur,
          premioBase: 390000,
          bonoVictoria: 120000,
          formaBonus: 2,
          repBonus: 2,
          esElite: false,
        },
      ],
    };
  }

  if (rep <= 80) {
    const catSud = catClubes.filter((c) => ['Brasil', 'Uruguay', 'Colombia', 'Chile'].includes(c.pais));
    const catMidEuro = catClubes.filter(
      (c) => ['España', 'Italia', 'Portugal', 'Francia', 'Países Bajos'].includes(c.pais) && Number(c.reputacion || 75) <= 84
    );
    const rivNac = tomarRivalesLocales(clubsPrimera.length >= 2 ? clubsPrimera : locales, 2, 'nac_ver', 73);
    const rivSud = catSud.length >= 3 ? tomarRivalesCat(catSud, 3, 'sud_gira') : tomarRivalesLocales(locales, 3, 'sud_fb', 74);
    const rivAtl = catMidEuro.length >= 3 ? tomarRivalesCat(catMidEuro, 3, 'atl') : tomarRivalesCat(catClubes, 3, 'atl_fb');

    return {
      rep,
      tier: 'CONTINENTAL',
      tierNombre: 'Prestigio Continental',
      opciones: [
        {
          id: 'pre_cont_verano',
          titulo: 'Copa de Verano Argentina',
          ambito: 'Primera Div. · 2 partidos',
          descripcion: 'Clásicos de verano ante equipos de Primera para ajustar la táctica sin viajes largos.',
          rivales: rivNac,
          premioBase: 540000,
          bonoVictoria: 150000,
          formaBonus: 1,
          repBonus: 1,
          esElite: false,
        },
        {
          id: 'pre_cont_sudamerica',
          titulo: 'Gira Sudamericana de Campeones',
          ambito: 'CONMEBOL · 3 partidos',
          descripcion: 'Cruces frente a clubes de Brasil, Uruguay, Colombia y Chile con excelente caché televisivo.',
          rivales: rivSud,
          premioBase: 820000,
          bonoVictoria: 210000,
          formaBonus: 2,
          repBonus: 2,
          esElite: false,
        },
        {
          id: 'pre_cont_atlantico',
          titulo: 'Trofeo Puente Atlántico',
          ambito: 'Europa / Mixta · 3 partidos',
          descripcion: 'Desafío internacional contra clubes europeos competitivos de catálogo mundial.',
          rivales: rivAtl,
          premioBase: 1050000,
          bonoVictoria: 260000,
          formaBonus: 2,
          repBonus: 3,
          esElite: false,
        },
      ],
    };
  }

  const catTopAmerica = catClubes.filter(
    (c) => ['Brasil', 'México', 'Estados Unidos', 'Colombia'].includes(c.pais) && Number(c.reputacion || 75) >= 77
  );
  const catGigantes = catClubes
    .filter((c) => Number(c.reputacion || 75) >= 85)
    .sort((a, b) => Number(b.reputacion || 0) - Number(a.reputacion || 0));
  const catSubTop = catClubes.filter((c) => Number(c.reputacion || 75) >= 81);

  return {
    rep,
    tier: 'ELITE',
    tierNombre: 'Élite Mundial',
    opciones: [
      {
        id: 'pre_elite_supercopa',
        titulo: 'Supercopa de Verano',
        ambito: 'Internacional · 2 partidos',
        descripcion: 'Duelos de alto voltaje ante potencias continentales con mínima carga de calendario.',
        rivales: tomarRivalesCat(catSubTop.length >= 2 ? catSubTop : catClubes, 2, 'sup_el'),
        premioBase: 1250000,
        bonoVictoria: 320000,
        formaBonus: 1,
        repBonus: 2,
        esElite: false,
      },
      {
        id: 'pre_elite_america',
        titulo: 'Gira Internacional de las Américas',
        ambito: 'América & Europa · 3 partidos',
        descripcion: 'Gira comercial de gran taquilla y alto impacto en hinchada y caja del club.',
        rivales: tomarRivalesCat(catTopAmerica.length >= 3 ? catTopAmerica : catSubTop, 3, 'usa_el'),
        premioBase: 1750000,
        bonoVictoria: 420000,
        formaBonus: 2,
        repBonus: 2,
        esElite: false,
      },
      {
        id: 'pre_elite_world',
        titulo: 'World Champions Tour',
        ambito: 'Élite Top · 3 partidos',
        descripcion: 'Torneo de máxima vidriera mundial contra las potencias del catálogo internacional.',
        rivales: tomarRivalesCat(catGigantes.length >= 3 ? catGigantes : catClubes, 3, 'wct'),
        premioBase: 2400000,
        bonoVictoria: 560000,
        formaBonus: 2,
        repBonus: 3,
        esElite: true,
      },
    ],
  };
}

async function abrirModalPretemporada() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !state.sala) return;
  if (!state.catalogo?.clubes?.length) {
    await cargarCatalogoMundial();
  }
  const dir = obtenerDirectivaPresidente(club);
  if (dir.pretemporada_temp === state.sala.temporada_actual) {
    toast('Tu club ya completó su gira de pretemporada esta temporada.', 'info');
    return;
  }
  const pack = generarOpcionesPretemporada(club);

  abrirModal(
    `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-[11px] font-semibold text-emerald-400">Temporada ${state.sala.temporada_actual} · Previa a Fecha 1</p>
          <h3 class="font-display text-2xl font-bold text-white leading-tight">Invitaciones de Pretemporada</h3>
          <p class="text-xs text-slate-300 mt-1">
            Ofertas filtradas según el prestigio de <strong class="text-white">${esc(club.nombre)}</strong> (Reputación <strong class="text-emerald-300 tabular-nums">${pack.rep}</strong> · ${esc(pack.tierNombre)}).
          </p>
        </div>
        <button id="btn-cerrar-modal-pre" class="min-w-[44px] min-h-[44px] rounded-xl bg-panel hover:bg-slate-700 text-slate-300 text-sm">✕</button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        ${pack.opciones
          .map(
            (op) => `
            <div class="p-4 rounded-2xl bg-panel/75 border ${op.esElite ? 'border-amber-500/40' : 'border-white/10'} flex flex-col justify-between gap-3">
              <div class="space-y-2.5">
                <div>
                  <p class="text-[11px] font-semibold ${op.esElite ? 'text-amber-300' : 'text-emerald-400'}">${esc(op.ambito)}</p>
                  <h4 class="font-display text-lg font-bold text-white leading-snug mt-0.5">${esc(op.titulo)}</h4>
                  <p class="text-xs text-slate-400 mt-1">${esc(op.descripcion)}</p>
                </div>

                <div class="p-2.5 rounded-xl bg-surface/80 border border-white/5 space-y-1">
                  <p class="text-[10px] font-semibold text-slate-400">Rivales confirmados</p>
                  ${op.rivales
                    .map(
                      (r) => `
                      <div class="flex items-center justify-between gap-2 text-xs">
                        <span class="text-slate-200 truncate">${esc(r.nombre)} <span class="text-[10px] text-slate-400">(${esc(r.pais)})</span></span>
                        <span class="font-mono text-[11px] font-bold text-amber-300 shrink-0 tabular-nums">${r.media}</span>
                      </div>`
                    )
                    .join('')}
                </div>

                <div class="text-xs space-y-1 tabular-nums">
                  <p class="text-slate-300">Cachet fijo: <strong class="text-emerald-400">${formatoDinero(op.premioBase)}</strong></p>
                  <p class="text-slate-400">Bono por victoria: <strong class="text-white">+${formatoDinero(op.bonoVictoria)}</strong></p>
                  <p class="text-slate-400">Beneficio: <strong class="text-sky-300">+${op.formaBonus} Forma</strong> · <strong class="text-amber-300">+${op.repBonus} Prestigio</strong></p>
                </div>
              </div>

              <button type="button" data-pre-id="${esc(op.id)}" class="btn-jugar-pretemporada w-full min-h-[44px] rounded-xl ${op.esElite ? 'bg-amber-500 hover:bg-amber-400 text-slate-950' : 'bg-emerald-600 hover:bg-emerald-500 text-white'} text-xs font-bold transition-colors">
                Aceptar Invitación y Jugar
              </button>
            </div>`
          )
          .join('')}
      </div>
    </div>
    `,
    { ancho: 'wide' }
  );

  document.getElementById('btn-cerrar-modal-pre').onclick = cerrarModal;
  document.querySelectorAll('.btn-jugar-pretemporada').forEach((btn) => {
    btn.onclick = async () => {
      document.querySelectorAll('.btn-jugar-pretemporada').forEach((b) => (b.disabled = true));
      btn.textContent = 'Disputando gira...';
      await jugarGiraPretemporada(btn.dataset.preId);
    };
  });
}

function poisson(lambda) {
  const l = clampNum(Number(lambda || 1), 0.05, 8);
  const L = Math.exp(-l);
  let k = 0;
  let p = 1;
  do {
    k += 1;
    p *= Math.random();
  } while (p > L);
  return k - 1;
}

async function jugarGiraPretemporada(opcionId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !state.sala) return;
  const pack = generarOpcionesPretemporada(club);
  const op = pack.opciones.find((o) => o.id === opcionId);
  if (!op) {
    cerrarModal();
    return;
  }

  const dir = obtenerDirectivaPresidente(club);
  if (dir.pretemporada_temp === state.sala.temporada_actual) {
    cerrarModal();
    return;
  }

  const bal = calcularBalanceLineas(club.id);
  const mediaPropia = Math.round(bal.media || 68);
  const resultados = [];
  let ganados = 0;
  let empatados = 0;
  let perdidos = 0;

  for (const rival of op.rivales) {
    const diff = mediaPropia - rival.media;
    const espLocal = clampNum(1.25 + diff * 0.055 + (Math.random() - 0.5) * 0.6, 0.35, 3.6);
    const espRival = clampNum(1.15 - diff * 0.05 + (Math.random() - 0.5) * 0.6, 0.3, 3.4);
    const gMios = poisson(espLocal);
    const gRival = poisson(espRival);
    if (gMios > gRival) ganados += 1;
    else if (gMios === gRival) empatados += 1;
    else perdidos += 1;
    resultados.push({
      rival: rival.nombre,
      pais: rival.pais,
      media: rival.media,
      gMios,
      gRival,
    });
  }

  const invicto = perdidos === 0 && ganados >= 1;
  const repGanada = op.repBonus + (invicto && ganados >= op.rivales.length - 1 ? 1 : 0);
  const premioTotal =
    op.premioBase +
    ganados * op.bonoVictoria +
    empatados * Math.round(op.bonoVictoria * 0.35);

  const resumenTour = {
    titulo: op.titulo,
    tier: pack.tier,
    ganados,
    empatados,
    perdidos,
    premioTotal,
    repGanada,
    formaBonus: op.formaBonus,
    partidos: resultados,
  };

  let nuevosHitos = dir.hitos_presidente;
  if (op.esElite && perdidos === 0 && ganados >= 2) {
    nuevosHitos = registrarHitoEnObj(nuevosHitos, 'LOGRO', {
      codigo: 'GIRA_ELITE',
      detalle: `${op.titulo} (Temp. ${state.sala.temporada_actual})`,
      temporada: state.sala.temporada_actual,
    });
  }

  const nuevoBonoRep = clampNum(dir.bono_reputacion + repGanada, -10, 20);
  const nuevaDir = {
    ...dir,
    bono_reputacion: nuevoBonoRep,
    pretemporada_temp: state.sala.temporada_actual,
    pretemporada_resumen: resumenTour,
    hitos_presidente: nuevosHitos,
  };
  const nuevaMoral = clampNum(normalizarMoralHinchada(club) + ganados * 2 - perdidos, 0, 100);
  const nuevoPresupuesto = Number(club.presupuesto || 0) + premioTotal;

  await db.actualizarPorId('clubes', club.id, {
    presupuesto: nuevoPresupuesto,
    moral_hinchada: nuevaMoral,
    directiva_presidente: nuevaDir,
  });
  if (club.manager_token) guardarHitosLocales(club.manager_token, nuevosHitos);

  const plantelActivo = state.jugadores.filter((j) => j.club_id === club.id && !j.retirado);
  for (const j of plantelActivo) {
    const nuevaForma = clampNum(Number(j.forma ?? 3) + op.formaBonus, 1, 5);
    j.forma = nuevaForma;
    await db.actualizarPorId('jugadores', j.id, { forma: nuevaForma });
  }

  await registrarMovimientoFinanciero(
    club.id,
    'PRETEMPORADA',
    premioTotal,
    `Pretemporada: ${op.titulo} (${ganados}G-${empatados}E-${perdidos}P)`
  );

  await publicarMensajeSistemaChat(
    `PRETEMPORADA: ${club.nombre} completó "${op.titulo}" (${ganados}G-${empatados}E-${perdidos}P) y recaudó ${formatoDinero(premioTotal)}.`
  );

  club.presupuesto = nuevoPresupuesto;
  club.moral_hinchada = nuevaMoral;
  club.directiva_presidente = nuevaDir;
  renderResumen();
  renderHeader();

  abrirModal(
    `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-[11px] font-semibold text-emerald-400">Pretemporada Completada</p>
          <h3 class="font-display text-2xl font-bold text-white">${esc(op.titulo)}</h3>
        </div>
        <button id="btn-cerrar-res-pre" class="min-w-[44px] min-h-[44px] rounded-xl bg-panel hover:bg-slate-700 text-slate-300 text-sm">✕</button>
      </div>

      <div class="space-y-2">
        ${resultados
          .map(
            (r) => `
            <div class="px-3.5 py-2.5 rounded-xl bg-panel/75 border border-white/5 flex items-center justify-between gap-2 text-xs">
              <div class="min-w-0">
                <p class="font-semibold text-white truncate">${esc(club.nombre)} vs ${esc(r.rival)}</p>
                <p class="text-[11px] text-slate-400">${esc(r.pais)} · Media rival ${r.media}</p>
              </div>
              <span class="font-mono text-base font-bold ${r.gMios > r.gRival ? 'text-emerald-400' : r.gMios === r.gRival ? 'text-amber-300' : 'text-rose-400'} tabular-nums shrink-0">
                ${r.gMios} - ${r.gRival}
              </span>
            </div>`
          )
          .join('')}
      </div>

      <div class="grid grid-cols-3 gap-2 text-center tabular-nums">
        <div class="p-3 rounded-xl bg-emerald-950/35 border border-emerald-500/25">
          <p class="text-[10px] text-slate-400">Ingreso Total</p>
          <p class="font-mono text-sm font-bold text-emerald-300">+${formatoDinero(premioTotal)}</p>
        </div>
        <div class="p-3 rounded-xl bg-sky-950/35 border border-sky-500/25">
          <p class="text-[10px] text-slate-400">Forma Plantel</p>
          <p class="font-mono text-sm font-bold text-sky-300">+${op.formaBonus} pts</p>
        </div>
        <div class="p-3 rounded-xl bg-amber-950/35 border border-amber-500/25">
          <p class="text-[10px] text-slate-400">Prestigio Club</p>
          <p class="font-mono text-sm font-bold text-amber-300">+${repGanada} Rep</p>
        </div>
      </div>

      <button id="btn-ok-res-pre" class="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold">
        Continuar al Debut (Fecha 1)
      </button>
    </div>
    `
  );
  document.getElementById('btn-cerrar-res-pre').onclick = cerrarModal;
  document.getElementById('btn-ok-res-pre').onclick = cerrarModal;
}

function esJugadorEnCrisis(jugId, club) {
  if (!club || !jugId) return false;
  const dir = obtenerDirectivaPresidente(club);
  return dir.crisis_financiera && dir.crisis_jugadores_ids.includes(jugId);
}

function obtenerPrecioCrisisJugador(jug, club) {
  const valorBase = Number(jug?.valor || calcularValorJugador(jug?.media || 65, jug?.edad || 24));
  const clausulaBase = Math.max(100000, Number(jug?.clausula_rescision || calcularClausulaDefecto(valorBase, jug?.media || 65)));
  if (esJugadorEnCrisis(jug?.id, club)) {
    return {
      enCrisis: true,
      valor: Math.max(100000, Math.round((valorBase * 0.5) / 50000) * 50000),
      clausula: Math.max(100000, Math.round((clausulaBase * 0.5) / 50000) * 50000),
    };
  }
  return { enCrisis: false, valor: valorBase, clausula: clausulaBase };
}

function obtenerEstadoVentanaMercado(sala = state.sala, partidos = state.partidos, competiciones = state.competiciones) {
  const temp = Number(sala?.temporada_actual || 1);
  const jornada = Number(sala?.jornada_actual || 1);
  const fase = sala?.fase_estado || 'EN_CURSO';

  const compLiga = (competiciones || []).find((c) => c.codigo_externo === 'LIGA_PROFESIONAL' || c.codigo_externo === 'PRIMERA_NACIONAL');
  let maxJ = 18;
  if (compLiga && Array.isArray(partidos)) {
    const js = partidos.filter((p) => p.competicion_id === compLiga.id && p.temporada === temp).map((p) => Number(p.jornada || 1));
    if (js.length > 0) maxJ = Math.max(...js);
  }
  const mitadJ = Math.max(7, Math.ceil(maxJ / 2));

  if (fase === 'FIN_TEMPORADA') {
    return {
      abierta: false,
      nombreVentana: 'Cierre de Temporada',
      proximaVentana: `Inicio Temp. ${temp + 1}`,
      mitadJ,
      jornada,
    };
  }
  if (jornada <= 2) {
    return {
      abierta: true,
      nombreVentana: `Ventana Inicio Temp. ${temp} (J1-J2)`,
      proximaVentana: `Inicio Temp. ${temp}`,
      mitadJ,
      jornada,
    };
  }
  if (jornada >= mitadJ && jornada <= mitadJ + 1) {
    return {
      abierta: true,
      nombreVentana: `Ventana Mitad de Temporada (J${mitadJ}-J${mitadJ + 1})`,
      proximaVentana: `Mitad de Temporada (J${mitadJ})`,
      mitadJ,
      jornada,
    };
  }
  const proxima = jornada < mitadJ ? `Mitad de Temporada (J${mitadJ})` : `Inicio Temp. ${temp + 1}`;
  return {
    abierta: false,
    nombreVentana: 'Mercado Cerrado (Pre-acuerdos)',
    proximaVentana: proxima,
    mitadJ,
    jornada,
  };
}

function obtenerTraspasosPendientesSala(sala = state.sala) {
  const cfg = sala?.config_competiciones && typeof sala.config_competiciones === 'object' ? sala.config_competiciones : {};
  return Array.isArray(cfg.traspasos_pendientes) ? cfg.traspasos_pendientes : [];
}

function obtenerPrecontratosSala(sala = state.sala) {
  const cfg = sala?.config_competiciones && typeof sala.config_competiciones === 'object' ? sala.config_competiciones : {};
  return Array.isArray(cfg.precontratos) ? cfg.precontratos : [];
}

async function guardarConfigCompeticionesSala(salaId, mutator) {
  const salaActual = state.sala?.id === salaId ? state.sala : await db.cargarMundoCompleto(salaId).then((m) => m?.sala);
  const cfg = salaActual?.config_competiciones && typeof salaActual.config_competiciones === 'object'
    ? { ...salaActual.config_competiciones }
    : {};
  const nextCfg = mutator(cfg) || cfg;
  if (state.sala?.id === salaId) state.sala.config_competiciones = nextCfg;
  await db.actualizarPorId('salas', salaId, { config_competiciones: nextCfg });
  return nextCfg;
}

async function publicarNoticiaChat(salaId, club, autorNombre, mensaje, tipo = 'NEGOCIACION') {
  if (!salaId || !mensaje) return;
  const reg = {
    id: uuid(),
    sala_id: salaId,
    club_id: club?.id || null,
    autor_token: MANAGER_TOKEN,
    autor_nombre: autorNombre || 'Boletín de la Liga',
    club_nombre: club?.nombre || 'Liga Oficial',
    mensaje: String(mensaje).slice(0, 500),
    tipo,
    created_at: new Date().toISOString(),
  };
  try {
    await db.enviarChatMensaje(reg);
    if (state.sala?.id === salaId) {
      state.chatMensajes = [...(state.chatMensajes || []), reg].slice(-120);
      if (state.chatAbierto) renderChatModalSiAbierto(false);
    }
  } catch {
    // No interrumpir flujo principal si chat_liga aún no existe
  }
}

async function programarTraspasoVentana(salaId, item) {
  const registro = { id: uuid(), ...item, creado_en: new Date().toISOString() };
  await guardarConfigCompeticionesSala(salaId, (cfg) => {
    const lista = Array.isArray(cfg.traspasos_pendientes) ? cfg.traspasos_pendientes.slice() : [];
    const filtrada = lista.filter((x) => !(registro.jugador_id && x.jugador_id === registro.jugador_id));
    filtrada.push(registro);
    cfg.traspasos_pendientes = filtrada;
    return cfg;
  });
  return registro;
}

async function ejecutarTraspasosVentana(salaId, etiquetaVentana, recargarNotifs = []) {
  const mundo = await db.cargarMundoCompleto(salaId);
  if (!mundo || !mundo.sala) return 0;
  const cfg = mundo.sala.config_competiciones && typeof mundo.sala.config_competiciones === 'object'
    ? { ...mundo.sala.config_competiciones }
    : {};
  const pendientes = Array.isArray(cfg.traspasos_pendientes) ? cfg.traspasos_pendientes : [];
  if (pendientes.length === 0) return 0;

  const clubMap = new Map(mundo.clubes.map((c) => [c.id, c]));
  const jugMap = new Map(mundo.jugadores.map((j) => [j.id, j]));
  const dorsalesPorClub = new Map();
  for (const j of mundo.jugadores) {
    if (j.club_id && !j.retirado) {
      if (!dorsalesPorClub.has(j.club_id)) dorsalesPorClub.set(j.club_id, new Set());
      dorsalesPorClub.get(j.club_id).add(j.dorsal);
    }
  }
  const buscarDorsal = (cid, pref = 18) => {
    if (!dorsalesPorClub.has(cid)) dorsalesPorClub.set(cid, new Set());
    const set = dorsalesPorClub.get(cid);
    let d = Math.max(1, Number(pref || 1));
    while (set.has(d)) d++;
    set.add(d);
    return d;
  };

  const updatesJug = [];
  const nuevosJug = [];
  const fichadosSet = new Set(Array.isArray(cfg.fichados_catalogo) ? cfg.fichados_catalogo : []);
  let ejecutados = 0;

  for (const tr of pendientes) {
    const buyer = clubMap.get(tr.club_destino_id);
    if (!buyer) continue;
    const persTr = PERSONALIDADES[tr.personalidad_deseada] ? tr.personalidad_deseada : null;
    if (tr.tipo === 'CATALOGO' && tr.cat_jugador) {
      const catJ = tr.cat_jugador;
      const nombreFinal = String(tr.nombre_deseado || catJ.nombre).trim() || catJ.nombre;
      const dorsal = buscarDorsal(buyer.id, catJ.dorsal || 19);
      const sec = generarAtributosSecundarios({ nombre: nombreFinal, posicion: catJ.posicion, media: catJ.media, dorsal });
      const val = Number(catJ.valor || calcularValorJugador(catJ.media, catJ.edad));
      const newId = uuid();
      const persFinalCat = persTr || catJ.personalidad || asignarPersonalidadDefecto({ id: newId, nombre: nombreFinal, edad: catJ.edad, media: catJ.media });
      nuevosJug.push({
        id: newId,
        sala_id: salaId,
        club_id: buyer.id,
        nombre: nombreFinal,
        posicion: catJ.posicion,
        edad: catJ.edad,
        media: catJ.media,
        potencial: catJ.potencial || catJ.media,
        valor: val,
        dorsal,
        titular: false,
        en_mercado: false,
        es_canterano: false,
        retirado: false,
        pedir_continuidad: false,
        velocidad: catJ.velocidad ?? sec.velocidad,
        altura: catJ.altura ?? sec.altura,
        tecnica: catJ.tecnica ?? sec.tecnica,
        forma: 4,
        animo: 4,
        salario: Number(tr.salario || calcularSalarioEsperado(catJ.media, catJ.edad)),
        anios_contrato: clampNum(Number(tr.anios_contrato || 3), 1, 4),
        minutos_temporada: 0,
        personalidad: persFinalCat,
        max_ranuras_virtud: calcularMaxRanurasVirtud({ id: newId, media: catJ.media, potencial: catJ.potencial || catJ.media }),
        virtudes: Array.isArray(catJ.virtudes) ? catJ.virtudes : [],
        clausula_rescision: Math.max(100000, Number(tr.clausula_rescision || calcularClausulaDefecto(val, catJ.media))),
      });
      fichadosSet.add(catJ.id);
      ejecutados++;
      if (buyer.id === state.miClubId) recargarNotifs.push(`Ventana abierta: se incorporó ${nombreFinal}.`);
    } else if (tr.jugador_id) {
      const jug = jugMap.get(tr.jugador_id);
      if (!jug || jug.retirado) continue;
      const nombreFinal = String(tr.nombre_deseado || jug.nombre).trim() || jug.nombre;
      const dorsal = buscarDorsal(buyer.id, jug.dorsal || 19);
      const updJug = {
        id: jug.id,
        club_id: buyer.id,
        en_mercado: false,
        titular: false,
        pedir_continuidad: false,
        nombre: nombreFinal,
        dorsal,
        forma: 4,
        animo: 4,
        salario: Number(tr.salario || calcularSalarioEsperado(jug.media, jug.edad)),
        anios_contrato: clampNum(Number(tr.anios_contrato || 3), 1, 4),
        minutos_temporada: 0,
        clausula_rescision: Math.max(100000, Number(tr.clausula_rescision || calcularClausulaDefecto(jug.valor, jug.media))),
      };
      if (persTr) {
        updJug.personalidad = persTr;
        const dirB = obtenerDirectivaPresidente(buyer);
        buyer.directiva_presidente = {
          ...dirB,
          personalidades_jugadores: { ...(dirB.personalidades_jugadores || {}), [jug.id]: persTr },
        };
        await db.actualizarPorId('clubes', buyer.id, { directiva_presidente: buyer.directiva_presidente });
      }
      updatesJug.push(updJug);
      ejecutados++;
      if (buyer.id === state.miClubId) recargarNotifs.push(`Ventana abierta: llegó ${nombreFinal} a tu plantel.`);
    }
  }

  if (updatesJug.length > 0) await db.actualizarLote('jugadores', updatesJug);
  if (nuevosJug.length > 0) await db.insertar('jugadores', nuevosJug);
  cfg.traspasos_pendientes = [];
  cfg.fichados_catalogo = Array.from(fichadosSet);
  await db.actualizarPorId('salas', salaId, { config_competiciones: cfg });
  if (ejecutados > 0) {
    await publicarNoticiaChat(
      salaId,
      null,
      'Mercado Oficial',
      `🪟 ${etiquetaVentana}: se hicieron efectivos ${ejecutados} fichaje(s) acordados durante el cierre.`,
      'NEGOCIACION'
    );
  }
  return ejecutados;
}

const FILIAL_PARTNERS_GRANDES = [
  { codigo: 'FIL_RIV', nombre: 'River Plate (Convenio)', pais: 'Argentina', canon: 1400000, nivel: 'Élite Sudamericana' },
  { codigo: 'FIL_FLA', nombre: 'Flamengo (Convenio)', pais: 'Brasil', canon: 1650000, nivel: 'Élite Sudamericana' },
  { codigo: 'FIL_RMA', nombre: 'Real Madrid (Convenio)', pais: 'España', canon: 2100000, nivel: 'Gigante Europeo' },
  { codigo: 'FIL_MCI', nombre: 'Manchester City (Convenio)', pais: 'Inglaterra', canon: 2250000, nivel: 'Gigante Europeo' },
];

const FILIAL_PARTNERS_MENORES = [
  { codigo: 'SUB_SUR', nombre: 'Atlético Reserva del Sur', pais: 'Argentina', costoAnual: 350000, nivel: 'Primera B Metro' },
  { codigo: 'SUB_FED', nombre: 'Deportivo Cantera Federal', pais: 'Argentina', costoAnual: 420000, nivel: 'Torneo Federal A' },
  { codigo: 'SUB_URU', nombre: 'Juventud Oriental B', pais: 'Uruguay', costoAnual: 500000, nivel: 'Segunda Uruguay' },
];

function esJugadorCedidoAFilial(jugId, club) {
  if (!club || !jugId) return false;
  return obtenerDirectivaPresidente(club).cedidos_a_filial.includes(jugId);
}

function esJugadorPrestamoRecibido(jug, club) {
  if (!club || !jug?.id) return false;
  const est = normalizarEstadioConfig(club);
  const ids = Array.isArray(est.filial?.prestamos_recibidos_ids) ? est.filial.prestamos_recibidos_ids : [];
  return ids.includes(jug.id);
}

async function negociarConvenioFilial(tipo, partnerCodigo) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !state.sala) return;
  const estCfg = normalizarEstadioConfig(club);
  if (estCfg.filial) {
    toast('Tu club ya posee un convenio filial activo. Rescíndelo primero si quieres cambiar.', 'error');
    return;
  }

  let filialObj = null;
  let deltaCaja = 0;
  let concepto = '';
  if (tipo === 'FILIAL_DE') {
    const p = FILIAL_PARTNERS_GRANDES.find((x) => x.codigo === partnerCodigo);
    if (!p) return;
    filialObj = {
      tipo: 'FILIAL_DE',
      partner_codigo: p.codigo,
      partner_nombre: p.nombre,
      partner_pais: p.pais,
      canon_anual: p.canon,
      temporada_inicio: state.sala.temporada_actual,
      ultimo_pago_temp: state.sala.temporada_actual,
      prestamos_recibidos_ids: [],
    };
    deltaCaja = p.canon;
    concepto = `Convenio filial recibido de ${p.nombre}`;
  } else {
    const p = FILIAL_PARTNERS_MENORES.find((x) => x.codigo === partnerCodigo);
    if (!p) return;
    if (club.presupuesto < p.costoAnual) {
      toast(`Necesitas ${formatoDinero(p.costoAnual)} para solventar tu club filial menor.`, 'error');
      return;
    }
    filialObj = {
      tipo: 'TIENE_FILIAL',
      partner_codigo: p.codigo,
      partner_nombre: p.nombre,
      partner_pais: p.pais,
      canon_anual: p.costoAnual,
      temporada_inicio: state.sala.temporada_actual,
      ultimo_pago_temp: state.sala.temporada_actual,
      prestamos_recibidos_ids: [],
    };
    deltaCaja = -p.costoAnual;
    concepto = `Creación de club filial ${p.nombre}`;
  }

  estCfg.filial = filialObj;
  await db.actualizarPorId('clubes', club.id, {
    presupuesto: (club.presupuesto || 0) + deltaCaja,
    estadio_config: estCfg,
  });
  await registrarMovimientoFinanciero(club.id, 'FILIAL_CONVENIO', deltaCaja, concepto);
  await persistirHitoClub(club.id, 'LOGRO', {
    codigo: 'CONVENIO_FILIAL',
    detalle: filialObj.partner_nombre,
    temporada: state.sala.temporada_actual,
  });
  await publicarNoticiaChat(
    state.sala.id,
    club,
    'Boletín Institucional',
    `🤝 CONVENIO FILIAL: ${club.nombre} firmó acuerdo con ${filialObj.partner_nombre} (${tipo === 'FILIAL_DE' ? `recibe ${formatoDinero(filialObj.canon_anual)}/año y cesiones` : 'desarrollo de juveniles'}).`,
    'NEGOCIACION'
  );
  await abrirSala(state.sala.id);
  toast(`Convenio firmado con ${filialObj.partner_nombre}`);
}

async function pedirCesionGratuitaFilial() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !state.sala) return;
  const estCfg = normalizarEstadioConfig(club);
  if (estCfg.filial?.tipo !== 'FILIAL_DE') return;

  const actuales = Array.isArray(estCfg.filial.prestamos_recibidos_ids)
    ? estCfg.filial.prestamos_recibidos_ids.filter((id) => state.jugadores.some((j) => j.id === id && j.club_id === club.id && !j.retirado))
    : [];
  if (actuales.length >= 2) {
    toast('Ya tienes el máximo de 2 juveniles cedidos gratis esta temporada.', 'error');
    return;
  }

  const posiciones = ['DEF', 'MED', 'DEL', 'MED'];
  const pos = posiciones[Math.floor(Math.random() * posiciones.length)];
  const edad = 18 + Math.floor(Math.random() * 3);
  const media = 68 + Math.floor(Math.random() * 6);
  const potencial = Math.min(91, media + 12);
  const nom = `${NOMBRES_ESTANDAR[Math.floor(Math.random() * NOMBRES_ESTANDAR.length)]} ${
    APELLIDOS_ESTANDAR[Math.floor(Math.random() * APELLIDOS_ESTANDAR.length)]
  }`;
  const usados = new Set(state.jugadores.filter((j) => j.club_id === club.id).map((j) => j.dorsal));
  let dorsal = 32;
  while (usados.has(dorsal)) dorsal++;
  const sec = generarAtributosSecundarios({ nombre: nom, posicion: pos, media, dorsal });
  const nuevoId = uuid();
  const cedido = {
    id: nuevoId,
    sala_id: state.sala.id,
    club_id: club.id,
    nombre: `${nom} (Ced.)`,
    posicion: pos,
    edad,
    media,
    potencial,
    valor: calcularValorJugador(media, edad),
    dorsal,
    titular: false,
    en_mercado: false,
    es_canterano: false,
    retirado: false,
    pedir_continuidad: false,
    velocidad: sec.velocidad,
    altura: sec.altura,
    tecnica: sec.tecnica,
    forma: 4,
    animo: 4,
    salario: 5000,
    anios_contrato: 1,
    minutos_temporada: 0,
    clausula_rescision: 99000000,
  };

  estCfg.filial.prestamos_recibidos_ids = [...actuales, nuevoId];
  await db.insertar('jugadores', cedido);
  await db.actualizarPorId('clubes', club.id, { estadio_config: estCfg });
  await abrirSala(state.sala.id);
  toast(`${cedido.nombre} (${pos} · ${media} MED) llegó cedido gratis desde ${estCfg.filial.partner_nombre}.`);
}

async function enviarJugadorAFilial(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jug) return;
  const estCfg = normalizarEstadioConfig(club);
  if (estCfg.filial?.tipo !== 'TIENE_FILIAL') {
    toast('Necesitas tener un club filial menor en Finanzas.', 'error');
    return;
  }
  if (jug.edad > 22) {
    toast('Solo puedes enviar juveniles Sub-22 al club filial.', 'error');
    return;
  }
  const activosCampo = state.jugadores.filter(
    (j) => j.club_id === club.id && !j.retirado && !esJugadorCedidoAFilial(j.id, club)
  );
  if (activosCampo.length <= 12) {
    toast('Necesitas mantener al menos 12 futbolistas disponibles en el primer equipo.', 'error');
    return;
  }
  const dir = obtenerDirectivaPresidente(club);
  if (dir.cedidos_a_filial.includes(jug.id)) return;
  if (dir.cedidos_a_filial.length >= 4) {
    toast('Máximo 4 juveniles cedidos simultáneamente al filial.', 'error');
    return;
  }
  const nuevaDir = { ...dir, cedidos_a_filial: [...dir.cedidos_a_filial, jug.id] };
  await Promise.all([
    db.actualizarPorId('jugadores', jug.id, { titular: false }),
    db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDir }),
  ]);
  await abrirSala(state.sala.id);
  toast(`${jug.nombre} enviado a ${estCfg.filial.partner_nombre} para sumar minutos.`);
}

async function rescatarJugadorDeFilial(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const dir = obtenerDirectivaPresidente(club);
  const nuevaDir = { ...dir, cedidos_a_filial: dir.cedidos_a_filial.filter((id) => id !== jugadorId) };
  await db.actualizarPorId('clubes', club.id, { directiva_presidente: nuevaDir });
  await abrirSala(state.sala.id);
  toast('Juvenil reincorporado al primer equipo.');
}

async function rescindirConvenioFilial() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const estCfg = normalizarEstadioConfig(club);
  const dir = obtenerDirectivaPresidente(club);
  delete estCfg.filial;
  const nuevaDir = { ...dir, cedidos_a_filial: [] };
  await db.actualizarPorId('clubes', club.id, { estadio_config: estCfg, directiva_presidente: nuevaDir });
  await abrirSala(state.sala.id);
  toast('Convenio de club filial finalizado.');
}

const PARES_CLASICOS_AR = [
  ['BOCA', 'RIVER'],
  ['RACING', 'INDEPENDIENTE'],
  ['SAN_LORENZO', 'HURACAN'],
  ['ROSARIO', 'NEWELLS'],
  ['ESTUDIANTES', 'GIMNASIA'],
  ['BANFIELD', 'LANUS'],
  ['COLON', 'UNION'],
  ['BELGRANO', 'TALLERES'],
  ['ATL_TUCUMAN', 'SAN_MARTIN_T'],
  ['ARGENTINOS', 'PLATENSE'],
  ['VELEZ', 'FERRO'],
  ['CHACARITA', 'ATLANTA'],
  ['QUILMES', 'ARSENAL'],
  ['GODOY_CRUZ', 'SAN_MARTIN_SJ'],
];

function esPartidoClasico(clubA, clubB) {
  if (!clubA || !clubB) return false;
  if (clubA.es_humano && clubB.es_humano) return true;
  const a = String(clubA.codigo_externo || clubA.nombre || '').toUpperCase();
  const b = String(clubB.codigo_externo || clubB.nombre || '').toUpperCase();
  return PARES_CLASICOS_AR.some(
    ([x, y]) => (a.includes(x) && b.includes(y)) || (a.includes(y) && b.includes(x))
  );
}

function obtenerIncentivosClub(club) {
  return obtenerDirectivaPresidente(club).incentivos;
}

async function guardarIncentivosClub(incentivosPatch) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const dir = obtenerDirectivaPresidente(club);
  const nuevos = {
    ascenso: Math.max(0, Math.round(Number(incentivosPatch.ascenso ?? dir.incentivos.ascenso ?? 0))),
    copas: Math.max(0, Math.round(Number(incentivosPatch.copas ?? dir.incentivos.copas ?? 0))),
    titulo: Math.max(0, Math.round(Number(incentivosPatch.titulo ?? dir.incentivos.titulo ?? 0))),
    clasicos: Math.max(0, Math.round(Number(incentivosPatch.clasicos ?? dir.incentivos.clasicos ?? 0))),
  };
  await db.actualizarPorId('clubes', club.id, {
    directiva_presidente: { ...dir, incentivos: nuevos },
  });
  await abrirSala(state.sala.id);
  toast('Premios e incentivos por objetivos actualizados.');
}

async function generarEventosAleatoriosLeves(salaId, jornadaNueva, clubesMundo, notifs = []) {
  if (!jornadaNueva || jornadaNueva % 3 !== 0) return [];
  const elegibles = clubesMundo.filter((c) => c.es_humano || c.pais === 'Argentina');
  if (elegibles.length === 0) return [];

  const humanos = elegibles.filter((c) => c.es_humano);
  const objetivos = [];
  if (humanos.length > 0) objetivos.push(humanos[Math.floor(Math.random() * humanos.length)]);
  const cpus = elegibles.filter((c) => !c.es_humano);
  if (cpus.length > 0 && Math.random() < 0.7) objetivos.push(cpus[Math.floor(Math.random() * cpus.length)]);

  const catalogoEventos = [
    { tipo: 'BONO', titulo: 'Bono comercial de TV', deltaCaja: 280000, deltaMoral: 2, texto: 'recibió un ingreso extra por derechos televisivos (+$280K).' },
    { tipo: 'BANDERAZO', titulo: 'Banderazo de la hinchada', deltaCaja: 0, deltaMoral: 6, texto: 'vivió un gran banderazo previo a la fecha (+6 Moral Hinchada).' },
    { tipo: 'MULTA', titulo: 'Multa leve disciplinaria', deltaCaja: -150000, deltaMoral: -2, texto: 'fue sancionado con una multa menor por uso de pirotecnia (-$150K).' },
    { tipo: 'ESCUELA', titulo: 'Jornada de puertas abiertas', deltaCaja: 120000, deltaMoral: 4, texto: 'sumó socios y entusiasmo en una práctica abierta (+$120K · +4 Moral).' },
  ];

  const updatesClubes = [];
  const movs = [];
  const eventosResumen = [];

  for (const club of objetivos) {
    const ev = catalogoEventos[Math.floor(Math.random() * catalogoEventos.length)];
    const moralNueva = clampNum(normalizarMoralHinchada(club) + ev.deltaMoral, 15, 100);
    const nuevoPres = (club.presupuesto || 0) + ev.deltaCaja;
    updatesClubes.push({ id: club.id, presupuesto: nuevoPres, moral_hinchada: moralNueva });
    if (ev.deltaCaja !== 0 && club.es_humano) {
      movs.push(crearMovimiento(salaId, club.id, state.sala?.temporada_actual || 1, 'EVENTO_LIGA', ev.titulo, ev.deltaCaja));
    }
    const linea = `J${jornadaNueva}: ${club.nombre} ${ev.texto}`;
    eventosResumen.push({ jornada: jornadaNueva, club_id: club.id, club: club.nombre, titulo: ev.titulo, texto: linea });
    if (club.id === state.miClubId) notifs.push(`${ev.titulo}: ${club.nombre} ${ev.texto}`);
  }

  if (updatesClubes.length > 0) await db.actualizarLote('clubes', updatesClubes);
  if (movs.length > 0) await db.insertar('movimientos_financieros', movs);
  if (eventosResumen.length > 0) {
    await guardarConfigCompeticionesSala(salaId, (cfg) => {
      const prev = Array.isArray(cfg.ultimos_eventos) ? cfg.ultimos_eventos : [];
      cfg.ultimos_eventos = [...eventosResumen, ...prev].slice(0, 8);
      return cfg;
    });
    await publicarNoticiaChat(
      salaId,
      null,
      'Boletín de la Liga',
      `📰 ${eventosResumen[0].texto}`,
      'MENSAJE'
    );
  }
  return eventosResumen;
}

function obtenerPeorCpuSegundaEnCurso(mundo) {
  const compSeg = (mundo.competiciones || []).find((c) => c.codigo_externo === 'PRIMERA_NACIONAL');
  if (!compSeg) return null;
  const clubesMap = new Map((mundo.clubes || []).map((c) => [c.id, c]));
  const partsSeg = (mundo.participantes || []).filter((p) => {
    const c = clubesMap.get(p.club_id);
    return p.competicion_id === compSeg.id && c && !c.es_humano;
  });
  if (partsSeg.length > 0) {
    const ordenados = ordenarTabla(partsSeg);
    const peorRow = ordenados[ordenados.length - 1];
    return clubesMap.get(peorRow.club_id) || null;
  }
  const cpusSeg = (mundo.clubes || []).filter((c) => !c.es_humano && c.liga_id === compSeg.id);
  return cpusSeg[cpusSeg.length - 1] || null;
}

async function unirseEnCursoComoPresidente(salaId, nombrePresidente = 'Presidente') {
  const mundo = await db.cargarMundoCompleto(salaId);
  if (!mundo || !mundo.sala || mundo.sala.fase_estado === 'LOBBY') return null;

  const existente = mundo.clubes.find((c) => c.manager_token === MANAGER_TOKEN);
  if (existente) return existente;

  const peorCpu = obtenerPeorCpuSegundaEnCurso(mundo);
  if (!peorCpu) {
    toast('No hay clubes CPU disponibles en Segunda División para tomar el mando.', 'error');
    return null;
  }

  const presNombre = String(nombrePresidente || '').trim() || 'Presidente';
  const dir = obtenerDirectivaPresidente(peorCpu);
  const hitos = registrarHitoEnObj(dir.hitos_presidente, 'LOGRO', {
    codigo: 'RESCATE_EN_CURSO',
    detalle: `${peorCpu.nombre} en Temp. ${mundo.sala.temporada_actual}`,
    temporada: mundo.sala.temporada_actual,
  });
  guardarHitosLocales(MANAGER_TOKEN, hitos);

  const dtNorm = normalizarEntrenadorClub(peorCpu);
  const dtEstrellas = Math.max(2, dtNorm.estrellas || 2);
  const dtAct = { ...dtNorm, estrellas: dtEstrellas };

  await db.actualizarPorId('clubes', peorCpu.id, {
    es_humano: true,
    manager_token: MANAGER_TOKEN,
    manager_nombre: presNombre,
    dt_estrellas: dtEstrellas,
    entrenador: dtAct,
    directiva_presidente: { ...dir, hitos_presidente: hitos },
  });

  state.miClubId = peorCpu.id;
  state.tab = 'club';
  state.clubSubtab = 'editor';
  safeLocalStorageSet('pcf2001_mi_club_id', peorCpu.id);
  safeLocalStorageSet('pcf2001_sala_id', salaId);

  await publicarNoticiaChat(
    salaId,
    { id: peorCpu.id, nombre: peorCpu.nombre },
    'Boletín de la Liga',
    `👔 NUEVO PRESIDENTE: ${presNombre} asumió la conducción de ${peorCpu.nombre} en Primera Nacional (Temp. ${mundo.sala.temporada_actual}).`,
    'MENSAJE'
  );
  await abrirSala(salaId);
  toast(`¡Asumiste como Presidente de ${peorCpu.nombre} en Primera Nacional! Personaliza tu club.`);
  return peorCpu;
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

function construirClubHumano({ salaId, nombreClub, estadio, apodoHinchada, nombreManager, nombreDt, colorPrimario, colorSecundario, asignarToken = true }) {
  const clubId = uuid();
  const p = colorPrimario || '#10b981';
  const s = colorSecundario || '#ffffff';
  const presNombre = String(nombreManager || '').trim() || 'Presidente';
  const dtNombre = String(nombreDt || '').trim() || 'Carlos Navarro';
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
      nombre: dtNombre,
      nacionalidad: 'Argentina',
      estrellas: 2,
      estilo_preferido: 'EQUILIBRADO',
    },
    dt_nombre: dtNombre,
    dt_estrellas: 2,
    dt_estilo: 'EQUILIBRADO',
    dt_plan_cambios: 'CONSERVADOR',
    directiva_presidente: {
      continuidad_ids: [],
      plan_cambios: 'CONSERVADOR',
      fechas_negativo: 0,
      crisis_financiera: false,
      crisis_jugadores_ids: [],
      incentivos: { ascenso: 0, copas: 0, titulo: 0, clasicos: 0 },
      bono_reputacion: 0,
      cedidos_a_filial: [],
      hitos_presidente: asignarToken
        ? registrarHitoEnObj(cargarHitosLocales(MANAGER_TOKEN), 'LOGRO', {
            codigo: 'PRIMER_CLUB',
            detalle: nombreClub.trim() || 'Atlético Fundador',
            temporada: 1,
          })
        : normalizarHitosObject(null),
    },
    es_humano: true,
    tactica: '4-4-2',
    estilo_juego: 'EQUILIBRADO',
    moral_hinchada: 65,
    manager_token: asignarToken ? MANAGER_TOKEN : 'amigo_' + clubId.slice(0, 8),
    manager_nombre: presNombre,
    listo_siguiente_jornada: false,
    created_at: new Date().toISOString(),
  };

  const plantilla = generarPlantillaEstandar18(salaId, clubId);
  return { club, plantilla };
}

async function crearSalaConClubNuevo({ nombreSala, codigoSala, nombreClub, estadio, apodoHinchada, nombreManager, nombreDt, colorPrimario, colorSecundario }) {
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
      creador_token: MANAGER_TOKEN,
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
    nombreDt,
    colorPrimario,
    colorSecundario,
    asignarToken: true,
  });

  await db.insertar('salas', nuevaSala);
  await db.insertar('clubes', club);
  await db.insertar('jugadores', plantilla);

  quitarSalaOcultaLocal(salaId);
  safeLocalStorageSet('pcf2001_mi_club_id', club.id);
  safeLocalStorageSet('pcf2001_sala_id', salaId);
  state.miClubId = club.id;

  await abrirSala(salaId);
  toast(`Sala ${codigo} creada. Inscribe amigos o inicia la liga.`);
}

async function inscribirClubEnSalaLobby({ nombreClub, estadio, apodoHinchada, nombreManager, nombreDt, colorPrimario, colorSecundario, asignarToken = true }) {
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
    nombreDt,
    colorPrimario,
    colorSecundario,
    asignarToken,
  });

  await db.insertar('clubes', club);
  await db.insertar('jugadores', plantilla);

  if (asignarToken) {
    safeLocalStorageSet('pcf2001_mi_club_id', club.id);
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
      dt_nombre: `DT ${rawClub.nombre.split(' ')[0]}`,
      dt_estrellas: rawClub.division === 'PRIMERA' ? 2 : 1,
      dt_estilo: 'EQUILIBRADO',
      dt_plan_cambios: 'CONSERVADOR',
      directiva_presidente: { continuidad_ids: [], plan_cambios: 'CONSERVADOR' },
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
      const valorBase = calcularValorJugador(p.media, p.edad);
      jugadoresNuevos.push({
        id: uuid(),
        sala_id: salaId,
        club_id: clubId,
        nombre: p.nombre,
        posicion: p.posicion,
        edad: p.edad,
        media: p.media,
        potencial: p.potencial,
        valor: valorBase,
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
        clausula_rescision: calcularClausulaDefecto(valorBase, p.media),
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
      dt_nombre: catClub.entrenador?.nombre || `DT ${catClub.nombre}`,
      dt_estrellas: catClub.entrenador?.estrellas || 3,
      dt_estilo: catClub.entrenador?.estilo_preferido || 'EQUILIBRADO',
      dt_plan_cambios: 'CONSERVADOR',
      directiva_presidente: { continuidad_ids: [], plan_cambios: 'CONSERVADOR' },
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
        clausula_rescision: 0,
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
      clausula_rescision: 0,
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
  quitarSalaOcultaLocal(salaId);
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
  state.ofertas = mundo.ofertas_mercado || mundo.ofertas_fichajes || [];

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
    safeLocalStorageSet('pcf2001_mi_club_id', clubPorToken.id);
  } else if (state.sala.fase_estado !== 'LOBBY') {
    const asumido = await unirseEnCursoComoPresidente(salaId, 'Presidente');
    if (asumido) return;
  } else if (!state.clubes.some((c) => c.id === state.miClubId)) {
    state.miClubId = state.clubes.find((c) => c.es_humano)?.id || state.clubes.find((c) => c.liga_id)?.id || state.clubes[0]?.id || null;
  }

  if (!state.competiciones.some((c) => c.id === state.competicionActivaId)) {
    state.competicionActivaId = state.competiciones[0]?.id || null;
  }

  state.editorDraft = null;
  state.tacticaSeleccionadoId = null;
  safeLocalStorageSet('pcf2001_sala_id', salaId);
  if (clubPorToken || state.sala?.config_competiciones?.creador_token === MANAGER_TOKEN) {
    registrarPartidaGuardada(state.sala, clubPorToken || state.clubes.find((c) => c.id === state.miClubId));
  }
  suscribirRealtimeSala(salaId);
  iniciarRelojSala();
  renderizarTodo();
  if (state.chatAbierto) renderChatModalSiAbierto();
  if (state.alertaCarpetaMostradaSalaId !== salaId) {
    state.alertaCarpetaMostradaSalaId = salaId;
    const alertasCarpeta = evaluarAlertasCarpetaDeseados();
    if (alertasCarpeta.length > 0) {
      toast(`Carpeta de Deseados: ${alertasCarpeta.length} alerta(s) (${alertasCarpeta[0].detalle})`);
    }
  }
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
      .on('postgres_changes', { event: '*', schema: 'public', table: 'ofertas_mercado', filter: `sala_id=eq.${salaId}` }, () => abrirSala(salaId))
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_liga', filter: `sala_id=eq.${salaId}` }, (payload) => {
        recibirMensajeChatRealtime(payload?.new);
      })
      .subscribe();
}

async function salirDeSala(salaId) {
  if (!salaId) return;
  const partida = (state.misPartidas || []).find((p) => p.sala_id === salaId);
  const ok = await abrirModalConfirmacion({
    titulo: 'Salir de la Sala',
    mensaje: `¿Deseas abandonar "${partida?.nombre_sala || 'esta liga'}"? Tu club (${partida?.club_nombre || 'actual'}) volverá a ser controlado por la CPU y podrás volver cuando quieras con el código.`,
    textoConfirmar: 'Salir y ceder a CPU',
    peligroso: false,
  });
  if (!ok) return;

  let miClubEnSala = state.sala?.id === salaId
    ? state.clubes.find((c) => c.manager_token === MANAGER_TOKEN)
    : null;

  if (!miClubEnSala) {
    if (USAR_SUPABASE) {
      const { data } = await sbClient
        .from('clubes')
        .select('*')
        .eq('sala_id', salaId)
        .eq('manager_token', MANAGER_TOKEN)
        .maybeSingle();
      miClubEnSala = data || null;
    } else {
      await hidratarLocalDB();
      const store = leerLocalDB();
      miClubEnSala = (store.clubes || []).find((c) => c.sala_id === salaId && c.manager_token === MANAGER_TOKEN) || null;
    }
  }

  if (miClubEnSala) {
    const presNombre = miClubEnSala.manager_nombre || 'Presidente';
    await db.actualizarPorId('clubes', miClubEnSala.id, {
      es_humano: false,
      manager_token: null,
      manager_nombre: null,
      listo_siguiente_jornada: false,
    });
    await publicarNoticiaChat(
      salaId,
      { id: miClubEnSala.id, nombre: miClubEnSala.nombre },
      'Boletín de la Liga',
      `🚪 SALIDA DE SALA: ${presNombre} dejó la presidencia de ${miClubEnSala.nombre}. El club vuelve a control de la CPU.`,
      'MENSAJE'
    );
  }

  quitarPartidaGuardadaLocal(salaId);
  if (state.sala?.id === salaId) {
    if (USAR_SUPABASE && sbClient && state.realtimeChannel) {
      sbClient.removeChannel(state.realtimeChannel);
      state.realtimeChannel = null;
    }
    state.sala = null;
    state.miClubId = null;
    localStorage.removeItem('pcf2001_sala_id');
    localStorage.removeItem('pcf2001_mi_club_id');
  }
  toast('Saliste de la sala. Tu club volvió a la CPU.');
  renderizarTodo();
}

async function eliminarLigaGuardada(salaId) {
  if (!salaId) return;
  const partida = (state.misPartidas || []).find((p) => p.sala_id === salaId);
  const ok = await abrirModalConfirmacion({
    titulo: 'Eliminar Liga Definitivamente',
    mensaje: `Esta acción borrará por completo la liga "${partida?.nombre_sala || 'seleccionada'}", sus clubes, partidos, historial y fichajes en la base de datos. No se puede deshacer.`,
    textoConfirmar: 'Eliminar Definitivamente',
    peligroso: true,
  });
  if (!ok) return;

  try {
    await db.eliminarSala(salaId);
    if (state.sala?.id === salaId) {
      if (USAR_SUPABASE && sbClient && state.realtimeChannel) {
        sbClient.removeChannel(state.realtimeChannel);
        state.realtimeChannel = null;
      }
      state.sala = null;
      state.miClubId = null;
      localStorage.removeItem('pcf2001_sala_id');
      localStorage.removeItem('pcf2001_mi_club_id');
    }
    toast('Liga eliminada definitivamente.');
    renderizarTodo();
  } catch (err) {
    toast(err?.message || 'No se pudo eliminar la liga.', 'error');
  }
}

async function limpiarSalaReciente(salaId, nombreSala = '') {
  if (!salaId) return;
  const esLocalOnly = !USAR_SUPABASE;
  const ok = await abrirModalConfirmacion({
    titulo: esLocalOnly ? 'Eliminar Sala Local' : 'Limpiar Sala de la Lista',
    mensaje: esLocalOnly
      ? `Se borrará por completo la sala "${nombreSala || 'seleccionada'}" del almacenamiento local para liberar espacio.`
      : `Se quitará "${nombreSala || 'esta sala'}" de tu lista reciente y, si dirigías un club allí, volverá a control de la CPU.`,
    textoConfirmar: esLocalOnly ? 'Eliminar Sala' : 'Limpiar Sala',
    peligroso: esLocalOnly,
  });
  if (!ok) return;

  try {
    if (esLocalOnly) {
      await db.eliminarSala(salaId);
    } else {
      const { data: miClub } = await sbClient
        .from('clubes')
        .select('id,nombre,manager_nombre')
        .eq('sala_id', salaId)
        .eq('manager_token', MANAGER_TOKEN)
        .maybeSingle();
      if (miClub) {
        await db.actualizarPorId('clubes', miClub.id, {
          es_humano: false,
          manager_token: null,
          manager_nombre: null,
          listo_siguiente_jornada: false,
        });
      }
      quitarPartidaGuardadaLocal(salaId);
      agregarSalasOcultasLocal(salaId);
    }
    if (state.sala?.id === salaId) {
      state.sala = null;
      state.miClubId = null;
      localStorage.removeItem('pcf2001_sala_id');
      localStorage.removeItem('pcf2001_mi_club_id');
    }
    toast('Sala limpiada.');
    renderizarTodo();
  } catch (err) {
    toast(err?.message || 'No se pudo limpiar la sala.', 'error');
  }
}

async function limpiarTodasLasSalasPrevias(salasVisibles = []) {
  const esLocalOnly = !USAR_SUPABASE;
  const ok = await abrirModalConfirmacion({
    titulo: 'Limpiar Todas las Salas Previas',
    mensaje: esLocalOnly
      ? 'Se eliminarán todas las salas y partidas guardadas localmente, liberando por completo el almacenamiento del navegador.'
      : 'Se limpiarán todas las salas previamente abiertas de tu historial y Salas Recientes (si dirigías clubes allí, volverán a control de la CPU).',
    textoConfirmar: 'Limpiar Todo',
    peligroso: true,
  });
  if (!ok) return;

  try {
    if (USAR_SUPABASE) {
      const idsSalas = [
        ...new Set([
          ...(state.misPartidas || []).map((p) => p.sala_id),
          ...(salasVisibles || []).map((s) => s.id),
        ]),
      ].filter(Boolean);
      const { data: misClubes } = await sbClient
        .from('clubes')
        .select('id')
        .eq('manager_token', MANAGER_TOKEN);
      if (Array.isArray(misClubes) && misClubes.length > 0) {
        await db.actualizarLote(
          'clubes',
          misClubes.map((c) => ({
            id: c.id,
            es_humano: false,
            manager_token: null,
            manager_nombre: null,
            listo_siguiente_jornada: false,
          }))
        );
      }
      agregarSalasOcultasLocal(idsSalas);
    }
    await db.limpiarTodasLasSalasLocales();
    state.sala = null;
    state.miClubId = null;
    toast('Se limpiaron todas las salas previamente abiertas.');
    renderizarTodo();
  } catch (err) {
    toast(err?.message || 'No se pudieron limpiar las salas.', 'error');
  }
}

function obtenerVotacionesPresidenciaSala(sala = state.sala) {
  const cfg = sala?.config_competiciones && typeof sala.config_competiciones === 'object' ? sala.config_competiciones : {};
  return Array.isArray(cfg.votaciones_presidencia) ? cfg.votaciones_presidencia : [];
}

async function ejecutarTransferenciaPresidencia(votacion) {
  if (!state.sala || !votacion) return;
  const origen = state.clubes.find((c) => c.id === votacion.club_origen_id);
  const destino = state.clubes.find((c) => c.id === votacion.club_destino_id);
  if (!destino || (destino.es_humano && destino.manager_token && destino.manager_token !== votacion.solicitante_token)) {
    toast('El club solicitado ya no está disponible para cambio.', 'error');
    return;
  }

  const updates = [];
  if (origen && origen.id !== destino.id && origen.manager_token === votacion.solicitante_token) {
    updates.push({
      id: origen.id,
      es_humano: false,
      manager_token: null,
      manager_nombre: null,
      listo_siguiente_jornada: false,
    });
  }
  updates.push({
    id: destino.id,
    es_humano: true,
    manager_token: votacion.solicitante_token,
    manager_nombre: votacion.solicitante_nombre || 'Presidente',
  });

  await db.actualizarLote('clubes', updates);

  if (votacion.solicitante_token === MANAGER_TOKEN) {
    state.miClubId = destino.id;
    safeLocalStorageSet('pcf2001_mi_club_id', destino.id);
  }

  await publicarNoticiaChat(
    state.sala.id,
    { id: destino.id, nombre: destino.nombre },
    'Boletín de la Liga',
    `✅ CAMBIO PRESIDENCIAL APROBADO: ${votacion.solicitante_nombre} dejó ${votacion.club_origen_nombre || 'su club'} y asumió como Presidente de ${destino.nombre}.`,
    'MENSAJE'
  );
}

async function solicitarCambioPresidencia(clubDestinoId, nombreManager = '') {
  if (!state.sala) return;
  const clubDestino = state.clubes.find((c) => c.id === clubDestinoId);
  const miClubActual =
    state.clubes.find((c) => c.id === state.miClubId && c.manager_token === MANAGER_TOKEN) ||
    state.clubes.find((c) => c.manager_token === MANAGER_TOKEN);
  if (!clubDestino || !miClubActual) return;

  if (clubDestino.es_humano && clubDestino.manager_token && clubDestino.manager_token !== MANAGER_TOKEN) {
    toast('Ese club ya tiene un Presidente humano.', 'error');
    return;
  }

  const activas = obtenerVotacionesPresidenciaSala().filter((v) => v.estado === 'ACTIVA');
  if (activas.some((v) => v.solicitante_token === MANAGER_TOKEN)) {
    toast('Ya tienes una solicitud de cambio presidencial en votación.', 'error');
    return;
  }

  const otrosHumanos = state.clubes.filter(
    (c) => c.es_humano && c.manager_token && c.manager_token !== MANAGER_TOKEN
  );
  const elegibles = [...new Set(otrosHumanos.map((c) => c.manager_token))];
  const presNombre = String(nombreManager || miClubActual.manager_nombre || 'Presidente').trim() || 'Presidente';

  const nuevaVotacion = {
    id: uuid(),
    solicitante_token: MANAGER_TOKEN,
    solicitante_nombre: presNombre,
    club_origen_id: miClubActual.id,
    club_origen_nombre: miClubActual.nombre,
    club_destino_id: clubDestino.id,
    club_destino_nombre: clubDestino.nombre,
    votos: {},
    elegibles,
    estado: 'ACTIVA',
    creada_jornada: Number(state.sala.jornada_actual || 1),
    created_at: new Date().toISOString(),
  };

  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    const lista = Array.isArray(cfg.votaciones_presidencia) ? cfg.votaciones_presidencia : [];
    cfg.votaciones_presidencia = [nuevaVotacion, ...lista].slice(0, 15);
    return cfg;
  });

  await publicarNoticiaChat(
    state.sala.id,
    { id: miClubActual.id, nombre: miClubActual.nombre },
    'Boletín de la Liga',
    `🗳️ VOTACIÓN DE PRESIDENCIA: ${presNombre} solicita dejar ${miClubActual.nombre} para presidir ${clubDestino.nombre}. Los demás presidentes pueden votar en Resumen.`,
    'MENSAJE'
  );

  await abrirSala(state.sala.id);
  toast(`Solicitud enviada a votación por ${clubDestino.nombre} (se requiere mayoría de ${Math.floor(elegibles.length / 2) + 1}).`);
}

async function votarCambioPresidencia(votacionId, decision) {
  if (!state.sala) return;
  let votacionFinal = null;
  let resultadoNuevo = null;

  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    const lista = Array.isArray(cfg.votaciones_presidencia) ? cfg.votaciones_presidencia.slice() : [];
    const idx = lista.findIndex((v) => v.id === votacionId && v.estado === 'ACTIVA');
    if (idx === -1) return cfg;

    const v = { ...lista[idx], votos: { ...(lista[idx].votos || {}) } };
    if (v.solicitante_token === MANAGER_TOKEN) return cfg;

    v.votos[MANAGER_TOKEN] = decision === 'SI' ? 'SI' : 'NO';

    const elegiblesAct = Array.isArray(v.elegibles) && v.elegibles.length > 0
      ? v.elegibles
      : [
          ...new Set(
            state.clubes
              .filter((c) => c.es_humano && c.manager_token && c.manager_token !== v.solicitante_token)
              .map((c) => c.manager_token)
          ),
        ];
    v.elegibles = elegiblesAct;

    const siCount = Object.values(v.votos).filter((x) => x === 'SI').length;
    const noCount = Object.values(v.votos).filter((x) => x === 'NO').length;
    const mayoria = Math.floor(Math.max(1, elegiblesAct.length) / 2) + 1;

    if (siCount >= mayoria) {
      v.estado = 'APROBADA';
      resultadoNuevo = 'APROBADA';
    } else if (noCount > elegiblesAct.length - mayoria) {
      v.estado = 'RECHAZADA';
      resultadoNuevo = 'RECHAZADA';
    }

    lista[idx] = v;
    votacionFinal = v;
    cfg.votaciones_presidencia = lista;
    return cfg;
  });

  if (!votacionFinal) return;

  if (resultadoNuevo === 'APROBADA') {
    await ejecutarTransferenciaPresidencia(votacionFinal);
    toast(`Votación aprobada: ${votacionFinal.solicitante_nombre} asume en ${votacionFinal.club_destino_nombre}.`);
  } else if (resultadoNuevo === 'RECHAZADA') {
    await publicarNoticiaChat(
      state.sala.id,
      null,
      'Boletín de la Liga',
      `❌ VOTACIÓN RECHAZADA: La liga rechazó el pase presidencial de ${votacionFinal.solicitante_nombre} hacia ${votacionFinal.club_destino_nombre}.`,
      'MENSAJE'
    );
    toast('Votación rechazada por la mayoría.');
  } else {
    toast(decision === 'SI' ? 'Voto positivo registrado.' : 'Voto negativo registrado.');
  }
  await abrirSala(state.sala.id);
}

async function cancelarVotacionPresidencia(votacionId) {
  if (!state.sala) return;
  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    const lista = Array.isArray(cfg.votaciones_presidencia) ? cfg.votaciones_presidencia.slice() : [];
    cfg.votaciones_presidencia = lista.map((v) =>
      v.id === votacionId && v.solicitante_token === MANAGER_TOKEN && v.estado === 'ACTIVA'
        ? { ...v, estado: 'CANCELADA' }
        : v
    );
    return cfg;
  });
  await abrirSala(state.sala.id);
  toast('Solicitud de cambio presidencial cancelada.');
}

async function reclamarClub(clubId, nombreManager) {
  if (!state.sala) return;
  const clubDestino = state.clubes.find((c) => c.id === clubId);
  if (!clubDestino) return;

  if (clubDestino.es_humano && clubDestino.manager_token && clubDestino.manager_token !== MANAGER_TOKEN) {
    toast('Ese club ya pertenece a otro Presidente humano.', 'error');
    return;
  }

  const miClubActual =
    state.clubes.find((c) => c.id === state.miClubId && c.manager_token === MANAGER_TOKEN) ||
    state.clubes.find((c) => c.manager_token === MANAGER_TOKEN);

  if (miClubActual && miClubActual.id === clubId) {
    state.miClubId = clubId;
    safeLocalStorageSet('pcf2001_mi_club_id', clubId);
    renderizarTodo();
    toast(`Ya presides ${clubDestino.nombre}.`);
    return;
  }

  const otrosHumanos = state.clubes.filter(
    (c) => c.es_humano && c.manager_token && c.manager_token !== MANAGER_TOKEN && c.id !== clubId
  );

  // Si hay otros humanos en una liga en curso y ya preside un club, requiere votación mayoritaria
  if (state.sala.fase_estado !== 'LOBBY' && miClubActual && otrosHumanos.length >= 1) {
    await solicitarCambioPresidencia(clubId, nombreManager || miClubActual.manager_nombre);
    return;
  }

  const presNombre = String(nombreManager || miClubActual?.manager_nombre || 'Presidente').trim() || 'Presidente';
  const updates = [];
  if (miClubActual && miClubActual.id !== clubId) {
    updates.push({
      id: miClubActual.id,
      es_humano: false,
      manager_token: null,
      manager_nombre: null,
      listo_siguiente_jornada: false,
    });
  }
  updates.push({
    id: clubId,
    es_humano: true,
    manager_token: MANAGER_TOKEN,
    manager_nombre: presNombre,
  });

  await db.actualizarLote('clubes', updates);
  state.miClubId = clubId;
  safeLocalStorageSet('pcf2001_mi_club_id', clubId);
  await abrirSala(state.sala.id);
  toast(`Asumiste la presidencia de ${clubDestino.nombre}`);
}

// ============================================================================
// CÁLCULO TÁCTICO, FORMACIONES Y SIMULACIÓN DE PARTIDOS
// ============================================================================
function calcularPoderLineasParaLista(club, listaBase, { formKey, estiloKey, dt, avgFallback = 64, fatigaPenalty = 0, clima = null }) {
  const form = FORMACIONES[formKey] || FORMACIONES['4-4-2'];
  const estilo = ESTILOS_JUEGO[estiloKey] || ESTILOS_JUEGO.EQUILIBRADO;
  const baseNorm = (listaBase || []).map(normalizarAtributosJugador);

  const mediaEfectiva = (j) => {
    const modFatigaVirtud = Array.isArray(j.virtudes) && j.virtudes.includes('MOTOR_INCANSABLE') ? 0.25 : 1.0;
    const fresco = j._entroMin ? 0.9 : -fatigaPenalty * (j.edad >= 31 ? 1.2 : 0.85) * modFatigaVirtud;
    const bonoPers = j.personalidad === 'COMPETITIVO' ? 0.35 : j.personalidad === 'PROFESIONAL' ? 0.2 : 0;
    return j.media + (j.forma - 3) * 1.35 + (j.animo - 3) * 1.1 + fresco + bonoPers;
  };

  const avgEfectiva = (lista, fallback = avgFallback) =>
    lista.length > 0 ? lista.reduce((s, j) => s + mediaEfectiva(j), 0) / lista.length : fallback;
  const avgBase = (lista, fallback = avgFallback) =>
    lista.length > 0 ? lista.reduce((s, j) => s + j.media, 0) / lista.length : fallback;

  const por = avgEfectiva(baseNorm.filter((j) => j.posicion === 'POR'), avgFallback - 2);
  const def = avgEfectiva(baseNorm.filter((j) => j.posicion === 'DEF'), avgFallback);
  const med = avgEfectiva(baseNorm.filter((j) => j.posicion === 'MED'), avgFallback);
  const del = avgEfectiva(baseNorm.filter((j) => j.posicion === 'DEL'), avgFallback);

  const campo = baseNorm.filter((j) => j.posicion !== 'POR');
  const poolCampo = campo.length > 0 ? campo : baseNorm;
  const avgCampo = (prop, defVal) =>
    poolCampo.length > 0 ? poolCampo.reduce((s, j) => s + (j[prop] ?? defVal), 0) / poolCampo.length : defVal;

  const cerebrosPausaCount = baseNorm.filter((j) => j.virtudes.includes('CEREBRO_PAUSA')).length;
  const avgVelocidadBase = Math.round(avgCampo('velocidad', 72));
  const avgVelocidad =
    estiloKey === 'CONTRAGOLPE' && cerebrosPausaCount > 0
      ? Math.round(avgVelocidadBase * 0.9)
      : avgVelocidadBase;
  const avgAltura = Math.round(avgCampo('altura', 178));
  const avgTecnica = Math.round(avgCampo('tecnica', 72));

  const conteo = { POR: 0, DEF: 0, MED: 0, DEL: 0 };
  baseNorm.forEach((j) => {
    conteo[j.posicion] = (conteo[j.posicion] || 0) + 1;
  });
  let desajuste = 0;
  for (const p of ['POR', 'DEF', 'MED', 'DEL']) {
    desajuste += Math.abs((form.cupos[p] || 0) - (conteo[p] || 0));
  }
  const factorQuimica = Math.max(0.84, 1 - desajuste * 0.025);

  const dtInfo = ENTRENADOR_BONOS[dt.estrellas] || ENTRENADOR_BONOS[2];
  const afinidadDt = dt.estilo_preferido === estiloKey ? ESTILO_AFINIDAD_BONO : 0;
  const bonoDtTotal = dtInfo.rendimiento + afinidadDt;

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

  // Compatibilidad de Roles Tácticos + Aptitudes + Virtudes del XI con el Estilo
  let sumaRoles = 0;
  let rolesOptimosCount = 0;
  let bonoRolesAtq = 0;
  let bonoRolesDef = 0;
  let bonoRolesMed = 0;
  let bonoVirtAtq = 0;
  let bonoVirtDef = 0;
  let bonoVirtMed = 0;
  for (const j of baseNorm) {
    const compRol = evaluarCompatibilidadRolJugador(j, estiloKey);
    sumaRoles += compRol.score;
    if (compRol.afinEstilo && compRol.cumpleAptitud) rolesOptimosCount += 1;
    if (j.posicion === 'DEL') bonoRolesAtq += compRol.score * 0.42;
    else if (j.posicion === 'MED') {
      bonoRolesMed += compRol.score * 0.36;
      bonoRolesAtq += compRol.score * 0.14;
      bonoRolesDef += compRol.score * 0.12;
    } else {
      bonoRolesDef += compRol.score * 0.42;
    }

    if (j.virtudes.includes('GOLEADOR_EGOISTA')) bonoVirtAtq += 0.35;
    if (j.virtudes.includes('PIERNA_FUERTE')) bonoVirtDef += 0.55;
    if (j.virtudes.includes('CEREBRO_PAUSA')) bonoVirtMed += 0.55;
    if (j.virtudes.includes('SACRIFICIO_EQUIPO')) {
      bonoVirtDef += 0.2;
      bonoVirtMed += 0.2;
    }
  }
  const bonoRolesTotal = clampNum(sumaRoles * 0.28, -1.2, 2.6);
  bonoRolesAtq = clampNum(bonoRolesAtq + bonoVirtAtq, -1.0, 3.2);
  bonoRolesDef = clampNum(bonoRolesDef + bonoVirtDef, -1.0, 3.4);
  bonoRolesMed = clampNum(bonoRolesMed + bonoVirtMed, -1.0, 3.2);

  // Liderazgo del Capitán en cancha + Armonía del Vestuario
  const liderazgoCapitan = calcularLiderazgoCapitan(club, baseNorm);
  const bonoCapitan = liderazgoCapitan.bonoColectivo;
  const armonia = calcularArmoniaVestuario(club, baseNorm);
  const bonoArmonia = armonia.bonoRendimiento;

  // Impacto climático sutil según estilo
  let bonoClima = 0;
  if (clima) {
    if (estiloKey === 'TOQUE') bonoClima = clima.multToque || 0;
    else if (estiloKey === 'JUEGO_DIRECTO') bonoClima = clima.multDirecto || 0;
  }

  const poderAtaque =
    ((del * 0.65 + med * 0.35) * factorQuimica) * estilo.multAtaque +
    bonoDtTotal +
    bonoAtqAtrib +
    bonoRolesAtq +
    bonoCapitan * 0.7 +
    bonoArmonia +
    bonoClima;
  const poderDefensa =
    ((def * 0.6 + por * 0.3 + med * 0.1) * factorQuimica) * estilo.multDefensa +
    bonoDtTotal +
    bonoDefAtrib +
    bonoRolesDef +
    bonoCapitan * 0.75 +
    bonoArmonia +
    bonoClima * 0.5;
  const poderMedio =
    med * factorQuimica * estilo.multMedio +
    bonoDtTotal * 0.8 +
    bonoMedAtrib +
    bonoRolesMed +
    bonoCapitan * 0.65 +
    bonoArmonia +
    bonoClima;
  const mediaXI = avgBase(baseNorm, avgFallback);

  return {
    por: Math.round(por),
    def: Math.round(def),
    med: Math.round(med),
    del: Math.round(del),
    media: mediaXI,
    poderAtaque,
    poderDefensa,
    poderMedio,
    factorQuimica,
    avgVelocidad,
    avgAltura,
    avgTecnica,
    bonoEstiloAtributo,
    bonoRolesTotal,
    rolesOptimosCount,
    liderazgoCapitan,
    armonia,
    bonoDtTotal,
    afinidadDt,
  };
}

function obtenerLesionesSala(sala = state.sala) {
  const raw = sala?.config_competiciones?.lesiones_activas;
  return raw && typeof raw === 'object' ? raw : {};
}

function obtenerLesionJugador(jugId, sala = state.sala) {
  if (!jugId) return null;
  const info = obtenerLesionesSala(sala)[jugId];
  if (!info || Number(info.fechas || 0) <= 0) return null;
  return {
    fechas: Math.max(1, Math.round(Number(info.fechas))),
    tipo: info.tipo || 'Lesión muscular',
  };
}

function obtenerProgresoJugador(jugId, sala = state.sala) {
  if (!jugId) return 0;
  return Number(sala?.config_competiciones?.progreso_jugadores?.[jugId] || 0);
}

function obtenerEstadisticasJugadorTemporada(jugId, jugNombre, clubId) {
  const tempActual = state.sala?.temporada_actual || 1;
  const nombreLow = String(jugNombre || '').trim().toLowerCase();
  const partidosTemp = state.partidos
    .filter((p) => p.temporada === tempActual && p.jugado && (!clubId || p.local_id === clubId || p.visitante_id === clubId))
    .sort((a, b) => (b.jornada || 0) - (a.jornada || 0));

  let pj = 0;
  let goles = 0;
  let asistencias = 0;
  let amarillas = 0;
  let rojas = 0;
  let sumaNotas = 0;
  let notasCount = 0;
  let golesUltimos3 = 0;

  for (let idx = 0; idx < partidosTemp.length; idx++) {
    const m = partidosTemp[idx];
    if (!Array.isArray(m.cronica)) continue;
    let jugoEste = false;
    for (const ev of m.cronica) {
      if (!ev) continue;
      if (ev.tipo === 'VALORACIONES' && Array.isArray(ev.datos)) {
        const d = ev.datos.find(
          (x) => (jugId && x.id === jugId) || (!x.id && nombreLow && String(x.nombre || '').trim().toLowerCase() === nombreLow)
        );
        if (d) {
          jugoEste = true;
          if (Number(d.nota) > 0) {
            sumaNotas += Number(d.nota);
            notasCount += 1;
          }
        }
        continue;
      }
      if (ev.tipo === 'TARJETA') {
        const coincide = (jugId && ev.jugador_id === jugId) || (!ev.jugador_id && nombreLow && String(ev.jugador || '').trim().toLowerCase() === nombreLow);
        if (coincide) {
          jugoEste = true;
          if (ev.tarjeta === 'ROJA') rojas += 1;
          else amarillas += 1;
        }
        continue;
      }
      if (ev.tipo === 'GOL' || (!ev.tipo && ev.jugador)) {
        const coincideGol = (jugId && ev.jugador_id === jugId) || (!ev.jugador_id && nombreLow && String(ev.jugador || '').trim().toLowerCase() === nombreLow);
        if (coincideGol && ev.jugador !== 'Autogol') {
          jugoEste = true;
          goles += 1;
          if (idx < 3) golesUltimos3 += 1;
        }
        const coincideAsis = (jugId && ev.asistencia_id === jugId) || (!ev.asistencia_id && nombreLow && String(ev.asistencia || '').trim().toLowerCase() === nombreLow);
        if (coincideAsis) {
          jugoEste = true;
          asistencias += 1;
        }
      }
    }
    if (jugoEste) pj += 1;
  }

  return {
    pj,
    goles,
    asistencias,
    amarillas,
    rojas,
    notasCount,
    avgNota: notasCount > 0 ? Math.round((sumaNotas / notasCount) * 10) / 10 : 0,
    golesUltimos3,
  };
}

function calcularInteresMercadoJugador(jug, club = null) {
  const jNorm = normalizarAtributosJugador(jug);
  const lesion = obtenerLesionJugador(jNorm.id);
  const stats = obtenerEstadisticasJugadorTemporada(jNorm.id, jNorm.nombre, jNorm.club_id || club?.id);
  const progreso = obtenerProgresoJugador(jNorm.id);
  const motivos = [];
  let score = 0;

  if (lesion) {
    motivos.push(`Lesionado (${lesion.fechas} fecha/s)`);
    return {
      nivel: 'BAJO',
      etiqueta: 'Difícil de Vender',
      color: 'text-rose-400',
      multMin: 0.48,
      multMax: 0.68,
      score: -60,
      motivos,
      stats,
      lesion,
      progreso,
    };
  }

  if (jNorm.edad >= 34) {
    score -= 32;
    motivos.push(`Edad avanzada (${jNorm.edad} años)`);
  } else if (jNorm.edad >= 31) {
    score -= 18;
    motivos.push(`Veterano (${jNorm.edad} años)`);
  } else if (jNorm.edad <= 22) {
    score += 12;
    motivos.push('Proyección Sub-22');
  }

  if (stats.notasCount >= 2) {
    if (stats.avgNota >= 7.4) {
      score += 32;
      motivos.push(`Gran actualidad (${stats.avgNota.toFixed(1)} prom.)`);
    } else if (stats.avgNota >= 6.9) {
      score += 16;
      motivos.push(`Buen rendimiento (${stats.avgNota.toFixed(1)} prom.)`);
    } else if (stats.avgNota < 6.0) {
      score -= 24;
      motivos.push(`Bajo nivel (${stats.avgNota.toFixed(1)} prom.)`);
    }
  }

  if (stats.golesUltimos3 >= 2 || stats.goles >= 5) {
    score += 24;
    motivos.push(
      stats.golesUltimos3 >= 2 ? `Racha goleadora (${stats.golesUltimos3}G recientes)` : `${stats.goles} goles en el torneo`
    );
  }
  if (stats.asistencias >= 4) {
    score += 12;
    motivos.push(`${stats.asistencias} asistencias`);
  }

  if (progreso >= 2) {
    score += 20;
    motivos.push(`Fuerte progreso (+${progreso} MED)`);
  } else if (progreso === 1) {
    score += 8;
    motivos.push('Evolución positiva (+1 MED)');
  } else if (progreso <= -2) {
    score -= 18;
    motivos.push(`Declive reciente (${progreso} MED)`);
  }

  if (jNorm.forma >= 5) {
    score += 14;
    motivos.push('Forma física óptima');
  } else if (jNorm.forma === 4) {
    score += 7;
  } else if (jNorm.forma <= 2) {
    score -= 16;
    motivos.push('Baja forma física');
  }

  if (club && esJugadorEnCrisis(jNorm.id, club)) {
    motivos.push('Liquidación por crisis financiera');
  }

  let nivel = 'NORMAL';
  let etiqueta = 'Interés Normal';
  let color = 'text-slate-300';
  let multMin = 0.88;
  let multMax = 1.08;

  if (score >= 36) {
    nivel = 'MUY_ALTO';
    etiqueta = 'Muy Buscado';
    color = 'text-emerald-300';
    multMin = 1.24;
    multMax = 1.54;
  } else if (score >= 16) {
    nivel = 'ALTO';
    etiqueta = 'Alto Interés';
    color = 'text-emerald-400';
    multMin = 1.12;
    multMax = 1.32;
  } else if (score <= -12) {
    nivel = 'BAJO';
    etiqueta = 'Difícil de Vender';
    color = 'text-rose-400';
    multMin = 0.54;
    multMax = 0.78;
  }

  return {
    nivel,
    etiqueta,
    color,
    multMin,
    multMax,
    score,
    motivos,
    stats,
    lesion,
    progreso,
  };
}

function calcularInteresMercadoDT(club) {
  const dt = normalizarEntrenadorClub(club);
  const partsClub = state.participantes.filter((p) => p.club_id === club?.id);
  const pj = partsClub.reduce((acc, p) => acc + Number(p.pj || 0), 0);
  const pts = partsClub.reduce((acc, p) => acc + Number(p.puntos || 0), 0);
  const rendPct = pj > 0 ? Math.round((pts / (pj * 3)) * 100) : 0;
  const motivos = [];
  let score = 0;

  if (dt.estrellas >= 4) {
    score += 22;
    motivos.push(`Prestigio ${dt.estrellas}★`);
  } else if (dt.estrellas === 3) {
    score += 10;
    motivos.push('DT consolidado (3★)');
  } else if (dt.estrellas <= 1) {
    score -= 15;
    motivos.push('Baja reputación (1★)');
  }

  if (pj >= 2) {
    if (rendPct >= 66) {
      score += 34;
      motivos.push(`Campaña brillante (${rendPct}% pts)`);
    } else if (rendPct >= 52) {
      score += 16;
      motivos.push(`Campaña sólida (${rendPct}% pts)`);
    } else if (rendPct < 35) {
      score -= 26;
      motivos.push(`Campaña floja (${rendPct}% pts)`);
    }
  } else {
    motivos.push('Sin rodaje suficiente esta temporada');
  }

  let nivel = 'NORMAL';
  let etiqueta = 'Demanda Moderada';
  let color = 'text-slate-300';
  let factorMult = 0.9;

  if (score >= 38) {
    nivel = 'MUY_ALTO';
    etiqueta = 'Muy Cotizado';
    color = 'text-emerald-300';
    factorMult = 1.55;
  } else if (score >= 18) {
    nivel = 'ALTO';
    etiqueta = 'Alto Interés';
    color = 'text-emerald-400';
    factorMult = 1.25;
  } else if (score <= -12) {
    nivel = 'BAJO';
    etiqueta = 'Sin Interés';
    color = 'text-rose-400';
    factorMult = 0.55;
  }

  const compensacion = Math.max(400000, Math.round((320000 * dt.estrellas * factorMult) / 50000) * 50000);
  return { nivel, etiqueta, color, compensacion, rendPct, pj, motivos, dt };
}

async function responderOfertaDt(aceptar) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club) return;
  const dir = obtenerDirectivaPresidente(club);
  const oferta = dir.oferta_dt_pendiente;
  if (!oferta) return;

  const nuevaDir = { ...dir, oferta_dt_pendiente: null };
  if (aceptar) {
    const comp = Math.max(250000, Math.round(Number(oferta.compensacion || 500000)));
    const dtPrevNombre = oferta.dt_nombre || normalizarEntrenadorClub(club).nombre;
    const interino = {
      id: null,
      nombre: 'DT Interino',
      nacionalidad: 'Argentina',
      estrellas: 2,
      estilo_preferido: club.estilo_juego || 'EQUILIBRADO',
      plan_cambios: dir.plan_cambios || 'CONSERVADOR',
    };
    await db.actualizarPorId('clubes', club.id, {
      presupuesto: club.presupuesto + comp,
      entrenador: interino,
      dt_nombre: interino.nombre,
      dt_estrellas: interino.estrellas,
      dt_estilo: interino.estilo_preferido,
      directiva_presidente: nuevaDir,
    });
    await db.insertar(
      'movimientos_financieros',
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'VENTA_DT',
        `Rescisión de DT ${dtPrevNombre} contratado por ${oferta.club_nombre} (${oferta.pais})`,
        comp
      )
    );
    await publicarNoticiaChat(
      state.sala.id,
      club,
      'Mercado de DTs',
      `${oferta.club_nombre} (${oferta.pais}) pagó ${formatoDinero(comp)} para llevarse a ${dtPrevNombre} desde ${club.nombre}.`,
      'NEGOCIACION'
    );
    await abrirSala(state.sala.id);
    toast(`Recibiste ${formatoDinero(comp)} por ${dtPrevNombre}. Asumió un DT Interino (2★).`);
  } else {
    const nuevaMoral = clampNum(normalizarMoralHinchada(club) + 2, 10, 100);
    await db.actualizarPorId('clubes', club.id, {
      moral_hinchada: nuevaMoral,
      directiva_presidente: nuevaDir,
    });
    await abrirSala(state.sala.id);
    toast(`Rechazaste la oferta por tu DT. La hinchada valoró la continuidad (+2 Moral).`);
  }
}

async function generarOfertasEspontaneasMercado(salaId, siguienteJornada, clubes, jugadores, ofertasExistentes, notifs = []) {
  if (!salaId || siguienteJornada < 2) return;
  const clubesHumanos = clubes.filter((c) => c.es_humano);
  if (clubesHumanos.length === 0) return;

  // 1. Ofertas espontáneas por futbolistas en gran actualidad (cada 2 fechas)
  if (siguienteJornada % 2 === 0) {
    const ofertasActivasJug = new Set(
      (ofertasExistentes || [])
        .filter((o) => o.jugador_id && ['PENDIENTE', 'CONTRAOFERTA', 'ACEPTADA'].includes(o.estado))
        .map((o) => o.jugador_id)
    );
    const candidatos = [];
    for (const ch of clubesHumanos) {
      const plantilla = jugadores.filter((j) => j.club_id === ch.id && !j.retirado && !esJugadorPrestamoRecibido(j, ch));
      if (plantilla.length < 13) continue;
      for (const j of plantilla) {
        if (ofertasActivasJug.has(j.id)) continue;
        const interes = calcularInteresMercadoJugador(j, ch);
        if (interes.nivel === 'ALTO' || interes.nivel === 'MUY_ALTO') {
          candidatos.push({ jug: j, club: ch, interes });
        }
      }
    }
    candidatos.sort((a, b) => b.interes.score - a.interes.score);

    const nuevasOfertas = [];
    const maxPorFecha = Math.min(2, candidatos.length);
    for (let i = 0; i < maxPorFecha; i++) {
      const { jug, club, interes } = candidatos[i];
      const mult = interes.multMin + Math.random() * Math.max(0.05, interes.multMax - interes.multMin);
      const monto = Math.max(250000, Math.round(((jug.valor || calcularValorJugador(jug.media, jug.edad)) * mult) / 50000) * 50000);
      const compradores = clubes
        .filter((c) => !c.es_humano && c.id !== club.id && c.presupuesto >= monto)
        .sort((a, b) => (b.reputacion || 70) - (a.reputacion || 70));
      const buyer = compradores[Math.floor(Math.random() * Math.min(4, compradores.length))];
      if (!buyer) continue;

      const motivoResumen = interes.motivos.slice(0, 2).join(', ') || 'gran actualidad';
      const msg = `Oferta espontánea por ${jug.nombre} (${motivoResumen}).`;
      nuevasOfertas.push({
        id: uuid(),
        sala_id: salaId,
        jugador_id: jug.id,
        club_ofertante_id: buyer.id,
        club_origen_id: club.id,
        ultimo_emisor_club_id: buyer.id,
        tipo_objetivo: 'HUMANO',
        monto_oferta: monto,
        salario_ofrecido: calcularSalarioEsperado(jug.media, jug.edad),
        anios_contrato: 3,
        estado: 'PENDIENTE',
        jornada_creada: siguienteJornada,
        jornada_expira: siguienteJornada + 2,
        es_clausula: false,
        mensaje: msg,
        created_at: new Date().toISOString(),
      });
      await publicarNoticiaChat(
        salaId,
        buyer,
        'Scouting de Liga',
        `Interés de mercado: ${buyer.nombre} ofertó ${formatoDinero(monto)} por ${jug.nombre} (${club.nombre}) gracias a su ${motivoResumen.toLowerCase()}.`,
        'NEGOCIACION'
      );
      if (club.id === state.miClubId) {
        notifs.push(`Oferta espontánea recibida: ${buyer.nombre} ofrece ${formatoDinero(monto)} por ${jug.nombre}.`);
      }
    }
    if (nuevasOfertas.length > 0) {
      await db.insertar('ofertas_mercado', nuevasOfertas);
    }
  }

  // 2. Ofertas espontáneas por Directores Técnicos cotizados (cada 3 fechas)
  if (siguienteJornada % 3 === 0) {
    if (!state.catalogo?.clubes?.length) await cargarCatalogoMundial();
    const clubesCat = (state.catalogo?.clubes || []).filter((c) => (c.reputacion || c.ranking || 70) >= 75);
    for (const ch of clubesHumanos) {
      const dir = obtenerDirectivaPresidente(ch);
      if (dir.oferta_dt_pendiente) continue;
      const dtEval = calcularInteresMercadoDT(ch);
      if (dtEval.dt.nombre === 'DT Interino') continue;
      if (dtEval.nivel !== 'ALTO' && dtEval.nivel !== 'MUY_ALTO') continue;
      if (Math.random() > 0.65) continue;

      const pretendiente = clubesCat.length > 0
        ? clubesCat[Math.floor(Math.random() * clubesCat.length)]
        : { nombre: 'Sporting Europa', pais: 'España' };
      const nuevaOfertaDt = {
        club_nombre: pretendiente.nombre,
        pais: pretendiente.pais || 'Europa',
        dt_nombre: dtEval.dt.nombre,
        estrellas: dtEval.dt.estrellas,
        compensacion: dtEval.compensacion,
        motivo: dtEval.motivos.slice(0, 2).join(' · ') || 'Gran campaña',
        jornada: siguienteJornada,
      };
      await db.actualizarPorId('clubes', ch.id, {
        directiva_presidente: { ...dir, oferta_dt_pendiente: nuevaOfertaDt },
      });
      await publicarNoticiaChat(
        salaId,
        ch,
        'Mercado de DTs',
        `${pretendiente.nombre} (${nuevaOfertaDt.pais}) busca llevarse al DT ${dtEval.dt.nombre} de ${ch.nombre} ofreciendo ${formatoDinero(dtEval.compensacion)} de cláusula.`,
        'NEGOCIACION'
      );
      if (ch.id === state.miClubId) {
        notifs.push(`${pretendiente.nombre} ofertó ${formatoDinero(dtEval.compensacion)} para llevarse a tu DT ${dtEval.dt.nombre}.`);
      }
    }
  }
}

async function procesarFechaFIFA(salaId, temporada, siguienteJornada, notifs = []) {
  if (!salaId || siguienteJornada <= 0 || siguienteJornada % 5 !== 0) return;
  const mundo = await db.cargarMundoCompleto(salaId);
  if (!mundo || !mundo.sala) return;

  const cfg = mundo.sala.config_competiciones && typeof mundo.sala.config_competiciones === 'object'
    ? { ...mundo.sala.config_competiciones }
    : {};
  const procesadas = Array.isArray(cfg.fechas_fifa_procesadas) ? cfg.fechas_fifa_procesadas.slice() : [];
  const clave = `T${temporada}_J${siguienteJornada}`;
  if (procesadas.includes(clave)) return;

  const updatesClubes = [];
  const updatesJugadores = [];
  const nuevosMovs = [];
  const porClub = {};
  let totalConvocados = 0;

  for (const club of mundo.clubes) {
    const plantilla = mundo.jugadores
      .filter((j) => j.club_id === club.id && !j.retirado && !obtenerLesionJugador(j.id, mundo.sala))
      .map((j) => {
        const stats = obtenerEstadisticasJugadorTemporada(j.id, j.nombre, club.id);
        const esConvocable = j.media >= 71 || (j.media >= 68 && stats.avgNota >= 7.1);
        const scoreSel = j.media * 2 + stats.goles * 1.5 + stats.avgNota * 2;
        return { jug: j, esConvocable, scoreSel };
      })
      .filter((x) => x.esConvocable)
      .sort((a, b) => b.scoreSel - a.scoreSel)
      .slice(0, 3);

    if (plantilla.length === 0) continue;

    let totalClub = 0;
    const listaClub = [];
    for (const item of plantilla) {
      const j = item.jug;
      const premio = Math.max(120000, Math.round(((j.media - 64) * 30000 + 90000) / 10000) * 10000);
      const boostPct = j.media >= 80 ? 0.14 : j.media >= 75 ? 0.1 : 0.07;
      const valorBase = Number(j.valor || calcularValorJugador(j.media, j.edad));
      const valorNuevo = Math.max(valorBase + 100000, Math.round((valorBase * (1 + boostPct)) / 10000) * 10000);
      const clausulaNueva = Math.max(Number(j.clausula_rescision || 0), calcularClausulaDefecto(valorNuevo, j.media));

      totalClub += premio;
      totalConvocados += 1;
      updatesJugadores.push({
        id: j.id,
        valor: valorNuevo,
        clausula_rescision: clausulaNueva,
      });
      listaClub.push({
        id: j.id,
        nombre: j.nombre,
        media: j.media,
        premio,
        valorNuevo,
      });
    }

    if (totalClub > 0) {
      updatesClubes.push({ id: club.id, presupuesto: (club.presupuesto || 0) + totalClub });
      nuevosMovs.push(
        crearMovimiento(
          salaId,
          club.id,
          temporada,
          'FECHA_FIFA',
          `Premio Fecha FIFA J${siguienteJornada}: ${listaClub.length} convocado(s) (${listaClub.map((x) => x.nombre).join(', ')})`,
          totalClub
        )
      );
      porClub[club.id] = { jugadores: listaClub, totalPremio: totalClub };

      if (club.id === state.miClubId) {
        notifs.push(`Fecha FIFA: ${listaClub.length} convocado(s) · +${formatoDinero(totalClub)} y suba de valor.`);
      }
    }
  }

  if (updatesClubes.length > 0) await db.actualizarLote('clubes', updatesClubes);
  if (updatesJugadores.length > 0) await db.actualizarLote('jugadores', updatesJugadores);
  if (nuevosMovs.length > 0) await db.insertar('movimientos_financieros', nuevosMovs);

  procesadas.push(clave);
  cfg.fechas_fifa_procesadas = procesadas;
  cfg.ultima_fecha_fifa = {
    temporada,
    jornada: siguienteJornada,
    totalConvocados,
    porClub,
  };
  await db.actualizarPorId('salas', salaId, { config_competiciones: cfg });
  if (state.sala?.id === salaId) state.sala.config_competiciones = cfg;

  if (totalConvocados > 0) {
    await publicarNoticiaChat(
      salaId,
      null,
      'Fecha FIFA Oficial',
      `Convocatoria internacional (J${siguienteJornada}): ${totalConvocados} futbolistas de la liga fueron citados a sus selecciones, dejando premios FIFA y mayor cotización en sus clubes.`,
      'SISTEMA'
    );
  }
}

function calcularBalanceLineas(clubId) {
  const club = state.clubes.find((c) => c.id === clubId);
  const formKey = FORMACIONES[club?.tactica] ? club.tactica : '4-4-2';
  const estiloKey = ESTILOS_JUEGO[club?.estilo_juego] ? club.estilo_juego : 'EQUILIBRADO';

  const plantilla = state.jugadores.filter(
    (j) => j.club_id === clubId && !j.retirado && !esJugadorCedidoAFilial(j.id, club)
  );
  let base = [];
  let suplentes = [];
  let ratingFallback = 64;

  if (plantilla.length > 0) {
    const sanos = plantilla.filter((j) => !obtenerLesionJugador(j.id));
    const pool = sanos.length >= 11 ? sanos : plantilla;
    const titularesSanos = pool.filter((j) => j.titular).slice(0, 11);
    const idsTit = new Set(titularesSanos.map((j) => j.id));
    if (titularesSanos.length < 11) {
      const rellenos = pool
        .filter((j) => !idsTit.has(j.id))
        .sort((a, b) => b.media - a.media);
      for (const r of rellenos) {
        if (titularesSanos.length >= 11) break;
        titularesSanos.push(r);
        idsTit.add(r.id);
      }
    }
    base = titularesSanos.length >= 7 ? titularesSanos : pool.slice(0, 11);
    const idsBase = new Set(base.map((j) => j.id));
    suplentes = sanos.filter((j) => !idsBase.has(j.id));
  } else if (club) {
    const catClub = catalogoClubPorCodigo(club.codigo_externo);
    const { fichados, vendidos } = obtenerConfigSalaCatalogo();
    ratingFallback = club.entrenador?.rating_catalogo || catClub?.media_general || catClub?.ranking || 76;
    const propiosCat = (catClub?.jugadores || []).filter((p) => !fichados.has(p.id));
    const llegadosCat = vendidos.filter((v) => v.club_codigo === club.codigo_externo);
    const todosCat = [...llegadosCat, ...propiosCat].sort((a, b) => b.media - a.media);
    base = todosCat.slice(0, 11);
    suplentes = todosCat.slice(11);
  }

  const baseNorm = base.map(normalizarAtributosJugador);
  const supNorm = suplentes.map(normalizarAtributosJugador);
  const dt = normalizarEntrenadorClub(club);
  const estCfg = normalizarEstadioConfig(club);
  const moralHinchada = normalizarMoralHinchada(club);
  const continuidadSet = obtenerContinuidadClubSet(club);

  const poderes = calcularPoderLineasParaLista(club, baseNorm, {
    formKey,
    estiloKey,
    dt,
    avgFallback: ratingFallback,
    fatigaPenalty: 0,
  });

  return {
    formKey,
    estiloKey,
    ...poderes,
    plantilla: baseNorm,
    suplentes: supNorm,
    continuidadSet,
    ratingFallback,
    estadioNivel: club?.estadio_nivel || 1,
    cespedNivel: estCfg.cesped || 1,
    moralHinchada,
    entrenador: dt,
    club,
  };
}

function simularPartidoIndividual(partido) {
  const loc = calcularBalanceLineas(partido.local_id);
  const vis = calcularBalanceLineas(partido.visitante_id);

  const crearEstadoEquipo = (info, lado) => {
    const enCancha = info.plantilla.map((j) => ({ ...j, _entroMin: 0 }));
    const banco = info.suplentes.map((j) => ({ ...j }));
    const plan = PLANES_CAMBIOS_DT[info.entrenador?.plan_cambios]
      ? info.entrenador.plan_cambios
      : 'CONSERVADOR';
    const estrellas = clampNum(Number(info.entrenador?.estrellas || 2), 1, 5);
    const maxCambiosBase =
      plan === 'AGRESIVO'
        ? Math.min(5, 3 + (estrellas >= 3 ? 1 : 0) + (estrellas >= 5 ? 1 : 0))
        : plan === 'CUIDAR_TITULARES'
        ? Math.min(5, 3 + (estrellas >= 2 ? 1 : 0))
        : Math.min(3, 2 + (estrellas >= 4 ? 1 : 0));

    // Ventana de cambio entre minutos 55 y 80
    const minInicio = plan === 'AGRESIVO' ? 55 : plan === 'CUIDAR_TITULARES' ? 58 : 66;
    const minFin = plan === 'AGRESIVO' ? 76 : 80;
    const step = Math.max(4, Math.floor((minFin - minInicio) / Math.max(1, maxCambiosBase)));
    const minutosObjetivo = [];
    for (let i = 0; i < maxCambiosBase; i++) {
      const mTarget = clampNum(minInicio + i * step + Math.floor(Math.random() * 3), 55, 80);
      if (!minutosObjetivo.includes(mTarget)) minutosObjetivo.push(mTarget);
    }

    // Asegurar cupo temprano (56'-74') si hay suplentes con directiva 'Pedir continuidad'
    const contBancoCount = banco.filter((b) => info.continuidadSet?.has(b.id)).length;
    const maxCambiosTotal = Math.min(5, Math.max(maxCambiosBase, contBancoCount + 1));
    while (minutosObjetivo.length < Math.min(maxCambiosTotal, banco.length) && minutosObjetivo.length < 5) {
      const mExtra = clampNum(56 + minutosObjetivo.length * 5, 55, 79);
      if (!minutosObjetivo.includes(mExtra)) minutosObjetivo.push(mExtra);
    }
    minutosObjetivo.sort((a, b) => a - b);

    const minutosJugados = new Map();
    for (const j of enCancha) {
      if (j.id) minutosJugados.set(j.id, 90);
    }

    const statsJug = new Map();
    for (const j of enCancha) {
      const k = j.id || j.nombre;
      statsJug.set(k, {
        id: j.id || null,
        nombre: j.nombre,
        pos: j.posicion,
        media: j.media || 70,
        forma: j.forma || 3,
        goles: 0,
        asistencias: 0,
        amarillas: 0,
        rojas: 0,
      });
    }
    for (const j of banco) {
      const k = j.id || j.nombre;
      if (!statsJug.has(k)) {
        statsJug.set(k, {
          id: j.id || null,
          nombre: j.nombre,
          pos: j.posicion,
          media: j.media || 70,
          forma: j.forma || 3,
          goles: 0,
          asistencias: 0,
          amarillas: 0,
          rojas: 0,
        });
      }
    }

    return {
      lado,
      clubId: info.club?.id || null,
      info,
      enCancha,
      banco,
      plan,
      estrellas,
      maxCambios: Math.min(maxCambiosTotal, banco.length),
      cambiosHechos: 0,
      minutosObjetivo,
      minutosJugados,
      statsJug,
      rojas: 0,
      lesiones: [],
    };
  };

  const eqLoc = crearEstadoEquipo(loc, 'L');
  const eqVis = crearEstadoEquipo(vis, 'V');

  const bonusCesped = ESTADIO_AREAS.cesped.niveles[Math.max(0, loc.cespedNivel - 1)]?.bonusLocal || 0.35;
  const bonoHinchada = clampNum(((loc.moralHinchada - 50) / 50) * 2.2, -1.5, 2.2);
  const bonoEstadio = 1.2 + loc.estadioNivel * 0.4 + bonusCesped + bonoHinchada;

  const elegirGoleador = (lista) => {
    const ofensivos = lista.filter((j) => j.posicion === 'DEL' || j.posicion === 'MED');
    const pool = ofensivos.length > 0 ? ofensivos : lista;
    if (pool.length === 0) return { id: null, nombre: 'Autogol', virtudes: [] };
    const ponderados = [];
    for (const p of pool) {
      let peso = p.posicion === 'DEL' ? 6 : 4;
      const virts = Array.isArray(p.virtudes) ? p.virtudes : [];
      if (virts.includes('GOLEADOR_EGOISTA')) peso = Math.round(peso * 1.45);
      if (virts.includes('SACRIFICIO_EQUIPO')) peso = Math.max(2, Math.round(peso * 0.82));
      for (let i = 0; i < peso; i++) ponderados.push(p);
    }
    const elegido = ponderados[Math.floor(Math.random() * ponderados.length)] || pool[0];
    return { id: elegido.id || null, nombre: elegido.nombre, virtudes: elegido.virtudes || [] };
  };

  const elegirAsistente = (lista, goleadorObj) => {
    const goleadorNombre = goleadorObj?.nombre || '';
    const goleadorEgoista = Array.isArray(goleadorObj?.virtudes) && goleadorObj.virtudes.includes('GOLEADOR_EGOISTA');
    const tieneCerebro = lista.some((j) => Array.isArray(j.virtudes) && j.virtudes.includes('CEREBRO_PAUSA'));
    const probAsist = clampNum(0.84 - (goleadorEgoista ? 0.24 : 0) + (tieneCerebro ? 0.08 : 0), 0.45, 0.94);
    if (Math.random() > probAsist) return null;
    const companeros = lista.filter((j) => j.nombre !== goleadorNombre && j.posicion !== 'POR');
    if (companeros.length === 0) return null;
    const ponderados = [];
    for (const c of companeros) {
      let peso = c.posicion === 'MED' ? 3 : c.posicion === 'DEL' ? 2 : 1;
      if (Array.isArray(c.virtudes) && c.virtudes.includes('CEREBRO_PAUSA')) peso += 2;
      for (let i = 0; i < peso; i++) ponderados.push(c);
    }
    const elegido = ponderados[Math.floor(Math.random() * ponderados.length)];
    return elegido ? { id: elegido.id || null, nombre: elegido.nombre } : null;
  };

  const evaluarSustitucionMinuto = (eq, min, difMarcador, cronica) => {
    if (min < 55 || min > 80) return;
    if (eq.cambiosHechos >= eq.maxCambios || eq.banco.length === 0) return;
    if (!eq.minutosObjetivo.includes(min)) return;

    const contBanco = eq.banco.filter((b) => eq.info.continuidadSet?.has(b.id));
    const hayContinuidadPendiente = contBanco.length > 0;

    // En plan CONSERVADOR con triunfo cómodo sin directivas de continuidad, a veces ahorra el último cambio
    if (eq.plan === 'CONSERVADOR' && !hayContinuidadPendiente && difMarcador >= 2 && eq.cambiosHechos >= 2) {
      return;
    }

    // 1. Elegir quién ENTRA según directiva de continuidad, plan, resultado parcial y estrellas del DT
    let candidatoEntra = null;
    let motivo = 'Decisión táctica del DT';

    if (hayContinuidadPendiente) {
      candidatoEntra = contBanco.sort((a, b) => b.media - a.media)[0];
      motivo = 'Directiva del Presidente (Continuidad)';
    } else {
      const bancoCampo = eq.banco.filter((b) => b.posicion !== 'POR');
      const poolBanco = bancoCampo.length > 0 ? bancoCampo : eq.banco;
      if (poolBanco.length === 0) return;

      const pesoEntra = (b) => {
        let score = b.media + (b.forma - 3) * 1.4;
        if (eq.plan === 'AGRESIVO' || difMarcador < 0) {
          if (b.posicion === 'DEL') score += 6 + eq.estrellas * 1.2;
          else if (b.posicion === 'MED') score += 3 + eq.estrellas * 0.8;
          else if (b.posicion === 'DEF') score -= 4;
        } else if (difMarcador > 0 && (eq.plan === 'CONSERVADOR' || min >= 68)) {
          if (b.posicion === 'DEF') score += 5 + eq.estrellas * 1.0;
          else if (b.posicion === 'MED') score += 3;
        } else if (eq.plan === 'CUIDAR_TITULARES') {
          score += b.edad <= 24 ? 3 : 0;
        }
        // DT con 1-2 estrellas acierta menos en la lectura que uno de 4-5 estrellas
        const ruido = (6 - eq.estrellas) * (Math.random() * 2.2);
        return score - ruido;
      };

      poolBanco.sort((a, b) => pesoEntra(b) - pesoEntra(a));
      candidatoEntra = poolBanco[0];
      if (difMarcador < 0) motivo = `Busca remontar (${eq.plan === 'AGRESIVO' ? 'Plan Agresivo' : `${eq.estrellas}★`})`;
      else if (difMarcador > 0 && eq.plan === 'CONSERVADOR') motivo = 'Cierra el partido (Plan Conservador)';
      else if (eq.plan === 'CUIDAR_TITULARES') motivo = 'Rotación para cuidar titulares';
      else motivo = `Refresco táctico (${eq.estrellas}★)`;
    }

    if (!candidatoEntra) return;

    // 2. Elegir quién SALE de cancha (evitar sacar jugadores con continuidad recién pedidos o arquero salvo cambio de arquero)
    const candidatosSale = eq.enCancha.filter((j) =>
      candidatoEntra.posicion === 'POR' ? j.posicion === 'POR' : j.posicion !== 'POR'
    );
    const poolSale = candidatosSale.length > 0 ? candidatosSale : eq.enCancha.filter((j) => j.posicion !== 'POR');
    if (poolSale.length === 0) return;

    const pesoSale = (s) => {
      let urgencia = 0;
      if (s.posicion === candidatoEntra.posicion) urgencia += 8;
      if (eq.info.continuidadSet?.has(s.id)) urgencia -= 15; // No sacar al jugador que el presidente pidió cuidar con minutos si hay otro
      if (s._entroMin > 0) urgencia -= 25; // No sacar a un recién ingresado
      if (eq.plan === 'CUIDAR_TITULARES') {
        urgencia += (5 - s.forma) * 4.5 + (s.edad >= 29 ? 3.5 : 0) + (s.media >= 70 ? 3 : 0);
      } else {
        urgencia += (5 - s.forma) * 2.8 + (s.edad >= 31 ? 2.5 : 0);
      }
      if (difMarcador < 0 && s.posicion === 'DEF' && candidatoEntra.posicion !== 'DEF') urgencia += 4;
      if (difMarcador > 0 && s.posicion === 'DEL' && candidatoEntra.posicion !== 'DEL') urgencia += 4;
      urgencia += (75 - s.media) * 0.25;
      return urgencia;
    };

    poolSale.sort((a, b) => pesoSale(b) - pesoSale(a));
    const sale = poolSale[0];
    if (!sale) return;

    // Ejecutar sustitución
    const idxSale = eq.enCancha.findIndex((j) => j.id === sale.id && j.nombre === sale.nombre);
    const idxEntra = eq.banco.findIndex((j) => j.id === candidatoEntra.id && j.nombre === candidatoEntra.nombre);
    if (idxSale === -1 || idxEntra === -1) return;

    eq.enCancha.splice(idxSale, 1);
    const entranteObj = { ...candidatoEntra, _entroMin: min };
    eq.enCancha.push(entranteObj);
    eq.banco.splice(idxEntra, 1);
    eq.cambiosHechos += 1;

    if (sale.id) eq.minutosJugados.set(sale.id, min);
    if (entranteObj.id) eq.minutosJugados.set(entranteObj.id, Math.max(1, 90 - min));

    cronica.push({
      tipo: 'CAMBIO',
      min,
      lado: eq.lado,
      sale: sale.nombre,
      entra: entranteObj.nombre,
      sale_id: sale.id || null,
      entra_id: entranteObj.id || null,
      motivo,
    });
  };

  const evaluarDisciplinaYLesion = (eq, min, cronica) => {
    if (eq.enCancha.length <= 7) return;
    const liderCap = calcularLiderazgoCapitan(eq.info.club, eq.enCancha);
    const piernaFuerteCount = eq.enCancha.filter((j) => Array.isArray(j.virtudes) && j.virtudes.includes('PIERNA_FUERTE')).length;
    const tempCount = eq.enCancha.filter((j) => j.personalidad === 'TEMPERAMENTAL').length;
    const factorRiesgoTar = 1 + Math.min(0.45, piernaFuerteCount * 0.14 + tempCount * 0.08);
    // Tarjetas (~1.5 amarillas; Pierna Fuerte/Temperamental suben riesgo; capitán reduce rojas)
    if (Math.random() < 0.0175 * factorRiesgoTar) {
      const campo = eq.enCancha.filter((j) => j.posicion !== 'POR');
      const poolBase = campo.length > 0 ? campo : eq.enCancha;
      const poolTar = [];
      for (const jTar of poolBase) {
        let w = 2;
        if (Array.isArray(jTar.virtudes) && jTar.virtudes.includes('PIERNA_FUERTE')) w += 2;
        if (jTar.personalidad === 'TEMPERAMENTAL') w += 1;
        for (let k = 0; k < w; k++) poolTar.push(jTar);
      }
      if (poolTar.length > 0) {
        const ponderado = poolTar[Math.floor(Math.random() * poolTar.length)];
        const st = eq.statsJug.get(ponderado.id || ponderado.nombre);
        const esPiernaFuerte = Array.isArray(ponderado.virtudes) && ponderado.virtudes.includes('PIERNA_FUERTE');
        const probRojaDirecta = 0.04 * (esPiernaFuerte ? 1.28 : 1) * (1 - liderCap.reduccionRojas);
        const esRojaDirecta = Math.random() < probRojaDirecta;
        const esDobleAmarilla = Boolean(st && st.amarillas >= 1) && Math.random() >= liderCap.reduccionRojas * 0.65;
        if (esRojaDirecta || esDobleAmarilla) {
          if (st) {
            st.rojas += 1;
            if (esDobleAmarilla) st.amarillas += 1;
          }
          eq.rojas += 1;
          const idxExp = eq.enCancha.findIndex((j) => j.id === ponderado.id && j.nombre === ponderado.nombre);
          if (idxExp !== -1) eq.enCancha.splice(idxExp, 1);
          if (ponderado.id) eq.minutosJugados.set(ponderado.id, Math.max(1, min - (ponderado._entroMin || 0)));
          cronica.push({
            tipo: 'TARJETA',
            min,
            lado: eq.lado,
            tarjeta: 'ROJA',
            jugador: ponderado.nombre,
            jugador_id: ponderado.id || null,
            motivo: esDobleAmarilla ? 'Doble amonestación' : 'Roja directa',
          });
        } else {
          if (st) st.amarillas += 1;
          cronica.push({
            tipo: 'TARJETA',
            min,
            lado: eq.lado,
            tarjeta: 'AMARILLA',
            jugador: ponderado.nombre,
            jugador_id: ponderado.id || null,
          });
        }
      }
    }

    // Lesiones leves/moderadas (~3.5% por partido por equipo)
    if (eq.lesiones.length === 0 && eq.enCancha.length > 8 && Math.random() < 0.00042) {
      const lesionables = eq.enCancha.filter((j) => j.posicion !== 'POR' && j.id);
      if (lesionables.length > 0) {
        const les = lesionables[Math.floor(Math.random() * lesionables.length)];
        const fechas = 1 + (Math.random() < 0.45 ? 1 : 0) + (Math.random() < 0.25 ? 1 : 0);
        const motivos = ['Sobrecarga muscular', 'Esguince de tobillo', 'Contractura', 'Golpe fuerte'];
        const motivo = motivos[Math.floor(Math.random() * motivos.length)];
        eq.lesiones.push({ jugador_id: les.id, nombre: les.nombre, club_id: eq.clubId, fechas, tipo: motivo });
        cronica.push({
          tipo: 'LESION',
          min,
          lado: eq.lado,
          jugador: les.nombre,
          jugador_id: les.id,
          fechas,
          motivo,
        });
        const idxLes = eq.enCancha.findIndex((j) => j.id === les.id);
        if (idxLes !== -1) eq.enCancha.splice(idxLes, 1);
        eq.minutosJugados.set(les.id, Math.max(1, min - (les._entroMin || 0)));

        const supPool = eq.banco.filter((b) => b.posicion !== 'POR');
        if (eq.cambiosHechos < 5 && supPool.length > 0) {
          supPool.sort((a, b) => b.media - a.media);
          const entra = supPool[0];
          const idxSup = eq.banco.findIndex((b) => b.id === entra.id && b.nombre === entra.nombre);
          if (idxSup !== -1) eq.banco.splice(idxSup, 1);
          const entraObj = { ...entra, _entroMin: min };
          eq.enCancha.push(entraObj);
          eq.cambiosHechos += 1;
          if (entraObj.id) eq.minutosJugados.set(entraObj.id, Math.max(1, 90 - min));
          cronica.push({
            tipo: 'CAMBIO',
            min,
            lado: eq.lado,
            sale: les.nombre,
            entra: entraObj.nombre,
            sale_id: les.id,
            entra_id: entraObj.id || null,
            motivo: `Cambio obligado (${motivo})`,
          });
        }
      }
    }
  };

  let golesLocal = 0;
  let golesVis = 0;
  const cronica = [];
  const climaPartido = obtenerClimaPartido(partido);
  let ocasionesTotales = 0;
  let capArengoLoc = false;
  let capArengoVis = false;
  // 80% mérito (media, táctica/roles/atributos, capitán, DT, forma, hinchada) + 20% azar controlado
  const azarLoc = (Math.random() - 0.5) * 3.6;
  const azarVis = (Math.random() - 0.5) * 3.6;

  for (let min = 1; min <= 90; min++) {
    // Evaluar sustituciones del DT entre los minutos 55 y 80 según estrellas, marcador y directivas
    if (min >= 55 && min <= 80) {
      evaluarSustitucionMinuto(eqLoc, min, golesLocal - golesVis, cronica);
      evaluarSustitucionMinuto(eqVis, min, golesVis - golesLocal, cronica);
    }

    evaluarDisciplinaYLesion(eqLoc, min, cronica);
    evaluarDisciplinaYLesion(eqVis, min, cronica);

    const fatigaBase = min <= 55 ? 0 : ((min - 55) / 35) * 1.4;
    const pLoc = calcularPoderLineasParaLista(loc.club, eqLoc.enCancha, {
      formKey: loc.formKey,
      estiloKey: loc.estiloKey,
      dt: loc.entrenador,
      avgFallback: loc.ratingFallback,
      fatigaPenalty: fatigaBase,
      clima: climaPartido,
    });
    const pVis = calcularPoderLineasParaLista(vis.club, eqVis.enCancha, {
      formKey: vis.formKey,
      estiloKey: vis.estiloKey,
      dt: vis.entrenador,
      avgFallback: vis.ratingFallback,
      fatigaPenalty: fatigaBase,
      clima: climaPartido,
    });

    // El capitán con experiencia y buena moral evita caídas anímicas al ir abajo en el marcador
    const caidaAnimoLoc = golesLocal < golesVis ? -1.85 * (1 - pLoc.liderazgoCapitan.proteccionAnimo) : 0;
    const caidaAnimoVis = golesVis < golesLocal ? -1.85 * (1 - pVis.liderazgoCapitan.proteccionAnimo) : 0;

    if (
      !capArengoLoc &&
      golesLocal < golesVis &&
      pLoc.liderazgoCapitan.esLiderPleno &&
      min >= 30 &&
      min <= 82 &&
      ocasionesTotales < 4 &&
      Math.random() < 0.08
    ) {
      capArengoLoc = true;
      ocasionesTotales += 1;
      cronica.push({
        tipo: 'OCASION',
        min,
        lado: 'L',
        sub: 'CAPITAN',
        j: pLoc.liderazgoCapitan.capitan.nombre,
      });
    }
    if (
      !capArengoVis &&
      golesVis < golesLocal &&
      pVis.liderazgoCapitan.esLiderPleno &&
      min >= 30 &&
      min <= 82 &&
      ocasionesTotales < 4 &&
      Math.random() < 0.08
    ) {
      capArengoVis = true;
      ocasionesTotales += 1;
      cronica.push({
        tipo: 'OCASION',
        min,
        lado: 'V',
        sub: 'CAPITAN',
        j: pVis.liderazgoCapitan.capitan.nombre,
      });
    }

    const penExpulsados = (eqVis.rojas - eqLoc.rojas) * 4.5;
    const difLocal =
      (pLoc.poderAtaque + bonoEstadio + caidaAnimoLoc - pVis.poderDefensa) * 0.8 +
      (pLoc.poderMedio - pVis.poderMedio) * 0.4 +
      penExpulsados +
      azarLoc * 0.2;
    const difVis =
      (pVis.poderAtaque + caidaAnimoVis - pLoc.poderDefensa) * 0.8 +
      (pVis.poderMedio - pLoc.poderMedio) * 0.4 -
      penExpulsados +
      azarVis * 0.2;

    const lambdaLocal = clampNum(1.26 + difLocal * 0.088, 0.28, 4.1);
    const lambdaVis = clampNum(1.12 + difVis * 0.088, 0.24, 3.8);

    const fueGolLoc = golesLocal < 7 && Math.random() < lambdaLocal / 90;
    if (fueGolLoc) {
      golesLocal += 1;
      const jugGol = elegirGoleador(eqLoc.enCancha);
      const jugAsis = elegirAsistente(eqLoc.enCancha, jugGol);
      const stG = eqLoc.statsJug.get(jugGol.id || jugGol.nombre);
      if (stG) stG.goles += 1;
      if (jugAsis) {
        const stA = eqLoc.statsJug.get(jugAsis.id || jugAsis.nombre);
        if (stA) stA.asistencias += 1;
      }
      cronica.push({
        tipo: 'GOL',
        min,
        lado: 'L',
        jugador: jugGol.nombre,
        jugador_id: jugGol.id,
        asistencia: jugAsis?.nombre || null,
        asistencia_id: jugAsis?.id || null,
      });
    } else if (ocasionesTotales < 4 && Math.random() < (lambdaLocal / 90) * 1.45) {
      ocasionesTotales += 1;
      const rematador = elegirGoleador(eqLoc.enCancha);
      const arqRival = eqVis.enCancha.find((x) => x.posicion === 'POR');
      cronica.push({
        tipo: 'OCASION',
        min,
        lado: 'L',
        sub: Math.random() < 0.36 ? 'PALO' : 'ATAJADA',
        j: rematador.nombre,
        p: arqRival?.nombre || 'el arquero',
      });
    }

    const fueGolVis = golesVis < 7 && Math.random() < lambdaVis / 90;
    if (fueGolVis) {
      golesVis += 1;
      const jugGol = elegirGoleador(eqVis.enCancha);
      const jugAsis = elegirAsistente(eqVis.enCancha, jugGol);
      const stG = eqVis.statsJug.get(jugGol.id || jugGol.nombre);
      if (stG) stG.goles += 1;
      if (jugAsis) {
        const stA = eqVis.statsJug.get(jugAsis.id || jugAsis.nombre);
        if (stA) stA.asistencias += 1;
      }
      cronica.push({
        tipo: 'GOL',
        min,
        lado: 'V',
        jugador: jugGol.nombre,
        jugador_id: jugGol.id,
        asistencia: jugAsis?.nombre || null,
        asistencia_id: jugAsis?.id || null,
      });
    } else if (ocasionesTotales < 4 && Math.random() < (lambdaVis / 90) * 1.45) {
      ocasionesTotales += 1;
      const rematador = elegirGoleador(eqVis.enCancha);
      const arqRival = eqLoc.enCancha.find((x) => x.posicion === 'POR');
      cronica.push({
        tipo: 'OCASION',
        min,
        lado: 'V',
        sub: Math.random() < 0.36 ? 'PALO' : 'ATAJADA',
        j: rematador.nombre,
        p: arqRival?.nombre || 'el arquero',
      });
    }
  }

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

  // Valoraciones individuales del partido (4.8 - 10.0)
  const valoraciones = [];
  const armarNotasEquipo = (eq, gf, gc) => {
    const diff = clampNum((gf - gc) * 0.38, -1.0, 1.0);
    for (const [jid, mins] of eq.minutosJugados.entries()) {
      const st = eq.statsJug.get(jid);
      if (!st || mins <= 0) continue;
      const vallaInvicta = gc === 0 && (st.pos === 'POR' || st.pos === 'DEF') ? 0.5 : 0;
      const bonusMin = mins >= 70 ? 0.1 : -0.15;
      const bonusMedia = clampNum((st.media - 70) * 0.025, -0.3, 0.45);
      const notaRaw =
        6.2 +
        diff +
        vallaInvicta +
        bonusMin +
        bonusMedia +
        st.goles * 1.05 +
        st.asistencias * 0.65 -
        st.amarillas * 0.35 -
        st.rojas * 1.5 +
        (Math.random() - 0.5) * 0.7;
      const nota = Math.round(clampNum(notaRaw, 4.8, 10.0) * 10) / 10;
      valoraciones.push({
        id: st.id || jid,
        club_id: eq.clubId,
        nombre: st.nombre,
        pos: st.pos,
        min: mins,
        nota,
      });
    }
  };
  armarNotasEquipo(eqLoc, golesLocal, golesVis);
  armarNotasEquipo(eqVis, golesVis, golesLocal);

  cronica.sort((a, b) => a.min - b.min || (a.tipo === 'CAMBIO' ? -1 : 1));
  if (valoraciones.length > 0) {
    cronica.push({
      tipo: 'VALORACIONES',
      min: 99,
      lado: 'SYS',
      datos: valoraciones,
    });
  }

  const minutosPorJugador = {};
  for (const [jid, mins] of eqLoc.minutosJugados.entries()) {
    minutosPorJugador[jid] = (minutosPorJugador[jid] || 0) + mins;
  }
  for (const [jid, mins] of eqVis.minutosJugados.entries()) {
    minutosPorJugador[jid] = (minutosPorJugador[jid] || 0) + mins;
  }

  return {
    ...partido,
    goles_local: golesLocal,
    goles_visitante: golesVis,
    penales_local: penalesLocal,
    penales_visitante: penalesVis,
    jugado: true,
    cronica,
    _minutosPorJugador: minutosPorJugador,
    _lesiones: [...eqLoc.lesiones, ...eqVis.lesiones],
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

async function resolverOfertasMercadoEnJornada(siguienteJornada, recargarNotifs = []) {
  if (!state.sala) return;
  const mundo = await db.cargarMundoCompleto(state.sala.id);
  const ofertasAct = mundo.ofertas_mercado || mundo.ofertas_fichajes || [];
  if (ofertasAct.length === 0) return;

  const clubMap = new Map(mundo.clubes.map((c) => [c.id, { ...c }]));
  const jugMap = new Map(mundo.jugadores.map((j) => [j.id, { ...j }]));
  const presupuestos = new Map(mundo.clubes.map((c) => [c.id, Number(c.presupuesto || 0)]));
  const conteoPlantilla = new Map();
  const dorsalesPorClub = new Map();

  for (const j of mundo.jugadores) {
    if (j.club_id && !j.retirado) {
      conteoPlantilla.set(j.club_id, (conteoPlantilla.get(j.club_id) || 0) + 1);
      if (!dorsalesPorClub.has(j.club_id)) dorsalesPorClub.set(j.club_id, new Set());
      dorsalesPorClub.get(j.club_id).add(j.dorsal);
    }
  }

  const updatesOfertas = [];
  const updatesClubesMap = new Map();
  const updatesJugadores = [];
  const nuevosJugadores = [];
  const nuevosMovimientos = [];

  const ventana = obtenerEstadoVentanaMercado(mundo.sala, mundo.partidos, mundo.competiciones);
  const traspasosPendientesNuevos = [];
  const { fichados } = obtenerConfigSalaCatalogo();
  const fichadosSet = new Set(fichados);
  let cambioCatalogo = false;
  const persDeseadasOfertas = mundo.sala?.config_competiciones?.personalidades_deseados_ofertas || {};

  const registrarPersEnUpdate = (clubObj, jugId, persClave) => {
    if (!clubObj || !jugId || !PERSONALIDADES[persClave]) return;
    const prevUpd = updatesClubesMap.get(clubObj.id) || { id: clubObj.id };
    const dirBase = prevUpd.directiva_presidente || obtenerDirectivaPresidente(clubObj);
    const nuevaDir = {
      ...dirBase,
      personalidades_jugadores: { ...(dirBase.personalidades_jugadores || {}), [jugId]: persClave },
    };
    updatesClubesMap.set(clubObj.id, { ...prevUpd, directiva_presidente: nuevaDir });
  };

  const registrarHitoEnUpdate = (clubObj, tipo, payload) => {
    if (!clubObj || !clubObj.es_humano) return;
    const prevUpd = updatesClubesMap.get(clubObj.id) || { id: clubObj.id };
    const dirBase = prevUpd.directiva_presidente || obtenerDirectivaPresidente(clubObj);
    const nuevosHitos = registrarHitoEnObj(dirBase.hitos_presidente, tipo, payload);
    const nuevaDir = { ...dirBase, hitos_presidente: nuevosHitos };
    updatesClubesMap.set(clubObj.id, { ...prevUpd, directiva_presidente: nuevaDir });
    if (clubObj.manager_token) guardarHitosLocales(clubObj.manager_token, nuevosHitos);
  };

  // 1. Expirar ofertas Humano vs Humano tras 2 fechas sin respuesta
  for (const o of ofertasAct) {
    const esHum = o.tipo_objetivo === 'HUMANO' || (!o.tipo_objetivo && clubMap.get(o.club_origen_id)?.es_humano);
    if (!esHum) continue;
    if (o.estado !== 'PENDIENTE' && o.estado !== 'CONTRAOFERTA') continue;
    const jExpira = Number(o.jornada_expira || (Number(o.jornada_creada || 1) + 2));
    if (siguienteJornada >= jExpira) {
      updatesOfertas.push({
        id: o.id,
        estado: 'EXPIRADA',
        mensaje: 'Expirada automáticamente tras 2 fechas sin respuesta.',
      });
      if (o.club_ofertante_id === state.miClubId || o.club_origen_id === state.miClubId) {
        recargarNotifs.push('Una negociación entre clubes expiró tras 2 fechas sin respuesta.');
      }
    }
  }

  // 2. Resolver ofertas simultáneas por Agentes Libres o Jugadores de CPU / Catálogo a favor del mejor postor
  const gruposPujas = new Map();
  for (const o of ofertasAct) {
    if (o.estado !== 'PENDIENTE') continue;
    const clubOri = o.club_origen_id ? clubMap.get(o.club_origen_id) : null;
    const tipo = o.tipo_objetivo || (clubOri ? (clubOri.es_humano ? 'HUMANO' : 'CPU') : 'LIBRE');
    if (tipo !== 'LIBRE' && tipo !== 'CPU' && tipo !== 'CATALOGO') continue;

    const key = tipo === 'CATALOGO' ? `cat_${o.codigo_externo_jugador}` : `jug_${o.jugador_id}`;
    if (!gruposPujas.has(key)) gruposPujas.set(key, { tipo, items: [] });
    gruposPujas.get(key).items.push({ ...o, _tipoRes: tipo });
  }

  const buscarDorsalLibre = (clubId, sugerido = 1) => {
    if (!dorsalesPorClub.has(clubId)) dorsalesPorClub.set(clubId, new Set());
    const usados = dorsalesPorClub.get(clubId);
    let d = Math.max(1, Number(sugerido || 1));
    while (usados.has(d)) d++;
    usados.add(d);
    return d;
  };

  for (const grupo of gruposPujas.values()) {
    const tipo = grupo.tipo;
    const pujas = grupo.items.slice().sort((a, b) => {
      const scoreA = tipo === 'LIBRE'
        ? Number(a.salario_ofrecido || 0) * 10 + Number(a.monto_oferta || 0)
        : Number(a.monto_oferta || 0);
      const scoreB = tipo === 'LIBRE'
        ? Number(b.salario_ofrecido || 0) * 10 + Number(b.monto_oferta || 0)
        : Number(b.monto_oferta || 0);
      if (scoreB !== scoreA) return scoreB - scoreA;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });

    let ganador = null;
    for (const o of pujas) {
      const buyer = clubMap.get(o.club_ofertante_id);
      if (!buyer) {
        updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: 'Club ofertante no disponible' });
        continue;
      }

      const cajaActual = presupuestos.get(buyer.id) || 0;
      const montoPago = Math.max(0, Number(o.monto_oferta || 0));
      if (cajaActual < montoPago) {
        updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: 'Presupuesto insuficiente al cierre de fecha' });
        continue;
      }

      if (tipo === 'LIBRE') {
        const jug = jugMap.get(o.jugador_id);
        if (!jug || jug.club_id || !jug.en_mercado || jug.retirado) {
          updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: 'El agente libre ya firmó con otro club' });
          continue;
        }
        const rep = evaluarReputacionFichaje(buyer, jug);
        if (!rep.aceptado) {
          updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: rep.motivo });
          continue;
        }
        const salMin = calcularSalarioAgenteLibre(jug.media, jug.edad);
        const salAcordado = Math.max(salMin, Number(o.salario_ofrecido || salMin));
        const nombreFinal = String(o.nombre_deseado || '').trim() || jug.nombre;
        const anios = clampNum(Number(o.anios_contrato || 3), 1, 4);
        const clausulaNew = calcularClausulaDefecto(jug.valor || calcularValorJugador(jug.media, jug.edad), jug.media);

        presupuestos.set(buyer.id, cajaActual - montoPago);
        const prevB = updatesClubesMap.get(buyer.id) || { id: buyer.id };
        updatesClubesMap.set(buyer.id, { ...prevB, presupuesto: cajaActual - montoPago });
        jug.en_mercado = false;

        if (ventana.abierta) {
          const dorsal = buscarDorsalLibre(buyer.id, 19);
          const persDeseada = PERSONALIDADES[persDeseadasOfertas[o.id]] ? persDeseadasOfertas[o.id] : null;
          jug.club_id = buyer.id;
          updatesJugadores.push({
            id: jug.id,
            club_id: buyer.id,
            en_mercado: false,
            nombre: nombreFinal,
            titular: false,
            dorsal,
            forma: 4,
            animo: 4,
            salario: salAcordado,
            anios_contrato: anios,
            minutos_temporada: 0,
            ...(persDeseada ? { personalidad: persDeseada } : {}),
            clausula_rescision: clausulaNew,
          });
          if (persDeseada) registrarPersEnUpdate(buyer, jug.id, persDeseada);
          updatesOfertas.push({ id: o.id, estado: 'CONCRETADA', mensaje: `Ganador de puja · Incorporado como ${nombreFinal}` });
          if (buyer.id === state.miClubId) recargarNotifs.push(`¡Ganaste la puja por ${nombreFinal} (Libre)!`);
        } else {
          const persDeseada = PERSONALIDADES[persDeseadasOfertas[o.id]] ? persDeseadasOfertas[o.id] : null;
          updatesJugadores.push({ id: jug.id, en_mercado: false });
          traspasosPendientesNuevos.push({
            id: uuid(),
            tipo: 'LIBRE',
            jugador_id: jug.id,
            club_destino_id: buyer.id,
            nombre_deseado: nombreFinal,
            personalidad_deseada: persDeseada,
            salario: salAcordado,
            anios_contrato: anios,
            clausula_rescision: clausulaNew,
            ventana_objetivo: ventana.proximaVentana,
          });
          updatesOfertas.push({
            id: o.id,
            estado: 'CONCRETADA',
            mensaje: `Acuerdo cerrado · ${nombreFinal} llega en ${ventana.proximaVentana}`,
          });
          if (buyer.id === state.miClubId) recargarNotifs.push(`¡Ganaste a ${nombreFinal}! Llegará en ${ventana.proximaVentana}.`);
        }

        nuevosMovimientos.push(
          crearMovimiento(
            mundo.sala.id,
            buyer.id,
            mundo.sala.temporada_actual,
            'FICHAJE',
            `Fichaje libre al cierre de fecha: ${nombreFinal} (Sueldo ${formatoDinero(salAcordado)}/f · ${anios}a)`,
            -montoPago
          )
        );
        registrarHitoEnUpdate(buyer, 'LOGRO', { codigo: 'PRIMER_FICHAJE', detalle: nombreFinal, temporada: mundo.sala.temporada_actual });
        ganador = o;
        break;
      }

      if (tipo === 'CPU') {
        const jug = jugMap.get(o.jugador_id);
        const origen = jug?.club_id ? clubMap.get(jug.club_id) : null;
        if (!jug || !origen || origen.es_humano || (conteoPlantilla.get(origen.id) || 0) <= 11) {
          updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: 'El jugador ya no está disponible en ese club' });
          continue;
        }
        const rep = evaluarReputacionFichaje(buyer, jug, { clubOrigen: origen });
        if (!rep.aceptado) {
          updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: rep.motivo });
          continue;
        }
        const factorMedia = 1.12 + Math.max(0, jug.media - 68) * 0.016;
        const reservaBase = Math.max(200000, Math.round((jug.valor * factorMedia) / 50000) * 50000);
        const enCrisis = esJugadorEnCrisis(jug.id, origen);
        const reservaMin = enCrisis ? Math.max(100000, Math.round((reservaBase * 0.5) / 50000) * 50000) : reservaBase;
        if (montoPago < reservaMin) {
          updatesOfertas.push({
            id: o.id,
            estado: 'RECHAZADA',
            mensaje: `${origen.nombre} rechazó ${formatoDinero(montoPago)} (pedía ≥ ${formatoDinero(reservaMin)})`,
          });
          if (buyer.id === state.miClubId) {
            recargarNotifs.push(`${origen.nombre} rechazó tu oferta por ${jug.nombre}.`);
          }
          continue;
        }

        const nombreFinal = String(o.nombre_deseado || '').trim() || jug.nombre;
        const anios = clampNum(Number(o.anios_contrato || 3), 1, 4);
        const salarioNew = calcularSalarioEsperado(jug.media, jug.edad);
        const clausulaNew = calcularClausulaDefecto(jug.valor || calcularValorJugador(jug.media, jug.edad), jug.media);

        const copRepCpu = await repartirPagoConCopropiedad({
          jugadorId: jug.id,
          jugadorNombre: jug.nombre,
          clubVendedorId: origen.id,
          clubCompradorId: buyer.id,
          montoTotal: montoPago,
          concepto: `Puja a ${buyer.nombre}`,
          temporada: mundo.sala.temporada_actual,
          salaId: mundo.sala.id,
          clubMap,
        });
        const montoParaOrigen = copRepCpu.montoVendedor;

        presupuestos.set(buyer.id, cajaActual - montoPago);
        const prevB = updatesClubesMap.get(buyer.id) || { id: buyer.id };
        updatesClubesMap.set(buyer.id, { ...prevB, presupuesto: cajaActual - montoPago });
        if (montoParaOrigen > 0) {
          const cajaOrig = presupuestos.get(origen.id) || 0;
          presupuestos.set(origen.id, cajaOrig + montoParaOrigen);
          const prevO = updatesClubesMap.get(origen.id) || { id: origen.id };
          updatesClubesMap.set(origen.id, { ...prevO, presupuesto: cajaOrig + montoParaOrigen });
        }
        conteoPlantilla.set(origen.id, (conteoPlantilla.get(origen.id) || 1) - 1);
        conteoPlantilla.set(buyer.id, (conteoPlantilla.get(buyer.id) || 0) + 1);

        if (ventana.abierta) {
          const dorsal = buscarDorsalLibre(buyer.id, jug.dorsal || 1);
          jug.club_id = buyer.id;
          updatesJugadores.push({
            id: jug.id,
            club_id: buyer.id,
            en_mercado: false,
            nombre: nombreFinal,
            titular: false,
            dorsal,
            forma: 4,
            animo: 4,
            salario: salarioNew,
            anios_contrato: anios,
            minutos_temporada: 0,
            clausula_rescision: clausulaNew,
            personalidad: catJug.personalidad || asignarPersonalidadDefecto({ nombre: nombreFinal, edad: catJug.edad }),
            max_ranuras_virtud: calcularMaxRanurasVirtud({ nombre: nombreFinal, media: catJug.media, potencial: catJug.potencial }),
            virtudes: Array.isArray(catJug.virtudes) ? catJug.virtudes : [],
          });
          updatesOfertas.push({ id: o.id, estado: 'CONCRETADA', mensaje: `Mejor postor · Incorporado como ${nombreFinal}` });
          if (buyer.id === state.miClubId) recargarNotifs.push(`¡Fichaste a ${nombreFinal} como mejor postor!`);
        } else {
          traspasosPendientesNuevos.push({
            id: uuid(),
            tipo: 'CPU',
            jugador_id: jug.id,
            club_destino_id: buyer.id,
            club_origen_id: origen.id,
            nombre_deseado: nombreFinal,
            salario: salarioNew,
            anios_contrato: anios,
            clausula_rescision: clausulaNew,
            ventana_objetivo: ventana.proximaVentana,
          });
          updatesOfertas.push({
            id: o.id,
            estado: 'CONCRETADA',
            mensaje: `Acuerdo cerrado · ${nombreFinal} llega en ${ventana.proximaVentana}`,
          });
          if (buyer.id === state.miClubId) recargarNotifs.push(`¡Fichaje acordado por ${nombreFinal}! Llega en ${ventana.proximaVentana}.`);
        }

        nuevosMovimientos.push(
          crearMovimiento(
            mundo.sala.id,
            buyer.id,
            mundo.sala.temporada_actual,
            'FICHAJE',
            `Compra al cierre de fecha: ${nombreFinal} (${origen.nombre} · ${anios}a)`,
            -montoPago
          )
        );
        registrarHitoEnUpdate(buyer, 'COMPRA', { jugador: nombreFinal, monto: montoPago, origen: origen.nombre, temporada: mundo.sala.temporada_actual });
        registrarHitoEnUpdate(buyer, 'LOGRO', { codigo: 'PRIMER_FICHAJE', detalle: nombreFinal, temporada: mundo.sala.temporada_actual });
        ganador = o;
        break;
      }

      if (tipo === 'CATALOGO') {
        const extRaw = String(o.codigo_externo_jugador || '');
        const [catClubCod, ...restId] = extRaw.split('::');
        const catJugId = restId.join('::') || extRaw;
        const catClub = catalogoClubPorCodigo(catClubCod);
        const catJug = catClub?.jugadores?.find((p) => p.id === catJugId);
        if (!catClub || !catJug || fichadosSet.has(catJug.id)) {
          updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: 'Futbolista internacional ya transferido' });
          continue;
        }
        const rep = evaluarReputacionFichaje(buyer, catJug, { catClub });
        if (!rep.aceptado) {
          updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: rep.motivo });
          continue;
        }
        const valorBase = catJug.valor || calcularValorJugador(catJug.media, catJug.edad);
        const factorMedia = 1.15 + Math.max(0, catJug.media - 70) * 0.018;
        const repClub = catClub.reputacion || catClub.ranking || 76;
        const factorRep = repClub >= 88 ? 1.05 : repClub >= 80 ? 1.01 : 0.96;
        const reservaMin = Math.max(250000, Math.round((valorBase * factorMedia * factorRep) / 50000) * 50000);
        if (montoPago < reservaMin) {
          updatesOfertas.push({
            id: o.id,
            estado: 'RECHAZADA',
            mensaje: `${catClub.nombre} rechazó ${formatoDinero(montoPago)} (pedía ≥ ${formatoDinero(reservaMin)})`,
          });
          if (buyer.id === state.miClubId) {
            recargarNotifs.push(`${catClub.nombre} rechazó tu oferta por ${catJug.nombre}.`);
          }
          continue;
        }

        const nombreFinal = String(o.nombre_deseado || '').trim() || catJug.nombre;
        const anios = clampNum(Number(o.anios_contrato || 3), 1, 4);
        const salarioNew = calcularSalarioEsperado(catJug.media, catJug.edad);
        const clausulaNew = calcularClausulaDefecto(valorBase, catJug.media);

        presupuestos.set(buyer.id, cajaActual - montoPago);
        const prevB = updatesClubesMap.get(buyer.id) || { id: buyer.id };
        updatesClubesMap.set(buyer.id, { ...prevB, presupuesto: cajaActual - montoPago });
        fichadosSet.add(catJug.id);
        cambioCatalogo = true;

        if (ventana.abierta) {
          const dorsal = buscarDorsalLibre(buyer.id, catJug.dorsal || 1);
          const secCat = generarAtributosSecundarios({
            nombre: nombreFinal,
            posicion: catJug.posicion,
            media: catJug.media,
            dorsal,
          });
          nuevosJugadores.push({
            id: uuid(),
            sala_id: mundo.sala.id,
            club_id: buyer.id,
            nombre: nombreFinal,
            posicion: catJug.posicion,
            edad: catJug.edad,
            media: catJug.media,
            potencial: catJug.potencial,
            valor: valorBase,
            dorsal,
            titular: false,
            en_mercado: false,
            es_canterano: false,
            retirado: false,
            velocidad: catJug.velocidad ?? secCat.velocidad,
            altura: catJug.altura ?? secCat.altura,
            tecnica: catJug.tecnica ?? secCat.tecnica,
            forma: 4,
            animo: 4,
            salario: salarioNew,
            anios_contrato: anios,
            minutos_temporada: 0,
            clausula_rescision: clausulaNew,
          });
          updatesOfertas.push({ id: o.id, estado: 'CONCRETADA', mensaje: `Mejor postor · Llegó como ${nombreFinal}` });
          if (buyer.id === state.miClubId) recargarNotifs.push(`¡Fichaje internacional cerrado: ${nombreFinal}!`);
        } else {
          traspasosPendientesNuevos.push({
            id: uuid(),
            tipo: 'CATALOGO',
            club_destino_id: buyer.id,
            cat_jugador: catJug,
            nombre_deseado: nombreFinal,
            salario: salarioNew,
            anios_contrato: anios,
            clausula_rescision: clausulaNew,
            ventana_objetivo: ventana.proximaVentana,
          });
          updatesOfertas.push({
            id: o.id,
            estado: 'CONCRETADA',
            mensaje: `Acuerdo cerrado · Llega en ${ventana.proximaVentana}`,
          });
          if (buyer.id === state.miClubId) recargarNotifs.push(`¡Fichaje acordado: ${nombreFinal} llegará en ${ventana.proximaVentana}!`);
        }

        nuevosMovimientos.push(
          crearMovimiento(
            mundo.sala.id,
            buyer.id,
            mundo.sala.temporada_actual,
            'FICHAJE',
            `Fichaje internacional: ${nombreFinal} (${catClub.nombre} · ${catClub.pais})`,
            -montoPago
          )
        );
        registrarHitoEnUpdate(buyer, 'COMPRA', { jugador: nombreFinal, monto: montoPago, origen: catClub.nombre, temporada: mundo.sala.temporada_actual });
        registrarHitoEnUpdate(buyer, 'LOGRO', { codigo: 'PRIMER_FICHAJE', detalle: nombreFinal, temporada: mundo.sala.temporada_actual });
        ganador = o;
        break;
      }
    }

    // Marcar como rechazadas las demás ofertas que perdieron frente al mejor postor
    if (ganador) {
      for (const o of pujas) {
        if (o.id === ganador.id || updatesOfertas.some((u) => u.id === o.id)) continue;
        updatesOfertas.push({
          id: o.id,
          estado: 'RECHAZADA',
          mensaje: 'Superada por un mejor postor al simular la fecha.',
        });
      }
    }
  }

  if (updatesClubesMap.size > 0) await db.actualizarLote('clubes', Array.from(updatesClubesMap.values()));
  if (updatesJugadores.length > 0) await db.actualizarLote('jugadores', updatesJugadores);
  if (nuevosJugadores.length > 0) await db.insertar('jugadores', nuevosJugadores);
  if (nuevosMovimientos.length > 0) await db.insertar('movimientos_financieros', nuevosMovimientos);
  if (updatesOfertas.length > 0) await db.actualizarLote('ofertas_mercado', updatesOfertas);
  if (cambioCatalogo || traspasosPendientesNuevos.length > 0) {
    await guardarConfigCompeticionesSala(mundo.sala.id, (cfg) => {
      cfg.fichados_catalogo = Array.from(fichadosSet);
      const prevPend = Array.isArray(cfg.traspasos_pendientes) ? cfg.traspasos_pendientes : [];
      cfg.traspasos_pendientes = [...prevPend, ...traspasosPendientesNuevos];
      return cfg;
    });
  }
}

async function simularPartidosLote(partidosASimular, recargarUI = true) {
  if (!state.sala || partidosASimular.length === 0) return;

  const actualizadosConMin = partidosASimular.map(simularPartidoIndividual);
  const minutosRealesPorJugador = new Map();
  const sustituidoEntradaSet = new Set();
  const sustituidoSalidaSet = new Set();
  const nuevasLesionesLote = [];

  const actualizadosPartidos = actualizadosConMin.map(({ _minutosPorJugador, _lesiones, ...partidoLimpio }) => {
    if (_minutosPorJugador) {
      for (const [jid, mins] of Object.entries(_minutosPorJugador)) {
        minutosRealesPorJugador.set(jid, (minutosRealesPorJugador.get(jid) || 0) + Number(mins || 0));
      }
    }
    if (Array.isArray(_lesiones) && _lesiones.length > 0) {
      nuevasLesionesLote.push(..._lesiones);
    }
    if (Array.isArray(partidoLimpio.cronica)) {
      for (const ev of partidoLimpio.cronica) {
        if (ev?.tipo === 'CAMBIO') {
          if (ev.entra_id) sustituidoEntradaSet.add(ev.entra_id);
          if (ev.sale_id) sustituidoSalidaSet.add(ev.sale_id);
        }
      }
    }
    return partidoLimpio;
  });

  const compMap = new Map(state.competiciones.map((c) => [c.id, c]));
  const partMap = new Map(state.participantes.map((p) => [`${p.competicion_id}_${p.club_id}`, { ...p }]));
  const clubMap = new Map(state.clubes.map((c) => [c.id, { ...c }]));
  const deltasPresupuesto = new Map();
  const nuevosMovimientos = [];
  const obrasCompletadasMiClub = [];
  const premiosMiClub = [];
  const mercadoNotifsMiClub = [];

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
      const estrellasMediaticas = state.jugadores
        .filter((p) => p.club_id === locClub.id && !p.retirado && p.titular)
        .map(normalizarAtributosJugador)
        .filter((p) => p.virtudes.includes('ESTRELLA_MEDIATICA')).length;
      const bonoMediatico = 1 + Math.min(0.25, estrellasMediaticas * 0.12);
      const ocupacion = clampNum(0.58 + estCfg.cesped * 0.05 + (locClub.es_humano ? 0.08 : 0) + (moralAct - 50) * 0.0028, 0.38, 0.98);
      const precioEntrada = esPrimera ? 16 : 11;
      const taquilla = Math.round((cap * ocupacion * precioEntrada * bonoMediatico) / 5000) * 5000;
      const comercioFinal = Math.round((comercio * bonoMediatico) / 5000) * 5000;
      sumarCaja(
        locClub.id,
        taquilla + comercioFinal,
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

  // Nómina salarial proporcional por partido jugado (aplica reparto de sueldo en préstamos activos)
  const prestamosActivos = obtenerPrestamosActivosSala();
  const prestamoPorJugId = new Map(prestamosActivos.map((pr) => [pr.jugador_id, pr]));
  const prestamosCedidosPorClub = new Map();
  for (const pr of prestamosActivos) {
    if (!pr.club_cedente_id) continue;
    if (!prestamosCedidosPorClub.has(pr.club_cedente_id)) prestamosCedidosPorClub.set(pr.club_cedente_id, []);
    prestamosCedidosPorClub.get(pr.club_cedente_id).push(pr);
  }

  for (const [cid, countPartidos] of partidosPorClubCount.entries()) {
    const club = clubMap.get(cid);
    if (!club || (!club.es_humano && club.pais !== 'Argentina')) continue;
    let masaSalarial = state.jugadores
      .filter((p) => p.club_id === cid && !p.retirado)
      .reduce((s, p) => {
        const sal = normalizarAtributosJugador(p).salario;
        const prRec = prestamoPorJugId.get(p.id);
        if (prRec && prRec.club_receptor_id === cid) {
          return s + Math.round((sal * clampNum(Number(prRec.pct_sueldo_receptor ?? 50), 0, 100)) / 100);
        }
        return s + sal;
      }, 0);
    for (const prCed of prestamosCedidosPorClub.get(cid) || []) {
      const jugCed = state.jugadores.find((x) => x.id === prCed.jugador_id);
      if (!jugCed) continue;
      const sal = normalizarAtributosJugador(jugCed).salario;
      const pctCedente = 100 - clampNum(Number(prCed.pct_sueldo_receptor ?? 50), 0, 100);
      masaSalarial += Math.round((sal * pctCedente) / 100);
    }
    const gastoFecha = Math.round((masaSalarial * 0.14 * countPartidos) / 1000) * 1000;
    if (gastoFecha > 0) {
      sumarCaja(cid, -gastoFecha, 'SALARIOS_PLANTILLA', `Nómina salarial (${countPartidos} fecha/s)`);
    }
  }

  // 2. Avance de obras del estadio, Moral de la Hinchada y control de Crisis Financiera (3 fechas en negativo)
  const clubesActualizados = [];
  const crisisJugUpdates = [];
  const noticiasCrisis = [];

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
    const nuevoPres = (club.presupuesto || 0) + delta;
    const dir = obtenerDirectivaPresidente(club);
    const prevNeg = dir.fechas_negativo || 0;
    const nuevoNeg = nuevoPres < 0 ? prevNeg + 1 : 0;
    let nuevaCrisis = dir.crisis_financiera;
    let crisisIds = dir.crisis_jugadores_ids.slice();
    let hitosAct = dir.hitos_presidente;
    let cambioCrisis = nuevoNeg !== prevNeg;

    if (nuevoNeg >= 3 && !dir.crisis_financiera) {
      const plantillaClub = state.jugadores
        .filter((j) => j.club_id === club.id && !j.retirado && !esJugadorPrestamoRecibido(j, club) && !esJugadorCedidoAFilial(j.id, club))
        .map(normalizarAtributosJugador)
        .sort((a, b) => b.salario - a.salario);
      const maxLiberables = Math.max(0, plantillaClub.length - 11);
      const afectados = plantillaClub.slice(0, Math.min(3, maxLiberables));
      if (afectados.length > 0) {
        nuevaCrisis = true;
        crisisIds = afectados.map((a) => a.id);
        cambioCrisis = true;
        for (const af of afectados) {
          crisisJugUpdates.push({
            id: af.id,
            en_mercado: true,
            anios_contrato: Math.min(1, af.anios_contrato || 1),
            animo: 1,
          });
        }
        const nombresAf = afectados.map((a) => `${a.nombre} (${formatoDinero(obtenerPrecioCrisisJugador(a, { ...club, directiva_presidente: { ...dir, crisis_financiera: true, crisis_jugadores_ids: crisisIds } }).valor)})`).join(', ');
        noticiasCrisis.push({
          club,
          mensaje: `🚨 CRISIS FINANCIERA: ${club.nombre} suma 3 fechas con saldo negativo (${formatoDinero(nuevoPres)}). Sus mejor pagos piden libertad a fin de temporada y salen al 50% de su valor: ${nombresAf}.`,
        });
        if (club.id === state.miClubId) {
          mercadoNotifsMiClub.push('¡Crisis financiera! Tus mejor pagos salen en venta de emergencia al 50%.');
        }
      }
    } else if (nuevoNeg === 0 && dir.crisis_financiera) {
      nuevaCrisis = false;
      crisisIds = [];
      cambioCrisis = true;
      if (club.es_humano) {
        hitosAct = registrarHitoEnObj(hitosAct, 'LOGRO', {
          codigo: 'SOBREVIVIO_CRISIS',
          detalle: club.nombre,
          temporada: state.sala.temporada_actual,
        });
        if (club.manager_token) guardarHitosLocales(club.manager_token, hitosAct);
      }
      if (club.id === state.miClubId) {
        mercadoNotifsMiClub.push('¡Caja saneada! Saliste de la crisis financiera.');
      }
    }

    const armoniaClub = calcularArmoniaVestuario(club);
    const deltaMoral = (deltasMoral.get(club.id) || 0) + bonusMoralObra + (nuevaCrisis ? -2 : 0) + (armoniaClub.score < 42 ? -2 : 0);
    const moralAnterior = normalizarMoralHinchada(club);
    const moralNueva = clampNum(moralAnterior + deltaMoral, 15, 100);

    const listoSiguiente = club.es_humano ? Boolean(dir.modo_vacaciones) : false;
    const cambioListo = Boolean(club.listo_siguiente_jornada) !== listoSiguiente;

    if (cambioObra || delta !== 0 || moralNueva !== moralAnterior || cambioCrisis || cambioListo || armoniaClub.score !== club.armonia_vestuario) {
      estCfg.obras = obrasRestantes;
      const nuevoNivel = Math.max(1, Math.min(5, Math.round((estCfg.tribunas + estCfg.cesped + estCfg.comercio) / 3)));
      const nuevaDir = {
        ...dir,
        fechas_negativo: nuevoNeg,
        crisis_financiera: nuevaCrisis,
        crisis_jugadores_ids: crisisIds,
        hitos_presidente: hitosAct,
      };
      clubesActualizados.push({
        id: club.id,
        presupuesto: nuevoPres,
        estadio_config: estCfg,
        estadio_nivel: nuevoNivel,
        moral_hinchada: moralNueva,
        armonia_vestuario: armoniaClub.score,
        directiva_presidente: nuevaDir,
        listo_siguiente_jornada: listoSiguiente,
      });
    }
  }

  // 2b. Actualización de Forma Física, Estado de Ánimo, Armonía y Minutos Reales Jugados
  const jugadoresEstadoUpdates = [];
  const crisisUpdateMap = new Map(crisisJugUpdates.map((u) => [u.id, u]));
  const armoniaPorClubMap = new Map();
  for (const club of clubMap.values()) {
    armoniaPorClubMap.set(club.id, calcularArmoniaVestuario(club));
  }
  for (const jRaw of state.jugadores) {
    if (!jRaw.club_id || jRaw.retirado) continue;
    const resClub = resultadoPorClub.get(jRaw.club_id);
    if (!resClub) continue;

    const j = normalizarAtributosJugador(jRaw);
    const clubDueno = clubMap.get(j.club_id);
    const armoniaDueno = armoniaPorClubMap.get(j.club_id)?.score ?? 70;
    const cobraPoco = j.salario < j.salarioEsperado * 0.85 || ((clubDueno?.presupuesto || 0) < 350000 && j.media >= 68);
    const minutosGanados = minutosRealesPorJugador.get(j.id) || 0;
    const entroDesdeBanco = sustituidoEntradaSet.has(j.id);
    const salioPorCambio = sustituidoSalidaSet.has(j.id);
    const esMotorIncansable = j.virtudes.includes('MOTOR_INCANSABLE');
    const esEstrellaMediatica = j.virtudes.includes('ESTRELLA_MEDIATICA');

    let nuevaForma = j.forma;
    let nuevoAnimo = j.animo;
    let pideSalidaPorArmonia = false;

    if (j.titular) {
      if (salioPorCambio && Math.random() < 0.45) nuevaForma++;
      else if (esMotorIncansable && !salioPorCambio && Math.random() < 0.34) nuevaForma--;
      else if (resClub === 'G' && Math.random() < 0.38) nuevaForma++;
      else if (j.edad >= 31 && !salioPorCambio && Math.random() < 0.36) nuevaForma--;
      else if (resClub === 'P' && Math.random() < 0.26) nuevaForma--;

      const liderCapClub = calcularLiderazgoCapitan(clubDueno);
      const probCaidaDerrota = 0.2 * (1 - liderCapClub.proteccionAnimo * 0.72);
      if (cobraPoco && Math.random() < 0.34) nuevoAnimo--;
      else if (resClub === 'G' && !cobraPoco && Math.random() < 0.42) nuevoAnimo++;
      else if (resClub === 'P' && Math.random() < probCaidaDerrota) nuevoAnimo--;
    } else if (entroDesdeBanco || minutosGanados > 0) {
      if (j.pedir_continuidad || obtenerContinuidadClubSet(clubDueno).has(j.id)) {
        if (Math.random() < 0.72) nuevoAnimo++;
      } else if (Math.random() < 0.48) {
        nuevoAnimo++;
      }
      if (j.forma < 4 && Math.random() < 0.35) nuevaForma++;
    } else {
      if (j.forma < 4 && Math.random() < 0.55) nuevaForma++;
      if (esEstrellaMediatica && Math.random() < 0.65) nuevoAnimo--;
      else if (j.media >= 63 && Math.random() < 0.42) nuevoAnimo--;
      else if (cobraPoco && Math.random() < 0.32) nuevoAnimo--;
    }

    if (armoniaDueno < 42 && !j.es_capitan) {
      if (Math.random() < 0.42) nuevoAnimo--;
      if (nuevoAnimo <= 1 && !j.titular && !j.en_mercado && Math.random() < 0.3) {
        pideSalidaPorArmonia = true;
      }
    }

    nuevaForma = clampNum(nuevaForma, 1, 5);
    nuevoAnimo = clampNum(nuevoAnimo, 1, 5);
    const nuevosMinutos = j.minutos_temporada + minutosGanados;
    const extraCrisis = crisisUpdateMap.get(j.id);

    if (nuevaForma !== jRaw.forma || nuevoAnimo !== jRaw.animo || minutosGanados > 0 || extraCrisis || pideSalidaPorArmonia) {
      jugadoresEstadoUpdates.push({
        id: j.id,
        forma: nuevaForma,
        animo: extraCrisis ? 1 : nuevoAnimo,
        minutos_temporada: nuevosMinutos,
        ...(extraCrisis
          ? { en_mercado: true, anios_contrato: extraCrisis.anios_contrato }
          : pideSalidaPorArmonia
          ? { en_mercado: true }
          : {}),
      });
    }
  }

  await db.actualizarLote('partidos', actualizadosPartidos);
  await db.actualizarLote('participantes_competicion', Array.from(partMap.values()));
  if (clubesActualizados.length > 0) await db.actualizarLote('clubes', clubesActualizados);
  if (jugadoresEstadoUpdates.length > 0) await db.actualizarLote('jugadores', jugadoresEstadoUpdates);
  for (const nCr of noticiasCrisis) {
    await publicarNoticiaChat(state.sala.id, nCr.club, 'Boletín Financiero', nCr.mensaje, 'NEGOCIACION');
  }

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

  const siguienteJornada =
    partidosPendientesTotales.length === 0
      ? (mundoPost.sala.jornada_actual || 1) + 1
      : Math.min(...partidosPendientesTotales.map((p) => p.jornada));

  // Actualizar lesiones activas en config_competiciones (decrementar previas y sumar nuevas)
  const cfgSalaAct =
    mundoPost.sala.config_competiciones && typeof mundoPost.sala.config_competiciones === 'object'
      ? { ...mundoPost.sala.config_competiciones }
      : {};
  const lesionesAct = { ...(cfgSalaAct.lesiones_activas && typeof cfgSalaAct.lesiones_activas === 'object' ? cfgSalaAct.lesiones_activas : {}) };
  let cambioLesiones = false;
  for (const [jid, infoLes] of Object.entries(lesionesAct)) {
    const rem = Number(infoLes?.fechas || 0) - 1;
    if (rem <= 0) {
      delete lesionesAct[jid];
      cambioLesiones = true;
    } else {
      lesionesAct[jid] = { ...infoLes, fechas: rem };
      cambioLesiones = true;
    }
  }
  for (const les of nuevasLesionesLote) {
    if (!les.jugador_id) continue;
    lesionesAct[les.jugador_id] = {
      fechas: les.fechas,
      tipo: les.tipo,
      desde_jornada: mundoPost.sala.jornada_actual || 1,
    };
    cambioLesiones = true;
    if (les.club_id === state.miClubId) {
      mercadoNotifsMiClub.push(`Parte médico: ${les.nombre} estará de baja ${les.fechas} fecha(s) (${les.tipo}).`);
    }
  }
  if (cambioLesiones) {
    cfgSalaAct.lesiones_activas = lesionesAct;
    mundoPost.sala.config_competiciones = cfgSalaAct;
  }

  let cambioConfigVivo = false;
  if (recargarUI) {
    const jornadaJugada = partidosASimular[0]?.jornada || mundoPost.sala.jornada_actual || 1;
    cfgSalaAct.horario_proxima_fecha = null;
    cfgSalaAct.transmision_vivo = {
      id: uuid(),
      temporada: mundoPost.sala.temporada_actual,
      jornada: jornadaJugada,
      inicio_ms: Date.now(),
      duracion_ms: 90000,
      partido_ids: actualizadosPartidos.map((p) => p.id),
    };
    mundoPost.sala.config_competiciones = cfgSalaAct;
    cambioConfigVivo = true;
  }

  if (partidosPendientesTotales.length === 0) {
    await db.actualizarPorId('salas', mundoPost.sala.id, {
      fase_estado: 'FIN_TEMPORADA',
      ...(cambioLesiones || cambioConfigVivo ? { config_competiciones: cfgSalaAct } : {}),
    });
  } else {
    await db.actualizarPorId('salas', mundoPost.sala.id, {
      jornada_actual: siguienteJornada,
      fase_estado: 'EN_CURSO',
      ...(cambioLesiones || cambioConfigVivo ? { config_competiciones: cfgSalaAct } : {}),
    });
  }

  // 3. Resolver ofertas simultáneas (Libres/CPU) y expirar ofertas Humano vs Humano tras 2 fechas
  await resolverOfertasMercadoEnJornada(siguienteJornada, mercadoNotifsMiClub);

  // 4. Eventos aleatorios leves, ofertas espontáneas por actualidad, Fecha FIFA y traspasos de ventana
  if (partidosPendientesTotales.length > 0) {
    await generarEventosAleatoriosLeves(state.sala.id, siguienteJornada, mundoPost.clubes, mercadoNotifsMiClub);
    await generarOfertasEspontaneasMercado(
      state.sala.id,
      siguienteJornada,
      mundoPost.clubes,
      mundoPost.jugadores,
      mundoPost.ofertas,
      mercadoNotifsMiClub
    );
    await procesarFechaFIFA(state.sala.id, mundoPost.sala.temporada_actual, siguienteJornada, mercadoNotifsMiClub);
    const vPost = obtenerEstadoVentanaMercado(
      { ...mundoPost.sala, jornada_actual: siguienteJornada, fase_estado: 'EN_CURSO' },
      mundoPost.partidos,
      mundoPost.competiciones
    );
    if (vPost.abierta && obtenerTraspasosPendientesSala(mundoPost.sala).length > 0) {
      await ejecutarTraspasosVentana(state.sala.id, vPost.nombreVentana, mercadoNotifsMiClub);
    }
  }

  if (recargarUI) {
    await abrirSala(state.sala.id);
    if (obrasCompletadasMiClub.length > 0) {
      toast(`Obra finalizada en estadio: ${obrasCompletadasMiClub.join(', ')}`);
    }
    if (premiosMiClub.length > 0) {
      toast(`Premio ganado: ${premiosMiClub[0]}`);
    }
    if (mercadoNotifsMiClub.length > 0) {
      toast(mercadoNotifsMiClub[0]);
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
    state.ofertas = refrescado.ofertas_mercado || refrescado.ofertas_fichajes || [];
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
  toast(`Jornada ${minJ} en vivo (90 minutos en 90 segundos)`);
  if (isTransmisionEnVivoActiva(state.sala)) {
    abrirModalTransmisionEnVivo();
  }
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
  const idNew = uuid();
  return {
    id: idNew,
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
    clausula_rescision: calcularClausulaDefecto(calcularValorJugador(media, edad), media),
    personalidad: asignarPersonalidadDefecto({ id: idNew, nombre, edad }),
    max_ranuras_virtud: calcularMaxRanurasVirtud({ id: idNew, nombre, media, potencial }),
    virtudes: [],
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
    const prestamosConOpcion = obtenerPrestamosActivosSala().filter(
      (pr) => pr.club_receptor_id === club.id && Number(pr.opcion_compra_monto || 0) > 0
    );

    const html = `
      <div class="space-y-4">
        <div class="flex items-center justify-between border-b border-white/10 pb-3">
          <div>
            <p class="text-xs text-amber-400 font-semibold">Cierre de Temporada ${state.sala.temporada_actual}</p>
            <h3 class="font-display text-2xl font-bold text-white">Contratos por Vencer y Préstamos</h3>
          </div>
          <button id="cerrar-modal-ren-fin" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
        </div>

        <p class="text-xs text-slate-300">
          Los jugadores que no renueven antes de cambiar de temporada quedarán con <strong class="text-white">0 años de contrato</strong> y pasarán a ser <strong class="text-emerald-400">Agentes Libres</strong>. Disp: <strong class="font-mono text-emerald-400 tabular-nums">${formatoDinero(calcularPresupuestoDisponible(club))}</strong>
        </p>

        ${
          prestamosConOpcion.length > 0
            ? `<div class="space-y-2">
                <p class="text-xs font-semibold text-sky-300">Opciones de Compra en Préstamos Activos</p>
                ${prestamosConOpcion
                  .map((pr) => {
                    const jPr = state.jugadores.find((x) => x.id === pr.jugador_id);
                    const puedeOpc = calcularPresupuestoDisponible(club) >= pr.opcion_compra_monto;
                    return `
                      <div class="p-3 rounded-xl bg-sky-950/25 border border-sky-500/35 flex items-center justify-between gap-2 text-xs">
                        <div class="min-w-0">
                          <p class="font-semibold text-white truncate">${esc(jPr?.nombre || pr.jugador_nombre)}</p>
                          <p class="text-slate-300 tabular-nums">${jPr ? `${jPr.media} MED · ` : ''}Opción preferencial: ${formatoDinero(pr.opcion_compra_monto)}</p>
                        </div>
                        <button data-exec-opc-fin="${esc(pr.id)}" ${puedeOpc ? '' : 'disabled'} class="btn-exec-opc-fin min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-semibold shrink-0">
                          Comprar (${formatoDinero(pr.opcion_compra_monto)})
                        </button>
                      </div>`;
                  })
                  .join('')}
              </div>`
            : ''
        }

        ${
          porVencer.length === 0
            ? `<div class="p-4 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-300">
                ¡Todos los contratos de tu plantel tienen más de 1 año vigente!
              </div>`
            : `<div class="space-y-2 max-h-[42vh] overflow-y-auto pr-1">
                ${porVencer
                  .map((j) => {
                    const nuevoSal = Math.max(j.salario, j.salarioEsperado);
                    const prima = Math.max(25000, Math.round((nuevoSal * 2) / 5000) * 5000);
                    return `
                      <div class="p-3 rounded-xl bg-panel/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                        <div class="min-w-0">
                          <p class="text-sm font-semibold text-white truncate">${esc(j.nombre)} <span class="font-mono text-emerald-400">(${j.media})</span></p>
                          <p class="text-xs text-slate-400 tabular-nums">${j.posicion} · ${j.edad}a · Sueldo ${formatoDinero(nuevoSal)}/f · Cláusula ${formatoDinero(j.clausula_rescision)} · Prima ${formatoDinero(prima)}</p>
                        </div>
                        <div class="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button data-ren-id="${esc(j.id)}" data-ren-anios="2" class="btn-ren-rapido min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                            +2 años
                          </button>
                          <button data-ren-id="${esc(j.id)}" data-ren-anios="3" class="btn-ren-rapido min-h-[40px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                            +3 años
                          </button>
                          <button data-ren-custom-id="${esc(j.id)}" class="btn-ren-custom min-h-[40px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-300 text-xs font-semibold">
                            Ajustar Cláusula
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

    document.querySelectorAll('.btn-exec-opc-fin').forEach((b) => {
      b.onclick = async () => {
        b.disabled = true;
        await ejecutarOpcionCompraPrestamo(b.dataset.execOpcFin, false);
        const clubAct = state.clubes.find((c) => c.id === club.id);
        if (clubAct) club.presupuesto = clubAct.presupuesto;
        renderLista();
      };
    });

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

    document.querySelectorAll('.btn-ren-custom').forEach((b) => {
      b.onclick = () => {
        abrirModalRenovarJugador(b.dataset.renCustomId, {
          recargar: false,
          onFinish: () => {
            const clubAct = state.clubes.find((c) => c.id === club.id);
            if (clubAct) club.presupuesto = clubAct.presupuesto;
            renderLista();
          },
        });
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

  const prestamosRetornanSet = new Set();
  const prestamosMercadoVencidos = new Map();
  const prestamosCatRetornarSet = new Set();
  for (const pr of obtenerPrestamosActivosSala(state.sala)) {
    if (Number(pr.temporada_fin || temporadaCerrada) <= temporadaCerrada) {
      prestamosMercadoVencidos.set(pr.jugador_id, pr);
      if (pr.es_catalogo && pr.cat_jugador_id) prestamosCatRetornarSet.add(pr.cat_jugador_id);
    }
  }
  const cedidosFilialSet = new Set();
  const crisisForzadosSet = new Set();
  const mentoriaPorJuvenil = new Map();
  for (const club of state.clubes) {
    const est = normalizarEstadioConfig(club);
    const dir = obtenerDirectivaPresidente(club);
    if (Array.isArray(est.filial?.prestamos_recibidos_ids)) {
      est.filial.prestamos_recibidos_ids.forEach((id) => prestamosRetornanSet.add(id));
    }
    dir.cedidos_a_filial.forEach((id) => cedidosFilialSet.add(id));
    if (dir.crisis_financiera) {
      dir.crisis_jugadores_ids.forEach((id) => crisisForzadosSet.add(id));
    }
    for (const m of dir.mentorias_juveniles || []) {
      if (m?.juvenil_id && m?.mentor_id) mentoriaPorJuvenil.set(m.juvenil_id, m);
    }
  }

  const precontratosSala = obtenerPrecontratosSala(state.sala);
  const precontratoPorJugador = new Map();
  for (const pc of precontratosSala) {
    if (pc?.jugador_id && pc?.club_destino_id) {
      precontratoPorJugador.set(pc.jugador_id, pc);
    }
  }
  const precontratosAplicadosLog = [];
  const progresoTempMap = {};
  const persMentoriaActualizadas = new Map();

  for (const jRaw of state.jugadores) {
    const j = normalizarAtributosJugador(jRaw);
    const prMercado = prestamosMercadoVencidos.get(j.id);

    if (prestamosRetornanSet.has(j.id) || (prMercado && prMercado.es_catalogo)) {
      jugadoresActualizados.push({
        id: j.id,
        club_id: null,
        en_mercado: false,
        titular: false,
        retirado: true,
        pedir_continuidad: false,
        anios_contrato: 0,
        minutos_temporada: 0,
      });
      continue;
    }

    const nuevaEdad = j.edad + 1;
    const fueCedidoFilial = cedidosFilialSet.has(j.id);
    const mentoriaAct = mentoriaPorJuvenil.get(j.id);
    const minutos = (j.minutos_temporada || 0) + (fueCedidoFilial ? 1500 : 0);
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

    // Aceleración del desarrollo juvenil (Sub-23) según estrellas del Director Técnico + Mentoría
    if (j.club_id && nuevaEdad <= 23 && delta > 0) {
      const stars = estrellasDtPorClub.get(j.club_id) || 1;
      const dtBono = ENTRENADOR_BONOS[stars] || ENTRENADOR_BONOS[1];
      delta += dtBono.canteraExtraFijo + (Math.random() < dtBono.canteraBonusProb ? 1 : 0);
    }
    let personalidadFinal = j.personalidad;
    if (mentoriaAct && j.club_id) {
      delta += 1;
      if (j.personalidad === 'TEMPERAMENTAL' || j.personalidad === 'INDIVIDUALISTA') {
        personalidadFinal = mentoriaAct.mentor_personalidad === 'LIDER_NATO' ? 'PROFESIONAL' : 'PROFESIONAL';
      } else if (j.personalidad === 'AMBICIOSO') {
        personalidadFinal = 'COMPETITIVO';
      } else if (j.personalidad !== 'LIDER_NATO' && mentoriaAct.mentor_personalidad === 'LIDER_NATO') {
        personalidadFinal = 'PROFESIONAL';
      }
      persMentoriaActualizadas.set(j.id, { clubId: j.club_id, personalidad: personalidadFinal });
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
        pedir_continuidad: false,
        anios_contrato: 0,
        minutos_temporada: 0,
      });
    } else {
      let nuevoClubId = j.club_id;
      let nuevoEnMercado = j.en_mercado;
      let nuevoTitular = j.titular;
      let nuevoContrato = j.club_id ? Math.max(0, j.anios_contrato - 1) : 0;
      let nuevoSalario = j.salario;
      let nuevaContinuidad = Boolean(j.pedir_continuidad);
      let nuevoNombre = j.nombre;

      const precontrato = precontratoPorJugador.get(j.id);
      const actualesOrig = j.club_id ? (conteoPorClub.get(j.club_id) || 0) : 0;
      if (prMercado && !prMercado.es_catalogo && prMercado.club_cedente_id) {
        if (j.club_id) conteoPorClub.set(j.club_id, Math.max(0, actualesOrig - 1));
        conteoPorClub.set(prMercado.club_cedente_id, (conteoPorClub.get(prMercado.club_cedente_id) || 0) + 1);
        nuevoClubId = prMercado.club_cedente_id;
        nuevoEnMercado = false;
        nuevoTitular = false;
        nuevaContinuidad = false;
        if (nuevoContrato <= 0) nuevoContrato = 2;
      } else if (precontrato && (!j.club_id || actualesOrig > 11)) {
        if (j.club_id) conteoPorClub.set(j.club_id, actualesOrig - 1);
        conteoPorClub.set(precontrato.club_destino_id, (conteoPorClub.get(precontrato.club_destino_id) || 0) + 1);
        nuevoClubId = precontrato.club_destino_id;
        nuevoEnMercado = false;
        nuevoTitular = false;
        nuevaContinuidad = false;
        nuevoContrato = clampNum(Number(precontrato.anios_contrato || 3), 1, 4);
        nuevoSalario = Math.max(10000, Number(precontrato.salario || calcularSalarioEsperado(nuevaMedia, nuevaEdad)));
        nuevoNombre = String(precontrato.nombre_deseado || j.nombre).trim() || j.nombre;
        if (precontrato.personalidad_deseada && PERSONALIDADES[precontrato.personalidad_deseada]) {
          personalidadFinal = precontrato.personalidad_deseada;
          persMentoriaActualizadas.set(j.id, { clubId: nuevoClubId, personalidad: personalidadFinal });
        }
        if (nuevoClubId === state.miClubId || j.club_id === state.miClubId) {
          precontratosAplicadosLog.push({
            nombre: nuevoNombre,
            media: nuevaMedia,
            llega: nuevoClubId === state.miClubId,
          });
        }
      } else if (j.club_id && crisisForzadosSet.has(j.id) && actualesOrig > 11) {
        conteoPorClub.set(j.club_id, actualesOrig - 1);
        nuevoClubId = null;
        nuevoEnMercado = true;
        nuevoTitular = false;
        nuevaContinuidad = false;
        nuevoContrato = 0;
        nuevoSalario = calcularSalarioAgenteLibre(nuevaMedia, nuevaEdad);
        if (j.club_id === state.miClubId) {
          liberadosLog.push({ nombre: j.nombre, posicion: j.posicion, media: nuevaMedia, edad: nuevaEdad, crisis: true });
        }
      } else if (j.club_id && nuevoContrato <= 0) {
        const esClubHumano = clubEsHumanoMap.get(j.club_id);
        const actualesClub = conteoPorClub.get(j.club_id) || 0;
        const puedeLiberar = actualesClub > 12;

        if (esClubHumano && puedeLiberar) {
          // En clubes humanos, si no renovaron pasan automáticamente a Agentes Libres
          conteoPorClub.set(j.club_id, actualesClub - 1);
          nuevoClubId = null;
          nuevoEnMercado = true;
          nuevoTitular = false;
          nuevaContinuidad = false;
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
          nuevaContinuidad = false;
          nuevoContrato = 0;
          nuevoSalario = calcularSalarioAgenteLibre(nuevaMedia, nuevaEdad);
        } else {
          // Renovación automática de seguridad (CPU o mínimo de plantilla)
          nuevoContrato = 2 + (Math.random() < 0.4 ? 1 : 0);
        }
      }

      if (cambioReal !== 0) {
        progresoTempMap[j.id] = cambioReal;
      }

      if (cambioReal !== 0 && j.club_id === state.miClubId && nuevoClubId === state.miClubId) {
        if (cambioReal >= 1 || cambioReal <= -1) {
          progresionDestacada.push({
            nombre: nuevoNombre,
            de: j.media,
            a: nuevaMedia,
            edad: nuevaEdad,
            minutos,
            filial: fueCedidoFilial,
          });
        }
      }

      const nuevoValor = calcularValorJugador(nuevaMedia, nuevaEdad);
      jugadoresActualizados.push({
        id: j.id,
        nombre: nuevoNombre,
        club_id: nuevoClubId,
        en_mercado: nuevoEnMercado,
        titular: nuevoTitular,
        pedir_continuidad: nuevaContinuidad,
        edad: nuevaEdad,
        media: nuevaMedia,
        valor: nuevoValor,
        anios_contrato: nuevoContrato,
        salario: nuevoSalario,
        minutos_temporada: 0,
        personalidad: personalidadFinal,
        clausula_rescision: nuevoClubId
          ? Math.max(Number(j.clausula_rescision || 0), calcularClausulaDefecto(nuevoValor, nuevaMedia))
          : 0,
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
    state.clubes.map((c) => {
      const dtNorm = normalizarEntrenadorClub(c);
      const dirNorm = obtenerDirectivaPresidente(c);
      const nuevasPersJug = { ...(dirNorm.personalidades_jugadores || {}) };
      for (const [jid, infoM] of persMentoriaActualizadas.entries()) {
        if (infoM.clubId === c.id) nuevasPersJug[jid] = infoM.personalidad;
      }
      const dirSig = {
        ...dirNorm,
        personalidades_jugadores: nuevasPersJug,
        mentorias_juveniles: [],
      };
      return [
        c.id,
        {
          id: c.id,
          presupuesto: c.presupuesto || 7500000,
          liga_id: c.liga_id,
          entrenador: dtNorm,
          dt_nombre: dtNorm.nombre,
          dt_estrellas: dtNorm.estrellas,
          dt_estilo: dtNorm.estilo_preferido,
          dt_personalidad: dtNorm.personalidad,
          dt_plan_cambios: dirSig.plan_cambios,
          directiva_presidente: dirSig,
          estadio_config: normalizarEstadioConfig(c),
        },
      ];
    })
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

  // Contar clásicos ganados por cada club durante la temporada cerrada
  const clasicosGanadosPorClub = new Map();
  const clubLookup = new Map(state.clubes.map((c) => [c.id, c]));
  for (const p of state.partidos) {
    if (p.temporada !== temporadaCerrada || !p.jugado) continue;
    const locC = clubLookup.get(p.local_id);
    const visC = clubLookup.get(p.visitante_id);
    if (!esPartidoClasico(locC, visC)) continue;
    if (p.goles_local > p.goles_visitante) {
      clasicosGanadosPorClub.set(locC.id, (clasicosGanadosPorClub.get(locC.id) || 0) + 1);
    } else if (p.goles_visitante > p.goles_local) {
      clasicosGanadosPorClub.set(visC.id, (clasicosGanadosPorClub.get(visC.id) || 0) + 1);
    }
  }

  // Evaluación de objetivos de patrocinio, incentivos al plantel, filiales, hitos del Presidente y evolución del DT
  let patrocinioResultadoMiClub = null;
  let dtEvolucionMiClub = null;
  let incentivosResultadoMiClub = null;
  let filialResumenMiClub = null;
  const ajusteAnimoPorClub = new Map();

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

    // Convenio de club filial anual (canon recibido o mantenimiento, y retorno de cesiones)
    const estCfg = entry.estadio_config;
    if (estCfg.filial) {
      if (estCfg.filial.tipo === 'FILIAL_DE') {
        const canon = Number(estCfg.filial.canon_anual || 1400000);
        entry.presupuesto += canon;
        estCfg.filial.ultimo_pago_temp = nuevaTemporada;
        estCfg.filial.prestamos_recibidos_ids = [];
        if (club.es_humano) {
          movimientosCierre.push(
            crearMovimiento(state.sala.id, club.id, temporadaCerrada, 'FILIAL_CANON', `Canon anual de ${estCfg.filial.partner_nombre}`, canon)
          );
        }
        if (club.id === state.miClubId) {
          filialResumenMiClub = { tipo: 'FILIAL_DE', partner: estCfg.filial.partner_nombre, monto: canon };
        }
      } else if (estCfg.filial.tipo === 'TIENE_FILIAL') {
        const costo = Number(estCfg.filial.canon_anual || 350000);
        entry.presupuesto -= costo;
        estCfg.filial.ultimo_pago_temp = nuevaTemporada;
        if (club.es_humano) {
          movimientosCierre.push(
            crearMovimiento(state.sala.id, club.id, temporadaCerrada, 'FILIAL_COSTO', `Mantenimiento filial ${estCfg.filial.partner_nombre}`, -costo)
          );
        }
        if (club.id === state.miClubId) {
          filialResumenMiClub = {
            tipo: 'TIENE_FILIAL',
            partner: estCfg.filial.partner_nombre,
            monto: -costo,
            desarrollados: entry.directiva_presidente.cedidos_a_filial.length,
          };
        }
      }
    }

    // Incentivos por objetivos fijados por el Presidente (Ascenso, Copas/Playoffs, Título, Clásicos)
    const dir = entry.directiva_presidente;
    const inc = dir.incentivos || { ascenso: 0, copas: 0, titulo: 0, clasicos: 0 };
    const hayIncentivos = inc.ascenso > 0 || inc.copas > 0 || inc.titulo > 0 || inc.clasicos > 0;
    const fueCampeon = campeonesSet.has(club.id);
    const ascendio = ascendidosSet.has(club.id);
    const clasifCopa = clasificadosPlayoff.has(club.id) || topCopaInt.has(club.id);
    const clasicosGanados = clasicosGanadosPorClub.get(club.id) || 0;

    if (hayIncentivos) {
      let aPagar = 0;
      const cumplidos = [];
      const fallados = [];
      if (inc.ascenso > 0) {
        if (ascendio) { aPagar += inc.ascenso; cumplidos.push('Ascenso'); } else fallados.push('Ascenso');
      }
      if (inc.copas > 0) {
        if (clasifCopa) { aPagar += inc.copas; cumplidos.push('Copas/Playoffs'); } else fallados.push('Copas/Playoffs');
      }
      if (inc.titulo > 0) {
        if (fueCampeon) { aPagar += inc.titulo; cumplidos.push('Título'); } else fallados.push('Título');
      }
      if (inc.clasicos > 0) {
        if (clasicosGanados > 0) {
          aPagar += inc.clasicos * clasicosGanados;
          cumplidos.push(`${clasicosGanados} Clásico(s)`);
        } else {
          fallados.push('Clásicos');
        }
      }

      if (aPagar > 0) {
        if (entry.presupuesto >= aPagar) {
          entry.presupuesto -= aPagar;
          entry.moral_hinchada = clampNum((club.moral_hinchada ?? 65) + 8, 15, 100);
          dir.bono_reputacion = clampNum((dir.bono_reputacion || 0) + 2, -10, 10);
          ajusteAnimoPorClub.set(club.id, 1);
          movimientosCierre.push(
            crearMovimiento(state.sala.id, club.id, temporadaCerrada, 'INCENTIVOS_PLANTEL', `Premios pagados al plantel (${cumplidos.join(', ')})`, -aPagar)
          );
          if (club.es_humano) {
            dir.hitos_presidente = registrarHitoEnObj(dir.hitos_presidente, 'LOGRO', {
              codigo: 'INCENTIVO_CUMPLIDO',
              detalle: cumplidos.join(', '),
              temporada: temporadaCerrada,
            });
          }
          if (club.id === state.miClubId) {
            incentivosResultadoMiClub = { estado: 'PAGADO', monto: aPagar, detalle: `Cumplido (${cumplidos.join(', ')}): +Moral y +Reputación.` };
          }
        } else {
          entry.moral_hinchada = clampNum((club.moral_hinchada ?? 65) - 10, 15, 100);
          dir.bono_reputacion = clampNum((dir.bono_reputacion || 0) - 2, -10, 10);
          ajusteAnimoPorClub.set(club.id, -1);
          if (club.id === state.miClubId) {
            incentivosResultadoMiClub = { estado: 'IMPAGO', monto: aPagar, detalle: `Sin fondos para pagar ${formatoDinero(aPagar)} prometidos: malestar en el vestuario.` };
          }
        }
      } else if (fallados.length > 0) {
        entry.moral_hinchada = clampNum((club.moral_hinchada ?? 65) - 4, 15, 100);
        ajusteAnimoPorClub.set(club.id, -1);
        if (club.id === state.miClubId) {
          incentivosResultadoMiClub = { estado: 'FALLADO', monto: 0, detalle: `No se cumplieron metas (${fallados.join(', ')}): bajó el ánimo del plantel.` };
        }
      }
      dir.incentivos = { ascenso: 0, copas: 0, titulo: 0, clasicos: 0 };
    }

    // Guardar Hitos permanentes del Presidente humano
    if (club.es_humano) {
      for (const compItem of state.competiciones) {
        if (compItem.campeon_club_id === club.id) {
          dir.hitos_presidente = registrarHitoEnObj(dir.hitos_presidente, 'TITULO', {
            competicion: compItem.nombre,
            temporada: temporadaCerrada,
            club: club.nombre,
          });
        }
      }
      if (ascendio) {
        dir.hitos_presidente = registrarHitoEnObj(dir.hitos_presidente, 'ASCENSO', {
          club: club.nombre,
          temporada: temporadaCerrada,
        });
      }
      if (clasicosGanados >= 2) {
        dir.hitos_presidente = registrarHitoEnObj(dir.hitos_presidente, 'LOGRO', {
          codigo: 'REVELACION_CLASICOS',
          detalle: `${clasicosGanados} clásicos ganados`,
          temporada: temporadaCerrada,
        });
      }
      if (club.manager_token) guardarHitosLocales(club.manager_token, dir.hitos_presidente);
    }
    dir.cedidos_a_filial = [];

    // Evolución de estrellas del DT según rendimiento en la temporada
    const dt = normalizarEntrenadorClub(club);
    const rend = rendimientoPorClub.get(club.id)?.pct ?? 0.48;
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
    entry.dt_estrellas = nuevasEstrellas;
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

  // Aplicar ajuste de ánimo por incentivos sobre los jugadores actualizados
  for (const ju of jugadoresActualizados) {
    if (!ju.club_id) continue;
    const adj = ajusteAnimoPorClub.get(ju.club_id);
    if (adj) ju.animo = clampNum((ju.animo || 3) + adj, 1, 5);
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
    incentivos_mi_club: incentivosResultadoMiClub,
    filial_mi_club: filialResumenMiClub,
    precontratos_mi_club: precontratosAplicadosLog,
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
  await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
    cfg.precontratos = [];
    cfg.progreso_jugadores = progresoTempMap;
    cfg.lesiones_activas = {};
    cfg.fechas_fifa_procesadas = [];
    cfg.ultima_fecha_fifa = null;
    cfg.horario_proxima_fecha = null;
    cfg.prestamos_activos = (cfg.prestamos_activos || []).filter(
      (pr) => !pr.ejecutado && Number(pr.temporada_fin || temporadaCerrada) > temporadaCerrada
    );
    if (prestamosCatRetornarSet.size > 0 && Array.isArray(cfg.fichados_catalogo)) {
      cfg.fichados_catalogo = cfg.fichados_catalogo.filter((id) => !prestamosCatRetornarSet.has(id));
    }
    return cfg;
  });
  await db.actualizarPorId('salas', state.sala.id, {
    temporada_actual: nuevaTemporada,
    jornada_actual: 1,
    fase_estado: 'EN_CURSO',
  });

  // Ejecutar fichajes programados para la Ventana de Inicio de Temporada
  await ejecutarTraspasosVentana(state.sala.id, `Ventana Inicio Temp. ${nuevaTemporada}`, []);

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
        res.incentivos_mi_club
          ? `<div class="p-3 rounded-xl ${res.incentivos_mi_club.estado === 'PAGADO' ? 'bg-emerald-950/30 border-emerald-500/30' : 'bg-rose-950/30 border-rose-500/30'} border space-y-1 text-xs">
              <div class="flex items-center justify-between">
                <span class="font-semibold text-white">Incentivos al Plantel</span>
                <span class="font-mono font-bold ${res.incentivos_mi_club.estado === 'PAGADO' ? 'text-emerald-400' : 'text-rose-400'} tabular-nums">
                  ${res.incentivos_mi_club.estado === 'PAGADO' ? `-${formatoDinero(res.incentivos_mi_club.monto)}` : res.incentivos_mi_club.estado}
                </span>
              </div>
              <p class="text-[11px] text-slate-300">${esc(res.incentivos_mi_club.detalle)}</p>
            </div>`
          : ''
      }

      ${
        res.filial_mi_club
          ? `<div class="p-3 rounded-xl bg-panel/70 border border-white/10 flex items-center justify-between text-xs">
              <div>
                <p class="font-semibold text-white">Convenio Filial · ${esc(res.filial_mi_club.partner)}</p>
                <p class="text-[11px] text-slate-400">${res.filial_mi_club.tipo === 'FILIAL_DE' ? 'Canon anual acreditado' : `${res.filial_mi_club.desarrollados || 0} juvenil(es) fogueados`}</p>
              </div>
              <span class="font-mono font-bold ${res.filial_mi_club.monto >= 0 ? 'text-emerald-400' : 'text-amber-300'} tabular-nums">${res.filial_mi_club.monto >= 0 ? `+${formatoDinero(res.filial_mi_club.monto)}` : formatoDinero(res.filial_mi_club.monto)}</span>
            </div>`
          : ''
      }

      ${
        res.precontratos_mi_club?.length > 0
          ? `<div class="p-3 rounded-xl bg-emerald-950/25 border border-emerald-500/25 space-y-1 text-xs">
              <p class="font-semibold text-emerald-300">Pre-contratos Efectivos ($0)</p>
              ${res.precontratos_mi_club.map((pc) => `<p class="text-slate-200">${pc.llega ? 'Llega' : 'Parte'}: ${esc(pc.nombre)} (${pc.media} MED)</p>`).join('')}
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
// MERCADO DE PASES (ofertas_mercado), PUJAS HUMANO vs HUMANO, DT Y NOMBRE
// ============================================================================
function abrirModalCompraJugador(jugadorId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jug = state.jugadores.find((j) => j.id === jugadorId);
  if (!club || !jug) return;
  if (!jug.club_id) {
    abrirModalPujaLibre(jug, club);
    return;
  }
  abrirModalConcretarCompra({
    jugadorId: jug.id,
    clubOrigenId: jug.club_id || null,
    precio: jug.valor,
    ofertaId: null,
    titulo: 'Incorporar Jugador',
  });
}

function abrirModalPujaLibre(jugRaw, miClub) {
  const jug = normalizarAtributosJugador(jugRaw);
  const repEval = evaluarReputacionFichaje(miClub, jug);
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  const salarioBase = calcularSalarioAgenteLibre(jug.media, jug.edad);
  const pujasActivas = state.ofertas
    .filter((o) => o.jugador_id === jug.id && o.estado === 'PENDIENTE' && (o.tipo_objetivo === 'LIBRE' || !o.club_origen_id))
    .sort((a, b) => Number(b.salario_ofrecido || 0) - Number(a.salario_ofrecido || 0));
  const miPuja = pujasActivas.find((o) => o.club_ofertante_id === miClub.id);
  const mejorSal = pujasActivas[0]?.salario_ofrecido ? Math.max(salarioBase, Number(pujasActivas[0].salario_ofrecido)) : salarioBase;
  const salSugerido = miPuja ? Math.max(salarioBase, Number(miPuja.salario_ofrecido || salarioBase)) : mejorSal;

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Agente Libre ($0 Traspaso) · Resolución al Simular Fecha</p>
          <h3 class="font-display text-2xl font-bold text-white">${miPuja ? 'Actualizar Oferta Salarial' : 'Ofertar a Agente Libre'}</h3>
        </div>
        <button id="cerrar-modal-libre" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between gap-3">
        <div>
          <p class="font-semibold text-white">${esc(jug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad} años · ${jug.media} MED · Pot ${jug.potencial}</p>
        </div>
        <div class="text-right shrink-0">
          <p class="text-xs text-slate-400">Salario Base</p>
          <p class="font-mono font-bold text-amber-300 tabular-nums">${formatoDinero(salarioBase)}/f</p>
        </div>
      </div>

      <div class="p-3 rounded-xl bg-canvas border border-emerald-500/25 text-xs text-slate-300 space-y-1">
        <p>Las ofertas por agentes libres quedan registradas en <strong class="text-white">ofertas_mercado</strong> y se resuelven al simular la próxima fecha a favor del <strong class="text-emerald-400">mejor postor salarial</strong>.</p>
        ${pujasActivas.length > 0 ? `<p class="text-amber-300 font-semibold tabular-nums">Ofertas activas actualmente: ${pujasActivas.length} · Mayor salario ofrecido: ${formatoDinero(mejorSal)}/fecha</p>` : ''}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="inp-libre-salario" class="block text-xs font-semibold text-slate-300 mb-1.5">Salario Ofrecido / Fecha</label>
          <input
            id="inp-libre-salario"
            type="number"
            step="2500"
            min="${salarioBase}"
            value="${salSugerido}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label for="sel-libre-contrato" class="block text-xs font-semibold text-slate-300 mb-1.5">Duración Contrato</label>
          <select id="sel-libre-contrato" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="1" ${miPuja?.anios_contrato === 1 ? 'selected' : ''}>1 año</option>
            <option value="2" ${miPuja?.anios_contrato === 2 ? 'selected' : ''}>2 años</option>
            <option value="3" ${!miPuja || miPuja?.anios_contrato === 3 ? 'selected' : ''}>3 años</option>
            <option value="4" ${miPuja?.anios_contrato === 4 ? 'selected' : ''}>4 años</option>
          </select>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label for="inp-libre-nombre" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Nombre deseado si ganas la puja
          </label>
          <input
            id="inp-libre-nombre"
            type="text"
            maxlength="42"
            value="${esc(miPuja?.nombre_deseado || jug.nombre)}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label for="sel-libre-pers" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Personalidad al fichar
          </label>
          <select id="sel-libre-pers" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(jug.personalidad)}
          </select>
        </div>
      </div>

      <div id="libre-prob-meter">
        ${renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({ tipo: 'LIBRE', jug, miClub, salarioOfrecido: salSugerido })
        )}
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancel-libre" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-enviar-libre" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
          ${miPuja ? 'Actualizar Oferta' : 'Enviar Oferta al Cierre'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-libre').onclick = cerrarModal;
  document.getElementById('btn-cancel-libre').onclick = cerrarModal;
  const inpLibreSal = document.getElementById('inp-libre-salario');
  if (inpLibreSal) {
    inpLibreSal.oninput = () => {
      const m = document.getElementById('libre-prob-meter');
      if (m) {
        m.innerHTML = renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({ tipo: 'LIBRE', jug, miClub, salarioOfrecido: Number(inpLibreSal.value || salarioBase) })
        );
      }
    };
  }
  document.getElementById('btn-enviar-libre').onclick = async () => {
    const salario = Math.round(Number(document.getElementById('inp-libre-salario').value || 0));
    const anios = clampNum(Number(document.getElementById('sel-libre-contrato').value || 3), 1, 4);
    const nombreDeseado = document.getElementById('inp-libre-nombre').value.trim() || jug.nombre;
    const persDeseada = document.getElementById('sel-libre-pers')?.value || jug.personalidad;
    if (salario < salarioBase) {
      toast(`El agente libre exige al menos ${formatoDinero(salarioBase)}/fecha.`, 'error');
      return;
    }

    const jornadaActual = Number(state.sala?.jornada_actual || 1);
    let ofertaIdFinal = miPuja?.id || uuid();
    if (miPuja) {
      await db.actualizarPorId('ofertas_mercado', miPuja.id, {
        salario_ofrecido: salario,
        nombre_deseado: nombreDeseado,
        anios_contrato: anios,
        ultimo_emisor_club_id: miClub.id,
        mensaje: `Puja salarial de ${formatoDinero(salario)}/f (${anios}a)`,
      });
    } else {
      await db.insertar('ofertas_mercado', {
        id: ofertaIdFinal,
        sala_id: state.sala.id,
        jugador_id: jug.id,
        codigo_externo_jugador: null,
        tipo_objetivo: 'LIBRE',
        club_origen_id: null,
        club_ofertante_id: miClub.id,
        ultimo_emisor_club_id: miClub.id,
        monto_oferta: 0,
        salario_ofrecido: salario,
        contraoferta_monto: null,
        nombre_deseado: nombreDeseado,
        anios_contrato: anios,
        estado: 'PENDIENTE',
        jornada_creada: jornadaActual,
        jornada_expira: jornadaActual + 1,
        mensaje: `Puja salarial de ${formatoDinero(salario)}/f (${anios}a)`,
        created_at: new Date().toISOString(),
      });
    }
    if (PERSONALIDADES[persDeseada]) {
      await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
        cfg.personalidades_deseados_ofertas = {
          ...(cfg.personalidades_deseados_ofertas || {}),
          [ofertaIdFinal]: persDeseada,
        };
        return cfg;
      });
    }

    cerrarModal();
    state.mercadoSubtab = 'negociaciones';
    await abrirSala(state.sala.id);
    toast(`Oferta enviada por ${jug.nombre}. Se resolverá al simular la fecha.`);
  };
}

function abrirModalConcretarCompra({ jugadorId, clubOrigenId = null, precio, ofertaId = null, titulo = 'Incorporar Jugador' }) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId);
  if (!club || !jugRaw) return;

  const jug = normalizarAtributosJugador(jugRaw);
  const clubOrigen = clubOrigenId ? state.clubes.find((c) => c.id === clubOrigenId) : null;
  const esLibre = !clubOrigen;
  const ventana = obtenerEstadoVentanaMercado();

  const repEval = evaluarReputacionFichaje(club, jug, { clubOrigen });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  const crisisInfo = !esLibre && clubOrigen ? obtenerPrecioCrisisJugador(jug, clubOrigen) : { enCrisis: false, valor: jug.valor };
  const montoBase = !ofertaId && crisisInfo.enCrisis ? crisisInfo.valor : precio || crisisInfo.valor;
  const montoFinal = esLibre ? 0 : Math.max(50000, Math.round(montoBase));
  const salarioAcordado = esLibre
    ? calcularSalarioAgenteLibre(jug.media, jug.edad)
    : calcularSalarioEsperado(jug.media, jug.edad);
  const disponible = calcularPresupuestoDisponible(club, { excluirOfertaId: ofertaId });
  const puedePagar = disponible >= montoFinal;
  const restante = disponible - montoFinal;
  const ejecucionInmediata = esLibre || ventana.abierta;

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">${clubOrigen ? `Traspaso desde ${esc(clubOrigen.nombre)}${crisisInfo.enCrisis ? ' · Liquidación Crisis 50%' : ''}` : 'Agente Libre · Traspaso $0'}</p>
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

      <div class="p-3 rounded-xl ${ejecucionInmediata ? 'bg-emerald-950/25 border-emerald-500/25 text-emerald-200' : 'bg-amber-950/25 border-amber-500/25 text-amber-200'} border text-xs">
        ${
          ejecucionInmediata
            ? `Ventana abierta (${esc(ventana.nombreVentana)}): el futbolista se suma de inmediato.`
            : `Ventana cerrada: el acuerdo se cierra hoy, pero el jugador se incorporará al abrir <strong>${esc(ventana.proximaVentana)}</strong>.`
        }
      </div>

      <div class="p-3 rounded-xl bg-canvas/80 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs tabular-nums">
        <span class="text-slate-300">
          Salario acordado: <strong class="${esLibre ? 'text-amber-300' : 'text-emerald-400'}">${formatoDinero(salarioAcordado)}/fecha</strong>
          ${esLibre ? '<span class="text-slate-400"> (prima por pase libre)</span>' : ''}
        </span>
        <span class="${puedePagar ? 'text-emerald-400' : 'text-rose-400'}">
          Disp. tras firma: <strong>${formatoDinero(restante)}</strong> (Caja ${formatoDinero(club.presupuesto)})
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
        <div>
          <label for="sel-pers-fichaje" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Personalidad
          </label>
          <select id="sel-pers-fichaje" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(jug.personalidad)}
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
          ${puedePagar ? (esLibre ? 'Firmar Agente Libre' : ejecucionInmediata ? 'Confirmar Fichaje' : `Cerrar Acuerdo (${ventana.proximaVentana})`) : 'Presupuesto Insuficiente'}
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
    const nuevaPers = document.getElementById('sel-pers-fichaje')?.value || jug.personalidad;
    const nuevaClausula = Math.max(
      calcularClausulaDefecto(jug.valor || calcularValorJugador(jug.media, jug.edad), jug.media),
      Math.round((montoFinal * 1.5) / 50000) * 50000
    );

    const updatesClubes = [];
    const dirDest = obtenerDirectivaPresidente(club);
    const dirDestActualizada = PERSONALIDADES[nuevaPers] && ejecucionInmediata
      ? {
          ...dirDest,
          personalidades_jugadores: { ...(dirDest.personalidades_jugadores || {}), [jug.id]: nuevaPers },
        }
      : dirDest;
    if (montoFinal > 0 || (PERSONALIDADES[nuevaPers] && ejecucionInmediata)) {
      updatesClubes.push({
        id: club.id,
        presupuesto: club.presupuesto - montoFinal,
        ...(ejecucionInmediata ? { directiva_presidente: dirDestActualizada } : {}),
      });
    }
    const movs = [
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'FICHAJE',
        esLibre
          ? `Fichaje libre de ${nuevoNombre} (Sueldo ${formatoDinero(salarioAcordado)}/fecha · ${aniosContrato}a)`
          : `${ejecucionInmediata ? 'Fichaje' : 'Acuerdo'} de ${nuevoNombre} (${clubOrigen.nombre} · ${aniosContrato}a)`,
        -montoFinal
      ),
    ];

    if (clubOrigen) {
      const repCop = await repartirPagoConCopropiedad({
        jugadorId: jug.id,
        jugadorNombre: jug.nombre,
        clubVendedorId: clubOrigen.id,
        clubCompradorId: club.id,
        montoTotal: montoFinal,
        concepto: `Traspaso a ${club.nombre}`,
      });
      const montoParaOrigen = repCop.montoVendedor;
      const dirOrig = obtenerDirectivaPresidente(clubOrigen);
      updatesClubes.push({
        id: clubOrigen.id,
        presupuesto: (clubOrigen.presupuesto || 0) + montoParaOrigen,
        directiva_presidente: {
          ...dirOrig,
          continuidad_ids: dirOrig.continuidad_ids.filter((id) => id !== jug.id),
        },
      });
      if (clubOrigen.es_humano || clubOrigen.id === state.miClubId) {
        movs.push(
          crearMovimiento(
            state.sala.id,
            clubOrigen.id,
            state.sala.temporada_actual,
            'VENTA',
            `Venta de ${jug.nombre} a ${club.nombre}${repCop.montoSocio > 0 ? ' (neto coprop.)' : ''}`,
            montoParaOrigen
          )
        );
      }
    }

    if (updatesClubes.length > 0) await db.actualizarLote('clubes', updatesClubes);

    if (ejecucionInmediata) {
      const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === club.id).map((p) => p.dorsal));
      let dorsalLibre = 1;
      while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;
      await db.actualizarPorId('jugadores', jug.id, {
        club_id: club.id,
        en_mercado: false,
        nombre: nuevoNombre,
        titular: false,
        pedir_continuidad: false,
        dorsal: dorsalLibre,
        forma: 4,
        animo: 4,
        salario: salarioAcordado,
        anios_contrato: aniosContrato,
        minutos_temporada: 0,
        ...(PERSONALIDADES[nuevaPers] ? { personalidad: nuevaPers } : {}),
        clausula_rescision: nuevaClausula,
      });
    } else {
      await programarTraspasoVentana(state.sala.id, {
        tipo: 'JUGADOR',
        jugador_id: jug.id,
        club_origen_id: clubOrigen?.id || null,
        club_destino_id: club.id,
        nombre_deseado: nuevoNombre,
        personalidad_deseada: PERSONALIDADES[nuevaPers] ? nuevaPers : null,
        salario: salarioAcordado,
        anios_contrato: aniosContrato,
        clausula_rescision: nuevaClausula,
        monto: montoFinal,
        ventana_objetivo: ventana.proximaVentana,
      });
      await publicarNoticiaChat(
        state.sala.id,
        club,
        'Mercado Oficial',
        `✍️ ACUERDO DE VENTANA: ${club.nombre} acordó la llegada de ${nuevoNombre} (${formatoDinero(montoFinal)}) para ${ventana.proximaVentana}.`,
        'NEGOCIACION'
      );
    }

    await db.insertar('movimientos_financieros', movs);
    if (montoFinal > 0) {
      await persistirHitoClub(club.id, 'COMPRA', {
        jugador: nuevoNombre,
        monto: montoFinal,
        origen: clubOrigen?.nombre || 'Libre',
        temporada: state.sala.temporada_actual,
      });
      if (clubOrigen?.es_humano) {
        await persistirHitoClub(clubOrigen.id, 'VENTA', {
          jugador: jug.nombre,
          monto: montoFinal,
          destino: club.nombre,
          temporada: state.sala.temporada_actual,
        });
      }
    }

    const ofertasRelacionadas = state.ofertas.filter(
      (o) => o.jugador_id === jug.id && (o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA' || o.estado === 'ACEPTADA')
    );
    const updatesOfertas = [];
    for (const o of ofertasRelacionadas) {
      if (ofertaId && o.id === ofertaId) {
        updatesOfertas.push({
          id: o.id,
          estado: 'CONCRETADA',
          mensaje: ejecucionInmediata
            ? `Fichado como ${nuevoNombre}`
            : `Acordado como ${nuevoNombre} · Llega en ${ventana.proximaVentana}`,
        });
      } else {
        updatesOfertas.push({ id: o.id, estado: 'RECHAZADA', mensaje: 'Transferencia cerrada con otro club' });
      }
    }
    if (updatesOfertas.length > 0) await db.actualizarLote('ofertas_mercado', updatesOfertas);

    cerrarModal();
    await abrirSala(state.sala.id);
    toast(
      ejecucionInmediata
        ? `¡${nuevoNombre} fichado para ${club.nombre} (${aniosContrato} años)!`
        : `¡Acuerdo cerrado por ${nuevoNombre}! Se incorporará en ${ventana.proximaVentana}.`
    );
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

function abrirModalNegociacionCPU(jugRaw, clubOrigen, miClub) {
  const jug = normalizarAtributosJugador(jugRaw);
  const repEval = evaluarReputacionFichaje(miClub, jug, { clubOrigen });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  const crisisInfo = obtenerPrecioCrisisJugador(jug, clubOrigen);
  const ventana = obtenerEstadoVentanaMercado();
  const factorMedia = 1.12 + Math.max(0, jug.media - 68) * 0.016;
  const reservaMinima = crisisInfo.enCrisis
    ? Math.max(100000, Math.round(crisisInfo.valor / 50000) * 50000)
    : Math.max(200000, Math.round((jug.valor * factorMedia) / 50000) * 50000);
  const pujasActivas = state.ofertas
    .filter((o) => o.jugador_id === jug.id && o.estado === 'PENDIENTE' && o.tipo_objetivo === 'CPU')
    .sort((a, b) => Number(b.monto_oferta || 0) - Number(a.monto_oferta || 0));
  const miPuja = pujasActivas.find((o) => o.club_ofertante_id === miClub.id);
  const disponible = calcularPresupuestoDisponible(miClub, { excluirOfertaId: miPuja?.id || null });
  const ofertaLider = pujasActivas[0]?.monto_oferta ? Number(pujasActivas[0].monto_oferta) : 0;
  const sugerido = Math.min(
    Math.max(0, disponible),
    Math.max(reservaMinima, ofertaLider > 0 ? ofertaLider + 50000 : reservaMinima)
  );

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-amber-400 font-semibold">Puja por Club CPU · Cierre al Simular Fecha</p>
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
          <p class="text-xs text-slate-400">${crisisInfo.enCrisis ? 'Liquidación Crisis 50%' : 'Pretensión CPU'}</p>
          <p class="font-mono font-bold text-emerald-400 tabular-nums">${formatoDinero(reservaMinima)}</p>
        </div>
      </div>

      <div class="p-3 rounded-xl bg-canvas border border-amber-500/25 text-xs text-slate-300 space-y-1">
        <p>${esc(clubOrigen.nombre)} exige al menos <strong class="text-amber-300">${formatoDinero(reservaMinima)}</strong>${crisisInfo.enCrisis ? ' (precio rebajado 50% por crisis financiera)' : ''}. Al simular la fecha lo gana el <strong class="text-emerald-400">mejor postor</strong>.</p>
        <p class="${ventana.abierta ? 'text-emerald-300' : 'text-amber-200'}">${ventana.abierta ? `Ventana abierta (${esc(ventana.nombreVentana)}): se suma al instante.` : `Mercado cerrado: si ganas la puja llegará en ${esc(ventana.proximaVentana)}.`}</p>
        ${ofertaLider > 0 ? `<p class="text-amber-200 font-semibold tabular-nums">Oferta líder actual en sala: ${formatoDinero(ofertaLider)} (${pujasActivas.length} puja/s)</p>` : ''}
      </div>

      <div>
        <div class="flex justify-between text-xs mb-1.5 tabular-nums">
          <label for="inp-oferta-cpu" class="font-semibold text-slate-300">Tu Oferta Económica</label>
          <span class="text-slate-400">Caja: <strong class="text-slate-200">${formatoDinero(miClub.presupuesto)}</strong> · Disp: <strong class="${disponible >= reservaMinima ? 'text-emerald-400' : 'text-amber-300'}">${formatoDinero(disponible)}</strong></span>
        </div>
        <input
          id="inp-oferta-cpu"
          type="number"
          step="50000"
          min="100000"
          max="${Math.max(100000, disponible)}"
          value="${Math.max(100000, miPuja?.monto_oferta || sugerido)}"
          class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
        />
        <div class="flex gap-2 mt-2">
          <button type="button" data-monto="${reservaMinima}" class="btn-preset-cpu flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-slate-300 tabular-nums">Mínimo (${formatoDinero(reservaMinima)})</button>
          <button type="button" data-monto="${Math.round((reservaMinima * 1.1) / 50000) * 50000}" class="btn-preset-cpu flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-emerald-300 tabular-nums">+10% (${formatoDinero(Math.round((reservaMinima * 1.1) / 50000) * 50000)})</button>
        </div>
      </div>

      <div id="cpu-prob-meter">
        ${renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({
            tipo: 'CPU',
            jug,
            clubOrigen,
            miClub,
            monto: Math.max(100000, miPuja?.monto_oferta || sugerido),
          })
        )}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label for="inp-cpu-nombre" class="block text-xs font-semibold text-slate-300 mb-1.5">Nombre deseado al concretar</label>
          <input id="inp-cpu-nombre" type="text" maxlength="42" value="${esc(miPuja?.nombre_deseado || jug.nombre)}" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
        </div>
        <div>
          <label for="sel-cpu-contrato" class="block text-xs font-semibold text-slate-300 mb-1.5">Contrato</label>
          <select id="sel-cpu-contrato" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="1" ${miPuja?.anios_contrato === 1 ? 'selected' : ''}>1 año</option>
            <option value="2" ${miPuja?.anios_contrato === 2 ? 'selected' : ''}>2 años</option>
            <option value="3" ${!miPuja || miPuja?.anios_contrato === 3 ? 'selected' : ''}>3 años</option>
            <option value="4" ${miPuja?.anios_contrato === 4 ? 'selected' : ''}>4 años</option>
          </select>
        </div>
        <div>
          <label for="sel-cpu-pers" class="block text-xs font-semibold text-slate-300 mb-1.5">Personalidad al fichar</label>
          <select id="sel-cpu-pers" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(jug.personalidad)}
          </select>
        </div>
      </div>

      <div class="flex gap-2">
        <button id="btn-cancel-neg" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-enviar-cpu" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
          ${miPuja ? 'Actualizar Oferta' : 'Enviar Oferta al Cierre'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-neg').onclick = cerrarModal;
  document.getElementById('btn-cancel-neg').onclick = cerrarModal;
  const inpCpuOferta = document.getElementById('inp-oferta-cpu');
  const actualizarMeterCpu = () => {
    const m = document.getElementById('cpu-prob-meter');
    if (m && inpCpuOferta) {
      m.innerHTML = renderHtmlMedidorProbabilidad(
        calcularProbabilidadAcuerdo({ tipo: 'CPU', jug, clubOrigen, miClub, monto: Number(inpCpuOferta.value || 0) })
      );
    }
  };
  if (inpCpuOferta) inpCpuOferta.oninput = actualizarMeterCpu;
  document.querySelectorAll('.btn-preset-cpu').forEach((b) => {
    b.onclick = () => {
      document.getElementById('inp-oferta-cpu').value = Math.min(Math.max(0, disponible), Number(b.dataset.monto));
      actualizarMeterCpu();
    };
  });

  document.getElementById('btn-enviar-cpu').onclick = async () => {
    const monto = Math.round(Number(document.getElementById('inp-oferta-cpu').value || 0));
    const nombreDeseado = document.getElementById('inp-cpu-nombre').value.trim() || jug.nombre;
    const anios = clampNum(Number(document.getElementById('sel-cpu-contrato').value || 3), 1, 4);
    const persDeseada = document.getElementById('sel-cpu-pers')?.value || jug.personalidad;
    if (monto <= 0 || monto > disponible) {
      toast('Monto inválido o superior a tu presupuesto disponible.', 'error');
      return;
    }

    const jornadaActual = Number(state.sala?.jornada_actual || 1);
    const ofertaIdFinal = miPuja?.id || uuid();
    if (miPuja) {
      await db.actualizarPorId('ofertas_mercado', miPuja.id, {
        monto_oferta: monto,
        nombre_deseado: nombreDeseado,
        anios_contrato: anios,
        ultimo_emisor_club_id: miClub.id,
        mensaje: `Puja CPU (${formatoDinero(monto)})`,
      });
    } else {
      await db.insertar('ofertas_mercado', {
        id: ofertaIdFinal,
        sala_id: state.sala.id,
        jugador_id: jug.id,
        codigo_externo_jugador: null,
        tipo_objetivo: 'CPU',
        club_origen_id: clubOrigen.id,
        club_ofertante_id: miClub.id,
        ultimo_emisor_club_id: miClub.id,
        monto_oferta: monto,
        salario_ofrecido: calcularSalarioEsperado(jug.media, jug.edad),
        contraoferta_monto: null,
        nombre_deseado: nombreDeseado,
        anios_contrato: anios,
        estado: 'PENDIENTE',
        jornada_creada: jornadaActual,
        jornada_expira: jornadaActual + 1,
        mensaje: `Oferta a ${clubOrigen.nombre} (${formatoDinero(monto)})`,
        created_at: new Date().toISOString(),
      });
    }
    if (PERSONALIDADES[persDeseada]) {
      await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
        cfg.personalidades_deseados_ofertas = {
          ...(cfg.personalidades_deseados_ofertas || {}),
          [ofertaIdFinal]: persDeseada,
        };
        return cfg;
      });
    }

    cerrarModal();
    state.mercadoSubtab = 'negociaciones';
    await abrirSala(state.sala.id);
    toast(`Oferta de ${formatoDinero(monto)} registrada. Se resuelve al simular la fecha.`);
  };
}

function abrirModalPujaHumana(jug, clubOrigen, miClub) {
  const activas = state.ofertas
    .filter((o) => o.jugador_id === jug.id && ['PENDIENTE', 'CONTRAOFERTA', 'ACEPTADA'].includes(o.estado))
    .sort((a, b) => Number(b.monto_oferta || 0) - Number(a.monto_oferta || 0));
  const mejorPuja = activas[0] || null;
  const miPujaPendiente = activas.find(
    (o) => o.club_ofertante_id === miClub.id && (o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA')
  );
  const pisoMinimo = mejorPuja ? Number(mejorPuja.monto_oferta) + 50000 : jug.valor;
  const disponible = calcularPresupuestoDisponible(miClub, { excluirOfertaId: miPujaPendiente?.id || null });
  const jornadaActual = Number(state.sala?.jornada_actual || 1);
  const ventana = obtenerEstadoVentanaMercado();

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Negociación Humano vs Humano · Expira en 2 Fechas</p>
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
          <p class="text-xs text-slate-400">Presidente</p>
          <p class="text-xs font-semibold text-amber-300">${esc(clubOrigen.manager_nombre || 'Presidente')}</p>
        </div>
      </div>

      ${
        mejorPuja
          ? `<div class="p-3 rounded-xl bg-amber-950/30 border border-amber-500/30 text-xs text-amber-200 tabular-nums">
              Puja líder actual: <strong>${formatoDinero(mejorPuja.monto_oferta)}</strong> por ${esc(
                state.clubes.find((c) => c.id === mejorPuja.club_ofertante_id)?.nombre || 'Club'
              )}.
            </div>`
          : `<div class="p-3 rounded-xl bg-canvas border border-white/10 text-xs text-slate-300 space-y-1">
              <p>El dueño podrá Aceptar, Rechazar o Contraofertar. Expira tras 2 fechas (J${jornadaActual + 2}).</p>
              <p class="${ventana.abierta ? 'text-emerald-300' : 'text-amber-200'}">${ventana.abierta ? `Ventana abierta: transferencia inmediata al acordar.` : `Mercado cerrado: al concretar se hará efectivo en ${esc(ventana.proximaVentana)}.`}</p>
            </div>`
      }

      <div>
        <div class="flex justify-between text-xs mb-1.5 tabular-nums">
          <label for="inp-puja-humana" class="font-semibold text-slate-300">Monto de tu Oferta</label>
          <span class="text-slate-400">Caja: <strong class="text-slate-200">${formatoDinero(miClub.presupuesto)}</strong> · Disp: <strong class="${disponible >= pisoMinimo ? 'text-emerald-400' : 'text-amber-300'}">${formatoDinero(disponible)}</strong></span>
        </div>
        <input
          id="inp-puja-humana"
          type="number"
          step="50000"
          min="${Math.round(jug.valor * 0.5)}"
          max="${Math.max(Math.round(jug.valor * 0.5), disponible)}"
          value="${Math.min(Math.max(Math.round(jug.valor * 0.5), disponible), pisoMinimo)}"
          class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
        />
        <input
          id="inp-puja-msg"
          type="text"
          maxlength="80"
          value="${esc(miPujaPendiente?.mensaje || 'Oferta formal de traspaso')}"
          placeholder="Mensaje corto para el presidente rival"
          class="w-full min-h-[40px] px-3.5 mt-2 rounded-xl bg-canvas border border-white/10 text-xs text-white"
        />
      </div>

      <div id="hum-prob-meter">
        ${renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({
            tipo: 'HUMANO',
            jug,
            clubOrigen,
            miClub,
            monto: Math.min(Math.max(Math.round(jug.valor * 0.5), disponible), pisoMinimo),
          })
        )}
      </div>

      <div class="flex gap-2">
        <button id="btn-cancel-puja" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-enviar-puja" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
          ${miPujaPendiente ? 'Actualizar Oferta' : 'Enviar Oferta'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-puja').onclick = cerrarModal;
  document.getElementById('btn-cancel-puja').onclick = cerrarModal;
  const inpPujaHum = document.getElementById('inp-puja-humana');
  if (inpPujaHum) {
    inpPujaHum.oninput = () => {
      const m = document.getElementById('hum-prob-meter');
      if (m) {
        m.innerHTML = renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({ tipo: 'HUMANO', jug, clubOrigen, miClub, monto: Number(inpPujaHum.value || 0) })
        );
      }
    };
  }
  document.getElementById('btn-enviar-puja').onclick = async () => {
    const monto = Math.round(Number(document.getElementById('inp-puja-humana').value || 0));
    const mensaje = document.getElementById('inp-puja-msg').value.trim() || 'Oferta formal';
    if (monto < jug.valor * 0.5 || monto > disponible) {
      toast('Ingresa un monto válido dentro de tu presupuesto disponible.', 'error');
      return;
    }
    if (mejorPuja && mejorPuja.club_ofertante_id !== miClub.id && monto <= Number(mejorPuja.monto_oferta)) {
      toast(`Tu puja debe superar la oferta líder (${formatoDinero(mejorPuja.monto_oferta)}).`, 'error');
      return;
    }

    if (miPujaPendiente) {
      await db.actualizarPorId('ofertas_mercado', miPujaPendiente.id, {
        monto_oferta: monto,
        contraoferta_monto: null,
        ultimo_emisor_club_id: miClub.id,
        estado: 'PENDIENTE',
        jornada_creada: jornadaActual,
        jornada_expira: jornadaActual + 2,
        mensaje,
      });
    } else {
      await db.insertar('ofertas_mercado', {
        id: uuid(),
        sala_id: state.sala.id,
        jugador_id: jug.id,
        codigo_externo_jugador: null,
        tipo_objetivo: 'HUMANO',
        club_origen_id: clubOrigen.id,
        club_ofertante_id: miClub.id,
        ultimo_emisor_club_id: miClub.id,
        monto_oferta: monto,
        salario_ofrecido: calcularSalarioEsperado(jug.media, jug.edad),
        contraoferta_monto: null,
        nombre_deseado: jug.nombre,
        anios_contrato: 3,
        estado: 'PENDIENTE',
        jornada_creada: jornadaActual,
        jornada_expira: jornadaActual + 2,
        mensaje,
        created_at: new Date().toISOString(),
      });
    }

    cerrarModal();
    state.mercadoSubtab = 'negociaciones';
    await abrirSala(state.sala.id);
    toast(`Oferta de ${formatoDinero(monto)} enviada a ${clubOrigen.nombre} (expira J${jornadaActual + 2})`);
  };
}

async function responderOfertaRecibida(ofertaId, accion, { montoContraoferta = null, mensajeExtra = '' } = {}) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const oferta = state.ofertas.find((o) => o.id === ofertaId);
  if (!club || !oferta) return;

  const soyVendedor = oferta.club_origen_id === club.id;
  const soyComprador = oferta.club_ofertante_id === club.id;
  if (!soyVendedor && !soyComprador) return;

  const emisorActual = oferta.ultimo_emisor_club_id || oferta.club_ofertante_id;
  if (emisorActual === club.id) {
    toast('Esperando respuesta del club rival.', 'error');
    return;
  }

  const montoVigente = Number(oferta.contraoferta_monto || oferta.monto_oferta || 0);
  const jornadaActual = Number(state.sala?.jornada_actual || 1);
  const comprador = state.clubes.find((c) => c.id === oferta.club_ofertante_id);
  const esCompradorCpu = Boolean(soyVendedor && comprador && !comprador.es_humano);

  const ejecutarTraspasoACpuComprador = async (precioFinal) => {
    const jug = state.jugadores.find((j) => j.id === oferta.jugador_id);
    if (!jug || jug.club_id !== club.id) {
      toast('El futbolista ya no pertenece a tu club.', 'error');
      return false;
    }
    if ((comprador.presupuesto || 0) < precioFinal) {
      await db.actualizarPorId('ofertas_mercado', oferta.id, {
        estado: 'RECHAZADA',
        mensaje: `${comprador.nombre} ya no cuenta con presupuesto suficiente.`,
      });
      await abrirSala(state.sala.id);
      toast(`${comprador.nombre} no tiene presupuesto suficiente en este momento.`, 'error');
      return false;
    }
    const usados = new Set(
      state.jugadores.filter((x) => x.club_id === comprador.id && !x.retirado).map((x) => Number(x.dorsal || 0))
    );
    let dorsal = Math.max(1, Number(jug.dorsal || 19));
    while (usados.has(dorsal)) dorsal += 1;

    const repCop = await repartirPagoConCopropiedad({
      jugadorId: jug.id,
      jugadorNombre: jug.nombre,
      clubVendedorId: club.id,
      clubCompradorId: comprador.id,
      montoTotal: precioFinal,
      concepto: `Venta a ${comprador.nombre}`,
    });
    const montoParaVendedor = repCop.montoVendedor;

    await db.actualizarPorId('jugadores', jug.id, {
      club_id: comprador.id,
      en_mercado: false,
      titular: false,
      pedir_continuidad: false,
      dorsal,
      anios_contrato: clampNum(Number(oferta.anios_contrato || 3), 1, 4),
    });
    await db.actualizarLote('clubes', [
      { id: club.id, presupuesto: club.presupuesto + montoParaVendedor },
      { id: comprador.id, presupuesto: comprador.presupuesto - precioFinal },
    ]);
    await db.insertar('movimientos_financieros', [
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'VENTA',
        `Venta de ${jug.nombre} a ${comprador.nombre}${repCop.montoSocio > 0 ? ' (neto coprop.)' : ''}`,
        montoParaVendedor
      ),
      crearMovimiento(
        state.sala.id,
        comprador.id,
        state.sala.temporada_actual,
        'FICHAJE',
        `Fichaje de ${jug.nombre} desde ${club.nombre}`,
        -precioFinal
      ),
    ]);
    await persistirHitoClub(club.id, 'VENTA', {
      jugador: jug.nombre,
      monto: precioFinal,
      destino: comprador.nombre,
      temporada: state.sala.temporada_actual,
    });
    await persistirHitoClub(club.id, 'LOGRO', {
      codigo: 'PRIMERA_VENTA',
      detalle: `${jug.nombre} (${formatoDinero(precioFinal)})`,
      temporada: state.sala.temporada_actual,
    });
    const competidoras = state.ofertas.filter(
      (o) =>
        o.jugador_id === oferta.jugador_id &&
        o.id !== oferta.id &&
        (o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA')
    );
    await db.actualizarLote('ofertas_mercado', [
      {
        id: oferta.id,
        monto_oferta: precioFinal,
        estado: 'CONCRETADA',
        ultimo_emisor_club_id: club.id,
        mensaje: `Transferido a ${comprador.nombre} por ${formatoDinero(precioFinal)}.`,
      },
      ...competidoras.map((c) => ({ id: c.id, estado: 'RECHAZADA', mensaje: 'Superada por otra venta aceptada.' })),
    ]);
    await publicarNoticiaChat(
      state.sala.id,
      club,
      'Mercado Oficial',
      `${club.nombre} vendió a ${jug.nombre} (${jug.media} MED) a ${comprador.nombre} por ${formatoDinero(precioFinal)}.`,
      'NEGOCIACION'
    );
    await abrirSala(state.sala.id);
    toast(`¡Venta concretada! ${jug.nombre} pasó a ${comprador.nombre} por ${formatoDinero(precioFinal)}.`);
    return true;
  };

  if (accion === 'ACEPTAR') {
    const negAdv = obtenerNegociacionAvanzadaOferta(oferta.id);
    if (negAdv?.subtipo === 'PRESTAMO') {
      const cargoFinal = Math.max(0, Number(oferta.contraoferta_monto ?? oferta.monto_oferta ?? negAdv.cargo_prestamo ?? 0));
      const receptorClub = state.clubes.find((c) => c.id === negAdv.club_receptor_id);
      if (receptorClub && calcularPresupuestoDisponible(receptorClub, { excluirOfertaId: oferta.id }) < cargoFinal) {
        toast(`${receptorClub.nombre} no tiene presupuesto disponible para afrontar el cargo del préstamo.`, 'error');
        return;
      }
      const okPrest = await ejecutarPrestamoEntreClubes({
        jugadorId: oferta.jugador_id,
        clubCedenteId: negAdv.club_cedente_id,
        clubReceptorId: negAdv.club_receptor_id,
        pctSueldoReceptor: negAdv.pct_sueldo_receptor,
        opcionCompraMonto: negAdv.opcion_compra_monto,
        cargoPrestamo: cargoFinal,
        nombreDeseado: oferta.nombre_deseado,
      });
      if (!okPrest) return;
      await db.actualizarPorId('ofertas_mercado', oferta.id, {
        monto_oferta: cargoFinal,
        estado: 'CONCRETADA',
        ultimo_emisor_club_id: club.id,
        mensaje: `Préstamo cerrado (${negAdv.pct_sueldo_receptor}% sueldo · Opción ${formatoDinero(negAdv.opcion_compra_monto || 0)})`,
      });
      await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
        if (cfg.negociaciones_avanzadas) delete cfg.negociaciones_avanzadas[oferta.id];
        return cfg;
      });
      await abrirSala(state.sala.id);
      toast('¡Préstamo concretado entre ambos clubes!');
      return;
    }

    if (negAdv?.subtipo === 'COPROPIEDAD') {
      const precioFinal = Math.max(50000, Number(oferta.contraoferta_monto ?? oferta.monto_oferta ?? 0));
      const compCop = state.clubes.find((c) => c.id === negAdv.club_socio_id);
      if (compCop && calcularPresupuestoDisponible(compCop, { excluirOfertaId: oferta.id }) < precioFinal) {
        toast(`${compCop.nombre} no cuenta con presupuesto disponible suficiente.`, 'error');
        return;
      }
      const okCop = await ejecutarCompraVentaCopropiedad({
        jugadorId: oferta.jugador_id,
        clubFederativoId: negAdv.club_federativo_id,
        clubSocioId: negAdv.club_socio_id,
        pctComprado: negAdv.pct_pase,
        precio: precioFinal,
        esVentaPct: Boolean(negAdv.es_venta_pct),
      });
      if (!okCop) return;
      await db.actualizarPorId('ofertas_mercado', oferta.id, {
        monto_oferta: precioFinal,
        estado: 'CONCRETADA',
        ultimo_emisor_club_id: club.id,
        mensaje: `Copropiedad (${negAdv.pct_pase}%) cerrada por ${formatoDinero(precioFinal)}.`,
      });
      await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
        if (cfg.negociaciones_avanzadas) delete cfg.negociaciones_avanzadas[oferta.id];
        return cfg;
      });
      await abrirSala(state.sala.id);
      toast(`¡Acuerdo de copropiedad (${negAdv.pct_pase}%) cerrado por ${formatoDinero(precioFinal)}!`);
      return;
    }

    const plantillaOrig = state.jugadores.filter((j) => j.club_id === oferta.club_origen_id && !j.retirado);
    if (plantillaOrig.length <= 11) {
      toast('El club vendedor debe conservar al menos 11 futbolistas.', 'error');
      return;
    }
    if (esCompradorCpu) {
      await ejecutarTraspasoACpuComprador(montoVigente);
      return;
    }
    const competidoras = state.ofertas.filter(
      (o) =>
        o.jugador_id === oferta.jugador_id &&
        o.id !== oferta.id &&
        (o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA')
    );
    const updates = [
      {
        id: oferta.id,
        monto_oferta: montoVigente,
        estado: 'ACEPTADA',
        ultimo_emisor_club_id: club.id,
        mensaje: 'Acuerdo aceptado; listo para concretar nombre y firma.',
      },
      ...competidoras.map((c) => ({ id: c.id, estado: 'RECHAZADA', mensaje: 'Superada por otro acuerdo aceptado' })),
    ];
    await db.actualizarLote('ofertas_mercado', updates);
    await abrirSala(state.sala.id);
    if (soyComprador) {
      concretarCompraOfertaAceptada(oferta.id);
    } else {
      toast('Oferta aceptada. El club comprador ya puede concretar el fichaje.');
    }
    return;
  }

  if (accion === 'RECHAZAR') {
    await db.actualizarPorId('ofertas_mercado', oferta.id, {
      estado: 'RECHAZADA',
      ultimo_emisor_club_id: club.id,
      mensaje: mensajeExtra || 'Oferta rechazada en la mesa de negociación.',
    });
    await abrirSala(state.sala.id);
    toast('Negociación rechazada.');
    return;
  }

  if (accion === 'CONTRAOFERTA') {
    const nuevoMonto = Math.round(Number(montoContraoferta || 0));
    if (nuevoMonto < 50000) {
      toast('Ingresa un monto válido para la contraoferta.', 'error');
      return;
    }
    if (esCompradorCpu) {
      if (nuevoMonto <= montoVigente * 1.18 && comprador.presupuesto >= nuevoMonto) {
        await ejecutarTraspasoACpuComprador(nuevoMonto);
      } else {
        await db.actualizarPorId('ofertas_mercado', oferta.id, {
          estado: 'RECHAZADA',
          ultimo_emisor_club_id: comprador.id,
          mensaje: `${comprador.nombre} consideró excesiva la contraoferta (${formatoDinero(nuevoMonto)}) y se retiró.`,
        });
        await abrirSala(state.sala.id);
        toast(`${comprador.nombre} rechazó tu contraoferta y cerró las charlas.`, 'error');
      }
      return;
    }
    await db.actualizarPorId('ofertas_mercado', oferta.id, {
      monto_oferta: nuevoMonto,
      contraoferta_monto: nuevoMonto,
      ultimo_emisor_club_id: club.id,
      estado: 'CONTRAOFERTA',
      jornada_expira: jornadaActual + 2,
      mensaje: mensajeExtra || `Contraoferta por ${formatoDinero(nuevoMonto)} (expira J${jornadaActual + 2})`,
    });
    await abrirSala(state.sala.id);
    toast(`Contraoferta de ${formatoDinero(nuevoMonto)} enviada (válida hasta J${jornadaActual + 2}).`);
  }
}

function abrirModalContraoferta(ofertaId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const oferta = state.ofertas.find((o) => o.id === ofertaId);
  if (!club || !oferta) return;
  const jug = state.jugadores.find((j) => j.id === oferta.jugador_id);
  const otroClubId = oferta.club_origen_id === club.id ? oferta.club_ofertante_id : oferta.club_origen_id;
  const otroClub = state.clubes.find((c) => c.id === otroClubId);
  const negAdv = obtenerNegociacionAvanzadaOferta(oferta.id);
  const disponible = calcularPresupuestoDisponible(club, { excluirOfertaId: oferta.id });
  const soyPagador = negAdv?.subtipo === 'PRESTAMO'
    ? negAdv.club_receptor_id === club.id
    : negAdv?.subtipo === 'COPROPIEDAD'
    ? negAdv.club_socio_id === club.id
    : oferta.club_ofertante_id === club.id;
  const montoVigente = Number(oferta.contraoferta_monto || oferta.monto_oferta || jug?.valor || 500000);
  const sugerido = oferta.club_origen_id === club.id
    ? Math.round((montoVigente * 1.15) / 50000) * 50000
    : Math.max(50000, Math.round((montoVigente * 0.9) / 50000) * 50000);

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-amber-400 font-semibold">Negociación Humano vs Humano · Plazo +2 Fechas</p>
          <h3 class="font-display text-2xl font-bold text-white">Enviar Contraoferta</h3>
        </div>
        <button id="cerrar-modal-contra" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between">
        <div>
          <p class="font-semibold text-white">${esc(jug?.nombre || 'Jugador')}</p>
          <p class="text-xs text-slate-400">Rival: ${esc(otroClub?.nombre || 'Club')} · Propuesta previa: ${formatoDinero(montoVigente)}</p>
        </div>
        ${jug ? `<span class="font-mono text-sm font-bold text-emerald-400 tabular-nums">${jug.media} MED</span>` : ''}
      </div>

      <div>
        <div class="flex justify-between text-xs mb-1.5 tabular-nums">
          <label for="inp-contra-monto" class="font-semibold text-slate-300">Nuevo Monto Propuesto</label>
          ${soyPagador ? `<span class="text-slate-400">Disp: <strong class="text-emerald-400">${formatoDinero(disponible)}</strong></span>` : ''}
        </div>
        <input
          id="inp-contra-monto"
          type="number"
          step="50000"
          min="50000"
          value="${sugerido}"
          class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
        />
        <input
          id="inp-contra-msg"
          type="text"
          maxlength="80"
          placeholder="Mensaje opcional para el presidente rival"
          class="w-full min-h-[40px] px-3.5 mt-2 rounded-xl bg-canvas border border-white/10 text-xs text-white"
        />
      </div>

      <div class="flex gap-2">
        <button id="btn-cancel-contra" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-enviar-contra" class="flex-1 min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold">
          Enviar Contraoferta
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-contra').onclick = cerrarModal;
  document.getElementById('btn-cancel-contra').onclick = cerrarModal;
  document.getElementById('btn-enviar-contra').onclick = async () => {
    const monto = Math.round(Number(document.getElementById('inp-contra-monto').value || 0));
    const msg = document.getElementById('inp-contra-msg').value.trim();
    if (soyPagador && monto > disponible) {
      toast('No tienes suficiente presupuesto disponible para esa contraoferta.', 'error');
      return;
    }
    cerrarModal();
    await responderOfertaRecibida(oferta.id, 'CONTRAOFERTA', { montoContraoferta: monto, mensajeExtra: msg });
  };
}

async function retirarOfertaMercado(ofertaId) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const oferta = state.ofertas.find((o) => o.id === ofertaId);
  if (!club || !oferta || oferta.club_ofertante_id !== club.id) return;
  await db.actualizarPorId('ofertas_mercado', oferta.id, {
    estado: 'RECHAZADA',
    mensaje: 'Oferta retirada por el club ofertante.',
  });
  await abrirSala(state.sala.id);
  toast('Oferta retirada del mercado.');
}

function concretarCompraOfertaAceptada(ofertaId) {
  const oferta = state.ofertas.find((o) => o.id === ofertaId);
  if (!oferta || oferta.estado !== 'ACEPTADA' || oferta.club_ofertante_id !== state.miClubId) return;
  abrirModalConcretarCompra({
    jugadorId: oferta.jugador_id,
    clubOrigenId: oferta.club_origen_id,
    precio: oferta.contraoferta_monto || oferta.monto_oferta,
    ofertaId: oferta.id,
    titulo: 'Acuerdo Aceptado · Editar Nombre y Firmar',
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
  const codigoExt = `${catClub.codigo}::${catJug.id}`;

  const pujasCat = state.ofertas
    .filter((o) => o.tipo_objetivo === 'CATALOGO' && o.codigo_externo_jugador === codigoExt && o.estado === 'PENDIENTE')
    .sort((a, b) => Number(b.monto_oferta || 0) - Number(a.monto_oferta || 0));
  const miPuja = pujasCat.find((o) => o.club_ofertante_id === miClub.id);
  const disponible = calcularPresupuestoDisponible(miClub, { excluirOfertaId: miPuja?.id || null });
  const ofertaLider = pujasCat[0]?.monto_oferta ? Number(pujasCat[0].monto_oferta) : 0;
  const sugerido = Math.min(Math.max(0, disponible), Math.max(reservaMinima, ofertaLider > 0 ? ofertaLider + 50000 : reservaMinima));
  const ventana = obtenerEstadoVentanaMercado();

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-amber-400 font-semibold">Puja Internacional · ${esc(catClub.pais)} · Rep ${repClub} · Cierre al Simular</p>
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
          <p class="text-xs text-slate-400">Base Club</p>
          <p class="font-mono font-bold text-emerald-400 tabular-nums">${formatoDinero(reservaMinima)}</p>
        </div>
      </div>

      <div class="p-3 rounded-xl bg-canvas border border-amber-500/25 text-xs text-slate-300 space-y-1">
        <p>${esc(catClub.nombre)} pide desde <strong class="text-amber-300">${formatoDinero(reservaMinima)}</strong>. Al simular lo ficha el <strong class="text-emerald-400">mejor postor</strong>.</p>
        <p class="${ventana.abierta ? 'text-emerald-300' : 'text-amber-200'}">${ventana.abierta ? `Ventana abierta (${esc(ventana.nombreVentana)}): se incorpora al instante.` : `Fuera de ventana: si ganas la puja llegará en ${esc(ventana.proximaVentana)}.`}</p>
        ${ofertaLider > 0 ? `<p class="text-amber-200 font-semibold tabular-nums">Oferta líder en sala: ${formatoDinero(ofertaLider)} (${pujasCat.length} puja/s)</p>` : ''}
      </div>

      <div>
        <div class="flex justify-between text-xs mb-1.5 tabular-nums">
          <label for="inp-oferta-cat" class="font-semibold text-slate-300">Tu Oferta Económica</label>
          <span class="text-slate-400">Caja: <strong class="text-slate-200">${formatoDinero(miClub.presupuesto)}</strong> · Disp: <strong class="${disponible >= reservaMinima ? 'text-emerald-400' : 'text-amber-300'}">${formatoDinero(disponible)}</strong></span>
        </div>
        <input
          id="inp-oferta-cat"
          type="number"
          step="50000"
          min="100000"
          max="${Math.max(100000, disponible)}"
          value="${Math.max(100000, miPuja?.monto_oferta || sugerido)}"
          class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
        />
        <div class="flex gap-2 mt-2">
          <button type="button" data-monto="${reservaMinima}" class="btn-preset-cat flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-slate-300 tabular-nums">Base (${formatoDinero(reservaMinima)})</button>
          <button type="button" data-monto="${Math.round((reservaMinima * 1.15) / 50000) * 50000}" class="btn-preset-cat flex-1 min-h-[36px] rounded-lg bg-panel text-xs text-emerald-300 tabular-nums">+15% (${formatoDinero(Math.round((reservaMinima * 1.15) / 50000) * 50000)})</button>
        </div>
      </div>

      <div id="cat-prob-meter">
        ${renderHtmlMedidorProbabilidad(
          calcularProbabilidadAcuerdo({
            tipo: 'CATALOGO',
            jug: catJug,
            catClub,
            miClub,
            monto: Math.max(100000, miPuja?.monto_oferta || sugerido),
          })
        )}
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label for="inp-cat-nombre" class="block text-xs font-semibold text-slate-300 mb-1.5">Nombre deseado al concretar</label>
          <input id="inp-cat-nombre" type="text" maxlength="42" value="${esc(miPuja?.nombre_deseado || catJug.nombre)}" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
        </div>
        <div>
          <label for="sel-cat-contrato" class="block text-xs font-semibold text-slate-300 mb-1.5">Contrato</label>
          <select id="sel-cat-contrato" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="1" ${miPuja?.anios_contrato === 1 ? 'selected' : ''}>1 año</option>
            <option value="2" ${miPuja?.anios_contrato === 2 ? 'selected' : ''}>2 años</option>
            <option value="3" ${!miPuja || miPuja?.anios_contrato === 3 ? 'selected' : ''}>3 años</option>
            <option value="4" ${miPuja?.anios_contrato === 4 ? 'selected' : ''}>4 años</option>
          </select>
        </div>
        <div>
          <label for="sel-cat-pers" class="block text-xs font-semibold text-slate-300 mb-1.5">Personalidad al fichar</label>
          <select id="sel-cat-pers" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(catJug.personalidad || asignarPersonalidadDefecto(catJug))}
          </select>
        </div>
      </div>

      <div class="flex gap-2">
        <button id="btn-cancel-neg-cat" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-enviar-neg-cat" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
          ${miPuja ? 'Actualizar Oferta' : 'Enviar Oferta al Cierre'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-neg-cat').onclick = cerrarModal;
  document.getElementById('btn-cancel-neg-cat').onclick = cerrarModal;
  const inpCatOferta = document.getElementById('inp-oferta-cat');
  const actualizarMeterCat = () => {
    const m = document.getElementById('cat-prob-meter');
    if (m && inpCatOferta) {
      m.innerHTML = renderHtmlMedidorProbabilidad(
        calcularProbabilidadAcuerdo({ tipo: 'CATALOGO', jug: catJug, catClub, miClub, monto: Number(inpCatOferta.value || 0) })
      );
    }
  };
  if (inpCatOferta) inpCatOferta.oninput = actualizarMeterCat;
  document.querySelectorAll('.btn-preset-cat').forEach((b) => {
    b.onclick = () => {
      document.getElementById('inp-oferta-cat').value = Math.min(Math.max(0, disponible), Number(b.dataset.monto));
      actualizarMeterCat();
    };
  });

  document.getElementById('btn-enviar-neg-cat').onclick = async () => {
    const monto = Math.round(Number(document.getElementById('inp-oferta-cat').value || 0));
    const nombreDeseado = document.getElementById('inp-cat-nombre').value.trim() || catJug.nombre;
    const anios = clampNum(Number(document.getElementById('sel-cat-contrato').value || 3), 1, 4);
    const persDeseada = document.getElementById('sel-cat-pers')?.value || asignarPersonalidadDefecto(catJug);
    if (monto <= 0 || monto > disponible) {
      toast('Monto inválido o superior a tu presupuesto disponible.', 'error');
      return;
    }

    if (esVendidoPrevio) {
      if (monto < reservaMinima) {
        toast(`${catClub.nombre} pide al menos ${formatoDinero(reservaMinima)}.`, 'error');
        return;
      }
      abrirModalConcretarCompraCatalogo({ catJug: { ...catJug, personalidad: persDeseada }, catClub, precio: monto, esVendidoPrevio: true });
      return;
    }

    const jornadaActual = Number(state.sala?.jornada_actual || 1);
    const ofertaIdFinal = miPuja?.id || uuid();
    if (miPuja) {
      await db.actualizarPorId('ofertas_mercado', miPuja.id, {
        monto_oferta: monto,
        nombre_deseado: nombreDeseado,
        anios_contrato: anios,
        ultimo_emisor_club_id: miClub.id,
        mensaje: `Puja internacional a ${catClub.nombre} (${formatoDinero(monto)})`,
      });
    } else {
      await db.insertar('ofertas_mercado', {
        id: ofertaIdFinal,
        sala_id: state.sala.id,
        jugador_id: null,
        codigo_externo_jugador: codigoExt,
        tipo_objetivo: 'CATALOGO',
        club_origen_id: null,
        club_ofertante_id: miClub.id,
        ultimo_emisor_club_id: miClub.id,
        monto_oferta: monto,
        salario_ofrecido: calcularSalarioEsperado(catJug.media, catJug.edad),
        contraoferta_monto: null,
        nombre_deseado: nombreDeseado,
        anios_contrato: anios,
        estado: 'PENDIENTE',
        jornada_creada: jornadaActual,
        jornada_expira: jornadaActual + 1,
        mensaje: `Puja internacional a ${catClub.nombre} (${formatoDinero(monto)})`,
        created_at: new Date().toISOString(),
      });
    }
    if (PERSONALIDADES[persDeseada]) {
      await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
        cfg.personalidades_deseados_ofertas = {
          ...(cfg.personalidades_deseados_ofertas || {}),
          [ofertaIdFinal]: persDeseada,
        };
        return cfg;
      });
    }

    cerrarModal();
    state.mercadoSubtab = 'negociaciones';
    await abrirSala(state.sala.id);
    toast(`Oferta internacional enviada. Se resuelve al simular la fecha.`);
  };
}

function abrirModalConcretarCompraCatalogo({ catJug, catClub, precio, esVendidoPrevio = false }) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!club || !catJug || !catClub) return;

  const ventana = obtenerEstadoVentanaMercado();
  const montoFinal = Math.max(50000, Math.round(precio || catJug.valor || 500000));
  const disponible = calcularPresupuestoDisponible(club);
  const puedePagar = disponible >= montoFinal;
  const restante = disponible - montoFinal;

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

      <div class="p-3 rounded-xl ${ventana.abierta ? 'bg-emerald-950/25 border-emerald-500/25 text-emerald-200' : 'bg-amber-950/25 border-amber-500/25 text-amber-200'} border text-xs">
        ${
          ventana.abierta
            ? `Ventana abierta (${esc(ventana.nombreVentana)}): se incorporará de inmediato.`
            : `Ventana cerrada: se bloqueará al jugador ahora y llegará al abrir <strong>${esc(ventana.proximaVentana)}</strong>.`
        }
      </div>

      <div class="flex justify-between text-xs px-1 tabular-nums">
        <span class="text-slate-400">Caja: <strong class="text-white">${formatoDinero(club.presupuesto)}</strong> · Disp: <strong class="text-emerald-400">${formatoDinero(disponible)}</strong></span>
        <span class="${puedePagar ? 'text-emerald-400' : 'text-rose-400'}">
          Disp. tras firma: <strong>${formatoDinero(restante)}</strong>
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
        <div>
          <label for="sel-pers-fichaje-cat" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Personalidad
          </label>
          <select id="sel-pers-fichaje-cat" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(catJug.personalidad || asignarPersonalidadDefecto(catJug))}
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
          ${puedePagar ? (ventana.abierta ? 'Confirmar Fichaje' : `Firmar Acuerdo (${ventana.proximaVentana})`) : 'Presupuesto Insuficiente'}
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
      toast('Otro presidente de la sala acaba de fichar a este jugador.', 'error');
      cerrarModal();
      return;
    }

    const nuevoNombre = inputNombre.value.trim() || catJug.nombre;
    const aniosContrato = clampNum(Number(document.getElementById('sel-contrato-fichaje-cat').value || 3), 1, 4);
    const nuevaPers = document.getElementById('sel-pers-fichaje-cat')?.value || asignarPersonalidadDefecto(catJug);
    const salarioAcordado = calcularSalarioEsperado(catJug.media, catJug.edad);
    const nuevaClausula = Math.max(
      calcularClausulaDefecto(catJug.valor || calcularValorJugador(catJug.media, catJug.edad), catJug.media),
      Math.round((montoFinal * 1.5) / 50000) * 50000
    );

    const dirC = obtenerDirectivaPresidente(club);
    await db.actualizarPorId('clubes', club.id, { presupuesto: club.presupuesto - montoFinal });
    await db.insertar(
      'movimientos_financieros',
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'FICHAJE',
        `${ventana.abierta ? 'Fichaje' : 'Acuerdo'} internacional: ${nuevoNombre} (${catClub.nombre} · ${catClub.pais})`,
        -montoFinal
      )
    );
    await registrarCambioCatalogoSala(
      esVendidoPrevio ? { quitarVendidoId: catJug.id } : { agregarFichadoId: catJug.id }
    );
    await persistirHitoClub(club.id, 'COMPRA', {
      jugador: nuevoNombre,
      monto: montoFinal,
      origen: catClub.nombre,
      temporada: state.sala.temporada_actual,
    });

    if (ventana.abierta) {
      const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === club.id).map((p) => p.dorsal));
      let dorsalLibre = catJug.dorsal && !dorsalesUsados.has(catJug.dorsal) ? catJug.dorsal : 1;
      while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;

      const secCat = generarAtributosSecundarios({
        nombre: nuevoNombre,
        posicion: catJug.posicion,
        media: catJug.media,
        dorsal: dorsalLibre,
      });
      const nuevoIdCat = uuid();
      const nuevoJugador = {
        id: nuevoIdCat,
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
        pedir_continuidad: false,
        velocidad: catJug.velocidad ?? secCat.velocidad,
        altura: catJug.altura ?? secCat.altura,
        tecnica: catJug.tecnica ?? secCat.tecnica,
        forma: 4,
        animo: 4,
        salario: salarioAcordado,
        anios_contrato: aniosContrato,
        minutos_temporada: 0,
        personalidad: PERSONALIDADES[nuevaPers] ? nuevaPers : asignarPersonalidadDefecto({ id: nuevoIdCat, edad: catJug.edad }),
        max_ranuras_virtud: calcularMaxRanurasVirtud({ id: nuevoIdCat, media: catJug.media, potencial: catJug.potencial }),
        virtudes: Array.isArray(catJug.virtudes) ? catJug.virtudes : [],
        clausula_rescision: nuevaClausula,
      };
      await db.insertar('jugadores', nuevoJugador);
      if (PERSONALIDADES[nuevaPers]) {
        await db.actualizarPorId('clubes', club.id, {
          directiva_presidente: {
            ...dirC,
            personalidades_jugadores: { ...(dirC.personalidades_jugadores || {}), [nuevoIdCat]: nuevaPers },
          },
        });
      }
    } else {
      await programarTraspasoVentana(state.sala.id, {
        tipo: 'CATALOGO',
        cat_jugador: catJug,
        club_destino_id: club.id,
        nombre_deseado: nuevoNombre,
        personalidad_deseada: PERSONALIDADES[nuevaPers] ? nuevaPers : null,
        salario: salarioAcordado,
        anios_contrato: aniosContrato,
        clausula_rescision: nuevaClausula,
        monto: montoFinal,
        ventana_objetivo: ventana.proximaVentana,
      });
      await publicarNoticiaChat(
        state.sala.id,
        club,
        'Mercado Oficial',
        `✍️ PRE-ACUERDO INTERNACIONAL: ${club.nombre} cerró a ${nuevoNombre} (${catClub.nombre}) para ${ventana.proximaVentana}.`,
        'NEGOCIACION'
      );
    }

    cerrarModal();
    await abrirSala(state.sala.id);
    toast(
      ventana.abierta
        ? `¡${nuevoNombre} llegó desde ${catClub.nombre} (${catClub.pais})!`
        : `¡Acuerdo por ${nuevoNombre} cerrado! Llegará en ${ventana.proximaVentana}.`
    );
  };
}

function abrirModalEditarNombrePostClausula(jugadorId, { nombreActual = '', precioClausula = 0, origenNombre = '' } = {}) {
  const jug = state.jugadores.find((j) => j.id === jugadorId);
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!jug || !club) return;

  const nombreBase = jug.nombre || nombreActual;
  const clausulaBase = Number(jug.clausula_rescision || calcularClausulaDefecto(jug.valor || calcularValorJugador(jug.media, jug.edad), jug.media));

  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p class="text-xs font-semibold text-amber-400">Cláusula Ejecutada al Instante · ${esc(origenNombre)}</p>
          <h3 class="font-display text-2xl font-bold text-white">Editar Nombre del Refuerzo</h3>
        </div>
        <button id="cerrar-modal-post-clausula" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-emerald-950/30 border border-emerald-500/35 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="text-sm font-semibold text-white truncate">${esc(nombreBase)}</p>
          <p class="text-xs text-emerald-200 tabular-nums">${esc(jug.posicion)} · ${jug.edad} años · ${jug.media} MED · Noticia publicada en el Chat</p>
        </div>
        <div class="text-right shrink-0 tabular-nums">
          <p class="text-[11px] text-slate-400">Cláusula Pagada</p>
          <p class="font-mono text-sm font-bold text-amber-300">${formatoDinero(precioClausula)}</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label for="inp-nombre-post-clausula" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Nombre del futbolista en ${esc(club.nombre)}
          </label>
          <input
            id="inp-nombre-post-clausula"
            type="text"
            maxlength="42"
            value="${esc(nombreBase)}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label for="inp-clausula-post" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Nueva Cláusula
          </label>
          <input
            id="inp-clausula-post"
            type="number"
            step="50000"
            min="100000"
            value="${clausulaBase}"
            class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
        <div>
          <label for="sel-pers-post-clausula" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Personalidad
          </label>
          <select id="sel-pers-post-clausula" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(normalizarAtributosJugador(jug).personalidad)}
          </select>
        </div>
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-keep-post-clausula" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-xs font-medium">Mantener Nombre Actual</button>
        <button id="btn-save-post-clausula" class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold">
          Guardar Datos
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-post-clausula').onclick = cerrarModal;
  document.getElementById('btn-keep-post-clausula').onclick = cerrarModal;

  const inpNom = document.getElementById('inp-nombre-post-clausula');
  inpNom.focus();
  inpNom.select();

  document.getElementById('btn-save-post-clausula').onclick = async () => {
    const btn = document.getElementById('btn-save-post-clausula');
    btn.disabled = true;
    const nuevoNombre = inpNom.value.trim() || nombreBase;
    const nuevaClausula = Math.max(100000, Math.round(Number(document.getElementById('inp-clausula-post').value || clausulaBase)));
    const nuevaPers = document.getElementById('sel-pers-post-clausula')?.value || normalizarAtributosJugador(jug).personalidad;
    const dirC = obtenerDirectivaPresidente(club);
    await Promise.all([
      db.actualizarPorId('jugadores', jug.id, {
        nombre: nuevoNombre,
        clausula_rescision: nuevaClausula,
        ...(PERSONALIDADES[nuevaPers] ? { personalidad: nuevaPers } : {}),
      }),
      PERSONALIDADES[nuevaPers]
        ? db.actualizarPorId('clubes', club.id, {
            directiva_presidente: {
              ...dirC,
              personalidades_jugadores: { ...(dirC.personalidades_jugadores || {}), [jug.id]: nuevaPers },
            },
          })
        : Promise.resolve(),
    ]);
    cerrarModal();
    await abrirSala(state.sala.id);
    toast(`¡${nuevoNombre} inscrito en ${club.nombre} con cláusula de ${formatoDinero(nuevaClausula)}!`);
  };
}

async function ejecutarPagoClausula(jugadorOrId, { catClub = null, esCatalogo = false } = {}) {
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  if (!miClub || !state.sala) return;

  const raw =
    typeof jugadorOrId === 'string' && !esCatalogo
      ? state.jugadores.find((x) => x.id === jugadorOrId)
      : jugadorOrId;
  if (!raw) return;

  const jug = normalizarAtributosJugador(raw);
  const clubOrigen = !esCatalogo && jug.club_id ? state.clubes.find((c) => c.id === jug.club_id) : null;
  if (!esCatalogo && (!clubOrigen || clubOrigen.id === miClub.id)) {
    toast('Este futbolista no pertenece a un club rival.', 'error');
    return;
  }
  if (!esCatalogo && esJugadorPrestamoRecibido(jug, clubOrigen)) {
    toast('Este juvenil está a préstamo por convenio filial y no posee cláusula ejecutable.', 'error');
    return;
  }

  const crisisInfo = !esCatalogo ? obtenerPrecioCrisisJugador(jug, clubOrigen) : { enCrisis: false };
  const origenNombre = esCatalogo ? catClub?.nombre || 'Club Internacional' : clubOrigen.nombre;
  const clausulaBase = Math.max(100000, Math.round(Number(jug.clausula_rescision || calcularClausulaDefecto(jug.valor, jug.media))));
  const clausulaMonto = crisisInfo.enCrisis ? crisisInfo.clausula : clausulaBase;

  const disponibleActual = calcularPresupuestoDisponible(miClub);
  if (disponibleActual < clausulaMonto) {
    toast(`Presupuesto disponible insuficiente: necesitas ${formatoDinero(clausulaMonto)} para pagar la cláusula (Disp: ${formatoDinero(disponibleActual)}).`, 'error');
    return;
  }

  const repEval = evaluarReputacionClausula(miClub, jug, {
    clubOrigen: esCatalogo ? null : clubOrigen,
    catClub: esCatalogo ? catClub : null,
  });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  let esVendidoPrevio = false;
  if (esCatalogo) {
    if (!catClub) return;
    const { fichados, vendidos } = obtenerConfigSalaCatalogo();
    if (fichados.has(jug.id)) {
      toast('Este futbolista internacional ya fue fichado en la sala.', 'error');
      return;
    }
    esVendidoPrevio = vendidos.some((v) => v.id === jug.id && v.club_codigo === catClub.codigo);
  } else {
    const plantillaOrigen = state.jugadores.filter((p) => p.club_id === clubOrigen.id && !p.retirado);
    if (plantillaOrigen.length <= 11) {
      toast(`${clubOrigen.nombre} tiene el mínimo reglamentario de 11 jugadores y no puede perder otro por cláusula.`, 'error');
      return;
    }
  }

  const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === miClub.id).map((p) => p.dorsal));
  let dorsalLibre = jug.dorsal && !dorsalesUsados.has(jug.dorsal) ? jug.dorsal : 1;
  while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;

  const nuevoSalario = calcularSalarioEsperado(jug.media, jug.edad);
  const nuevaClausula = Math.max(clausulaMonto, calcularClausulaDefecto(jug.valor, jug.media));
  const jornadaActual = Number(state.sala?.jornada_actual || 1);
  let jugadorFinalId = jug.id;

  const updatesClubes = [{ id: miClub.id, presupuesto: miClub.presupuesto - clausulaMonto }];
  const movs = [
    crearMovimiento(
      state.sala.id,
      miClub.id,
      state.sala.temporada_actual,
      'CLAUSULA_RESCISION',
      `Cláusula de rescisión pagada por ${jug.nombre} (${origenNombre})`,
      -clausulaMonto
    ),
  ];

  if (esCatalogo) {
    const secCat = generarAtributosSecundarios({
      nombre: jug.nombre,
      posicion: jug.posicion,
      media: jug.media,
      dorsal: dorsalLibre,
    });
    jugadorFinalId = uuid();
    const nuevoJugador = {
      id: jugadorFinalId,
      sala_id: state.sala.id,
      club_id: miClub.id,
      nombre: jug.nombre,
      posicion: jug.posicion,
      edad: jug.edad,
      media: jug.media,
      potencial: jug.potencial || jug.media,
      valor: jug.valor || calcularValorJugador(jug.media, jug.edad),
      dorsal: dorsalLibre,
      titular: false,
      en_mercado: false,
      es_canterano: false,
      retirado: false,
      pedir_continuidad: false,
      velocidad: jug.velocidad ?? secCat.velocidad,
      altura: jug.altura ?? secCat.altura,
      tecnica: jug.tecnica ?? secCat.tecnica,
      forma: 4,
      animo: 4,
      salario: nuevoSalario,
      anios_contrato: 3,
      minutos_temporada: 0,
      personalidad: jug.personalidad || asignarPersonalidadDefecto({ id: jugadorFinalId, edad: jug.edad, media: jug.media, posicion: jug.posicion }),
      max_ranuras_virtud: jug.max_ranuras_virtud || calcularMaxRanurasVirtud({ id: jugadorFinalId, media: jug.media, potencial: jug.potencial || jug.media }),
      virtudes: Array.isArray(jug.virtudes) ? jug.virtudes : [],
      clausula_rescision: nuevaClausula,
    };

    await db.actualizarLote('clubes', updatesClubes);
    await db.insertar('jugadores', nuevoJugador);
    await db.insertar('movimientos_financieros', movs);
    await registrarCambioCatalogoSala(
      esVendidoPrevio ? { quitarVendidoId: jug.id } : { agregarFichadoId: jug.id }
    );

    const codigoExt = `${catClub.codigo}::${jug.id}`;
    const pujasCatComp = state.ofertas.filter(
      (o) => o.tipo_objetivo === 'CATALOGO' && o.codigo_externo_jugador === codigoExt && (o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA')
    );
    if (pujasCatComp.length > 0) {
      await db.actualizarLote(
        'ofertas_mercado',
        pujasCatComp.map((o) => ({ id: o.id, estado: 'RECHAZADA', mensaje: 'Cláusula de rescisión ejecutada por otro club.' }))
      );
    }
    await db.insertar('ofertas_mercado', {
      id: uuid(),
      sala_id: state.sala.id,
      jugador_id: jugadorFinalId,
      codigo_externo_jugador: codigoExt,
      tipo_objetivo: 'CATALOGO',
      club_origen_id: null,
      club_ofertante_id: miClub.id,
      ultimo_emisor_club_id: miClub.id,
      monto_oferta: clausulaMonto,
      salario_ofrecido: nuevoSalario,
      contraoferta_monto: null,
      nombre_deseado: jug.nombre,
      anios_contrato: 3,
      jornada_creada: jornadaActual,
      jornada_expira: jornadaActual,
      es_clausula: true,
      estado: 'CONCRETADA',
      mensaje: `Cláusula ejecutada al instante (${origenNombre})`,
      created_at: new Date().toISOString(),
    });
  } else {
    const repCop = await repartirPagoConCopropiedad({
      jugadorId: jug.id,
      jugadorNombre: jug.nombre,
      clubVendedorId: clubOrigen.id,
      clubCompradorId: miClub.id,
      montoTotal: clausulaMonto,
      concepto: `Cláusula ${miClub.nombre}`,
    });
    const montoParaOrigen = repCop.montoVendedor;
    const dirOrig = obtenerDirectivaPresidente(clubOrigen);
    updatesClubes.push({
      id: clubOrigen.id,
      presupuesto: (clubOrigen.presupuesto || 0) + montoParaOrigen,
      directiva_presidente: {
        ...dirOrig,
        continuidad_ids: dirOrig.continuidad_ids.filter((id) => id !== jug.id),
      },
    });
    if (clubOrigen.es_humano || clubOrigen.id === state.miClubId) {
      movs.push(
        crearMovimiento(
          state.sala.id,
          clubOrigen.id,
          state.sala.temporada_actual,
          'VENTA_CLAUSULA',
          `Cláusula ejecutada por ${miClub.nombre}: salida de ${jug.nombre}${repCop.montoSocio > 0 ? ' (neto coprop.)' : ''}`,
          montoParaOrigen
        )
      );
    }

    await db.actualizarLote('clubes', updatesClubes);
    await db.actualizarPorId('jugadores', jug.id, {
      club_id: miClub.id,
      en_mercado: false,
      titular: false,
      pedir_continuidad: false,
      dorsal: dorsalLibre,
      forma: 4,
      animo: 4,
      salario: nuevoSalario,
      anios_contrato: 3,
      minutos_temporada: 0,
      clausula_rescision: nuevaClausula,
    });
    await db.insertar('movimientos_financieros', movs);

    const competidoras = state.ofertas.filter(
      (o) => o.jugador_id === jug.id && ['PENDIENTE', 'CONTRAOFERTA', 'ACEPTADA'].includes(o.estado)
    );
    if (competidoras.length > 0) {
      await db.actualizarLote(
        'ofertas_mercado',
        competidoras.map((o) => ({
          id: o.id,
          estado: 'RECHAZADA',
          mensaje: `Cláusula de rescisión ejecutada por ${miClub.nombre}.`,
        }))
      );
    }
    await db.insertar('ofertas_mercado', {
      id: uuid(),
      sala_id: state.sala.id,
      jugador_id: jug.id,
      codigo_externo_jugador: null,
      tipo_objetivo: clubOrigen.es_humano ? 'HUMANO' : 'CPU',
      club_origen_id: clubOrigen.id,
      club_ofertante_id: miClub.id,
      ultimo_emisor_club_id: miClub.id,
      monto_oferta: clausulaMonto,
      salario_ofrecido: nuevoSalario,
      contraoferta_monto: null,
      nombre_deseado: jug.nombre,
      anios_contrato: 3,
      jornada_creada: jornadaActual,
      jornada_expira: jornadaActual,
      es_clausula: true,
      estado: 'CONCRETADA',
      mensaje: `Cláusula de rescisión ejecutada (${origenNombre})`,
      created_at: new Date().toISOString(),
    });
  }

  // Hitos de compra, venta y cláusula
  await persistirHitoClub(miClub.id, 'COMPRA', {
    jugador: jug.nombre,
    monto: clausulaMonto,
    origen: origenNombre,
    temporada: state.sala.temporada_actual,
  });
  await persistirHitoClub(miClub.id, 'LOGRO', {
    codigo: 'CLAUSULAZO',
    detalle: `${jug.nombre} (${formatoDinero(clausulaMonto)})`,
    temporada: state.sala.temporada_actual,
  });
  if (!esCatalogo && clubOrigen?.es_humano) {
    await persistirHitoClub(clubOrigen.id, 'VENTA', {
      jugador: jug.nombre,
      monto: clausulaMonto,
      destino: miClub.nombre,
      temporada: state.sala.temporada_actual,
    });
  }

  // Noticia automática en el Chat de la Liga (chat_liga)
  const noticiaChat = {
    id: uuid(),
    sala_id: state.sala.id,
    club_id: miClub.id,
    autor_token: MANAGER_TOKEN,
    autor_nombre: 'Mercado Oficial',
    club_nombre: miClub.nombre,
    mensaje: `💣 CLÁUSULA EJECUTADA${crisisInfo.enCrisis ? ' (Liquidación 50%)' : ''}: ${miClub.nombre} abonó ${formatoDinero(clausulaMonto)} por ${jug.nombre} (${jug.posicion}, ${jug.media} MED) desde ${origenNombre} y es nuevo refuerzo.`,
    tipo: 'NEGOCIACION',
    created_at: new Date().toISOString(),
  };
  try {
    await db.enviarChatMensaje(noticiaChat);
    state.chatMensajes = [...state.chatMensajes, noticiaChat].slice(-120);
  } catch {
    // No bloquear el fichaje si falla la publicación de noticia
  }

  await abrirSala(state.sala.id);
  abrirModalEditarNombrePostClausula(jugadorFinalId, {
    nombreActual: jug.nombre,
    precioClausula: clausulaMonto,
    origenNombre,
  });
  toast(`¡Cláusula pagada! ${jug.nombre} ya pertenece a ${miClub.nombre}.`);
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

  const dir = obtenerDirectivaPresidente(club);
  const dtPersNueva = asignarPersonalidadDtDefecto(dt);
  const nuevoPerfilDt = {
    id: dt.id,
    nombre: dt.nombre,
    nacionalidad: dt.nacionalidad,
    estrellas: dt.estrellas,
    estilo_preferido: dt.estilo_preferido,
    personalidad: dtPersNueva,
    plan_cambios: dir.plan_cambios,
  };

  if (updatesEntrenadores.length > 0) await db.actualizarLote('entrenadores', updatesEntrenadores);
  await db.actualizarPorId('clubes', club.id, {
    presupuesto: club.presupuesto - dt.costo_fichaje,
    entrenador: nuevoPerfilDt,
    dt_nombre: dt.nombre,
    dt_estrellas: dt.estrellas,
    dt_estilo: dt.estilo_preferido,
    dt_personalidad: dtPersNueva,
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
  if (esJugadorPrestamoRecibido(jug, club)) {
    toast('No puedes vender un jugador cedido por tu club matriz.', 'error');
    return;
  }
  if (esJugadorCedidoAFilial(jug.id, club)) {
    toast('Repesca primero a este juvenil del club filial para poder negociarlo.', 'error');
    return;
  }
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
  const interes = calcularInteresMercadoJugador(jug, club);
  const cantidadOfertas =
    interes.nivel === 'BAJO'
      ? interes.lesion
        ? 0
        : Math.random() < 0.65
        ? 1
        : 0
      : interes.nivel === 'NORMAL'
      ? 2
      : 3;

  // Seleccionar clubes compradores del catálogo mundial acordes al nivel y actualidad del futbolista
  const compatibles = clubesCatalogo
    .map((c) => {
      const nivelClub = c.media_general || c.ranking || 76;
      const objetivo = interes.nivel === 'MUY_ALTO' ? Math.min(92, jug.media + 8) : Math.min(89, jug.media + 5);
      return {
        club: c,
        distancia: Math.abs(nivelClub - objetivo) + Math.random() * 6,
      };
    })
    .sort((a, b) => a.distancia - b.distancia)
    .slice(0, cantidadOfertas);

  const ofertasGlobales = compatibles.map((item, idx) => {
    const step = cantidadOfertas > 1 ? idx / (cantidadOfertas - 1) : 0.5;
    const mult = interes.multMin + (interes.multMax - interes.multMin) * step;
    const monto = Math.max(100000, Math.round((jug.valor * mult) / 50000) * 50000);
    return { club: item.club, monto };
  });
  const ratioLocal = interes.nivel === 'BAJO' ? 0.55 : interes.nivel === 'MUY_ALTO' ? 0.95 : 0.85;
  const ingresoLocal = Math.max(80000, Math.round((jug.valor * ratioLocal) / 50000) * 50000);

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <p class="text-xs text-emerald-400 font-semibold">Mercado Internacional · Demanda por Actualidad</p>
          <h3 class="font-display text-2xl font-bold text-white">Ofertas por ${esc(jug.nombre)}</h3>
        </div>
        <button id="cerrar-modal-venta" class="min-h-[40px] min-w-[40px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 space-y-2">
        <div class="flex items-center justify-between gap-3">
          <div>
            <p class="font-semibold text-white">${esc(jug.nombre)}</p>
            <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad} años · ${jug.media} MED · Pot ${jug.potencial}</p>
          </div>
          <div class="text-right">
            <p class="text-xs text-slate-400">Valoración</p>
            <p class="font-mono font-bold text-white tabular-nums">${formatoDinero(jug.valor)}</p>
          </div>
        </div>
        <div class="pt-2 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span class="font-semibold ${interes.color}">${esc(interes.etiqueta)}</span>
          <span class="text-slate-400">${esc(interes.motivos.slice(0, 3).join(' · ') || 'Rendimiento estable')}</span>
        </div>
      </div>

      <div class="space-y-2">
        <p class="text-xs font-semibold text-slate-300">Ofertas de Clubes del Catálogo Mundial</p>
        ${
          ofertasGlobales.length === 0
            ? `<div class="p-4 rounded-xl bg-rose-950/30 border border-rose-500/30 text-xs text-rose-200">
                Ningún club internacional realizó propuestas en este momento (${esc(interes.motivos[0] || 'baja demanda')}). Solo puedes rescindir al mercado local.
              </div>`
            : ofertasGlobales
                .map(
                  (of, idx) => `
                  <button data-oferta-idx="${idx}" class="btn-aceptar-venta-cat w-full min-h-[54px] p-3.5 rounded-xl bg-panel hover:bg-slate-700 border ${interes.nivel === 'BAJO' ? 'border-rose-500/30' : 'border-emerald-500/30'} flex items-center justify-between gap-3 text-left transition-colors">
                    <div class="min-w-0">
                      <p class="text-sm font-semibold text-white truncate">${esc(of.club.nombre)}</p>
                      <p class="text-xs text-slate-400 truncate">${esc(of.club.pais)} · ${esc(of.club.liga || '')}${of.club.reputacion ? ` · Rep ${of.club.reputacion}` : ''}</p>
                    </div>
                    <span class="font-mono text-sm font-bold ${of.monto >= jug.valor ? 'text-emerald-400' : 'text-amber-300'} tabular-nums shrink-0">+${formatoDinero(of.monto)}</span>
                  </button>`
                )
                .join('')
        }

        <button id="btn-venta-libre-local" class="w-full min-h-[48px] p-3 rounded-xl bg-canvas hover:bg-panel border border-white/10 flex items-center justify-between gap-3 text-left transition-colors">
          <div>
            <p class="text-xs font-semibold text-slate-200">Rescindir y Liberar al Mercado Local</p>
            <p class="text-[11px] text-slate-400">Queda disponible como Agente Libre en Argentina (${Math.round(ratioLocal * 100)}%)</p>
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

      const repCop = await repartirPagoConCopropiedad({
        jugadorId: jug.id,
        jugadorNombre: jug.nombre,
        clubVendedorId: club.id,
        montoTotal: of.monto,
        concepto: `Venta a ${of.club.nombre}`,
      });
      const montoClub = repCop.montoVendedor;

      await db.actualizarPorId('clubes', club.id, { presupuesto: club.presupuesto + montoClub });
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
          `Venta de ${jug.nombre} a ${of.club.nombre} (${of.club.pais})${repCop.montoSocio > 0 ? ' · neto coprop.' : ''}`,
          montoClub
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
      await persistirHitoClub(club.id, 'VENTA', {
        jugador: jug.nombre,
        monto: of.monto,
        destino: of.club.nombre,
        temporada: state.sala.temporada_actual,
      });
      await persistirHitoClub(club.id, 'LOGRO', {
        codigo: 'PRIMERA_VENTA',
        detalle: `${jug.nombre} (${formatoDinero(of.monto)})`,
        temporada: state.sala.temporada_actual,
      });

      cerrarModal();
      await abrirSala(state.sala.id);
      toast(`${jug.nombre} vendido a ${of.club.nombre} (${of.club.pais}) por ${formatoDinero(of.monto)}`);
    };
  });

  document.getElementById('btn-venta-libre-local').onclick = async () => {
    const repCop = await repartirPagoConCopropiedad({
      jugadorId: jug.id,
      jugadorNombre: jug.nombre,
      clubVendedorId: club.id,
      montoTotal: ingresoLocal,
      concepto: 'Rescisión local',
    });
    const montoClub = repCop.montoVendedor;
    await db.actualizarPorId('clubes', club.id, { presupuesto: club.presupuesto + montoClub });
    await db.actualizarPorId('jugadores', jug.id, { club_id: null, en_mercado: true, titular: false });
    await db.insertar(
      'movimientos_financieros',
      crearMovimiento(
        state.sala.id,
        club.id,
        state.sala.temporada_actual,
        'VENTA',
        `Venta de ${jug.nombre} al mercado local${repCop.montoSocio > 0 ? ' · neto coprop.' : ''}`,
        montoClub
      )
    );
    await persistirHitoClub(club.id, 'VENTA', {
      jugador: jug.nombre,
      monto: ingresoLocal,
      destino: 'Mercado Local',
      temporada: state.sala.temporada_actual,
    });
    await persistirHitoClub(club.id, 'LOGRO', {
      codigo: 'PRIMERA_VENTA',
      detalle: `${jug.nombre} (${formatoDinero(ingresoLocal)})`,
      temporada: state.sala.temporada_actual,
    });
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

async function renovarContratoJugador(jugadorId, { anios = 2, clausula = null, recargar = true } = {}) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jugRaw) return false;
  const jug = normalizarAtributosJugador(jugRaw);
  const duracion = clampNum(Math.round(Number(anios || 2)), 1, 4);
  const nuevoContrato = clampNum(Math.max(duracion, jug.anios_contrato <= 1 ? duracion : jug.anios_contrato + 1), 1, 4);
  const nuevoSalario = Math.max(jug.salario, jug.salarioEsperado);
  const nuevaClausula =
    clausula !== null && clausula !== undefined
      ? Math.max(100000, Math.round(Number(clausula) / 50000) * 50000)
      : Math.max(jug.clausula_rescision, calcularClausulaDefecto(jug.valor, jug.media));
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
    clausula_rescision: nuevaClausula,
  });
  await db.actualizarPorId('clubes', club.id, {
    presupuesto: club.presupuesto - primaFirma,
  });
  await registrarMovimientoFinanciero(
    club.id,
    'SALARIO_RENOVACION',
    -primaFirma,
    `Renovación de ${jug.nombre} (${nuevoContrato} años · Cláusula ${formatoDinero(nuevaClausula)})`
  );

  jugRaw.salario = nuevoSalario;
  jugRaw.animo = nuevoAnimo;
  jugRaw.anios_contrato = nuevoContrato;
  jugRaw.clausula_rescision = nuevaClausula;
  club.presupuesto = club.presupuesto - primaFirma;

  if (recargar) {
    cerrarModal();
    await abrirSala(state.sala.id);
  }
  toast(`Contrato renovado: ${jug.nombre} (${nuevoContrato}a · Cláusula ${formatoDinero(nuevaClausula)})`);
  return true;
}

function abrirModalRenovarJugador(jugadorId, { recargar = true, onFinish = null } = {}) {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId && j.club_id === club?.id && !j.retirado);
  if (!club || !jugRaw) return;

  const j = normalizarAtributosJugador(jugRaw);
  const valorBase = j.valor || calcularValorJugador(j.media, j.edad);
  const nuevoSal = Math.max(j.salario, j.salarioEsperado);
  const primaFirma = Math.max(25000, Math.round((nuevoSal * 2) / 5000) * 5000);
  const puedePagar = club.presupuesto >= primaFirma;

  const p15 = Math.max(150000, Math.round((valorBase * 1.5) / 50000) * 50000);
  const p20 = Math.max(250000, Math.round((valorBase * 2.0) / 50000) * 50000);
  const p30 = Math.max(350000, Math.round((valorBase * 3.0) / 50000) * 50000);

  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p class="text-xs font-semibold text-emerald-400">Negociación Contractual · ${esc(club.nombre)}</p>
          <h3 class="font-display text-2xl font-bold text-white">Renovar Contrato y Cláusula</h3>
        </div>
        <button id="cerrar-modal-renovar" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="font-semibold text-white truncate">${esc(j.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${esc(j.posicion)} · ${j.edad} años · ${j.media} MED · Valor ${formatoDinero(valorBase)}</p>
        </div>
        <div class="text-right shrink-0 tabular-nums">
          <p class="text-[11px] text-slate-400">Prima / Sueldo</p>
          <p class="font-mono text-xs font-bold text-emerald-400">${formatoDinero(primaFirma)} / ${formatoDinero(nuevoSal)}f</p>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label for="sel-ren-anios" class="block text-xs font-semibold text-slate-300 mb-1.5">Duración</label>
          <select id="sel-ren-anios" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="1">1 año</option>
            <option value="2" selected>2 años</option>
            <option value="3">3 años</option>
            <option value="4">4 años</option>
          </select>
        </div>
        <div class="sm:col-span-2">
          <div class="flex justify-between text-xs mb-1.5 tabular-nums">
            <label for="inp-ren-clausula" class="font-semibold text-slate-300">Nueva Cláusula de Rescisión</label>
            <span class="text-slate-400">Actual: <strong class="text-amber-300">${formatoDinero(j.clausula_rescision)}</strong></span>
          </div>
          <input
            id="inp-ren-clausula"
            type="number"
            step="50000"
            min="100000"
            value="${Math.max(j.clausula_rescision, p20)}"
            class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white focus:outline-none focus:border-emerald-500"
          />
        </div>
      </div>

      <div class="grid grid-cols-3 gap-2">
        <button type="button" data-clausula="${p15}" class="btn-preset-clausula min-h-[40px] rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs text-slate-300 tabular-nums">1.5x (${formatoDinero(p15)})</button>
        <button type="button" data-clausula="${p20}" class="btn-preset-clausula min-h-[40px] rounded-xl bg-panel hover:bg-slate-700 border border-emerald-500/35 text-xs text-emerald-300 tabular-nums">2.0x (${formatoDinero(p20)})</button>
        <button type="button" data-clausula="${p30}" class="btn-preset-clausula min-h-[40px] rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-xs text-amber-300 tabular-nums">3.0x (${formatoDinero(p30)})</button>
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancel-renovar" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-xs font-medium">Cancelar</button>
        <button id="btn-confirm-renovar" ${puedePagar ? '' : 'disabled'} class="flex-1 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-sm font-semibold">
          ${puedePagar ? 'Confirmar Renovación' : 'Sin Presupuesto'}
        </button>
      </div>
    </div>
  `;

  abrirModal(html);
  const volverSiCorresponde = () => {
    if (typeof onFinish === 'function') onFinish();
    else cerrarModal();
  };
  document.getElementById('cerrar-modal-renovar').onclick = volverSiCorresponde;
  document.getElementById('btn-cancel-renovar').onclick = volverSiCorresponde;

  document.querySelectorAll('.btn-preset-clausula').forEach((b) => {
    b.onclick = () => {
      document.getElementById('inp-ren-clausula').value = Number(b.dataset.clausula);
    };
  });

  document.getElementById('btn-confirm-renovar').onclick = async () => {
    if (!puedePagar) return;
    const btn = document.getElementById('btn-confirm-renovar');
    btn.disabled = true;
    const aniosSel = clampNum(Number(document.getElementById('sel-ren-anios').value || 2), 1, 4);
    const clausulaSel = Math.max(100000, Number(document.getElementById('inp-ren-clausula').value || j.clausula_rescision));
    const ok = await renovarContratoJugador(j.id, {
      anios: aniosSel,
      clausula: clausulaSel,
      recargar,
    });
    if (ok && typeof onFinish === 'function') onFinish();
  };
}

function abrirModalPrecontrato(jugadorId) {
  const miClub = state.clubes.find((c) => c.id === state.miClubId);
  const jugRaw = state.jugadores.find((j) => j.id === jugadorId);
  if (!miClub || !jugRaw || !state.sala) return;

  const jug = normalizarAtributosJugador(jugRaw);
  const clubOrigen = jug.club_id ? state.clubes.find((c) => c.id === jug.club_id) : null;
  if (!clubOrigen || clubOrigen.id === miClub.id) return;
  if (esJugadorPrestamoRecibido(jug, clubOrigen)) {
    toast('No puedes firmar pre-contrato con un futbolista cedido.', 'error');
    return;
  }
  if (Number(jug.anios_contrato || 1) > 1) {
    toast('Solo los futbolistas con 1 año restante de contrato pueden firmar pre-contrato gratis.', 'error');
    return;
  }

  const existentes = obtenerPrecontratosSala(state.sala);
  if (existentes.some((pc) => pc.jugador_id === jug.id)) {
    toast('Este jugador ya firmó un pre-contrato para la próxima campaña.', 'error');
    return;
  }

  const repEval = evaluarReputacionFichaje(miClub, jug, { clubOrigen });
  if (!repEval.aceptado) {
    toast(repEval.motivo, 'error');
    return;
  }

  const salarioAcordado = calcularSalarioAgenteLibre(jug.media, jug.edad);
  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p class="text-xs font-semibold text-sky-400">Pre-contrato Bosman · Traspaso $0</p>
          <h3 class="font-display text-2xl font-bold text-white">Acordar Llegada Libre</h3>
        </div>
        <button id="cerrar-modal-precontrato" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel text-slate-300">✕</button>
      </div>

      <div class="p-3.5 rounded-xl bg-panel border border-white/10 flex items-center justify-between gap-3">
        <div>
          <p class="font-semibold text-white">${esc(jug.nombre)}</p>
          <p class="text-xs text-slate-400 tabular-nums">${jug.posicion} · ${jug.edad} años · ${jug.media} MED · ${esc(clubOrigen.nombre)}</p>
        </div>
        <div class="text-right shrink-0">
          <p class="text-[11px] text-slate-400">Costo Pase</p>
          <p class="font-mono font-bold text-emerald-400 tabular-nums">$0</p>
        </div>
      </div>

      <div class="p-3 rounded-xl bg-sky-950/30 border border-sky-500/30 text-xs text-sky-100 space-y-1">
        <p>Como le queda <strong>1 año de contrato</strong> en ${esc(clubOrigen.nombre)}, puedes asegurarlo gratis hoy para que se sume al iniciar la <strong>Temporada ${state.sala.temporada_actual + 1}</strong>.</p>
        <p class="text-slate-300 tabular-nums">Salario futuro: <strong class="text-amber-300">${formatoDinero(salarioAcordado)}/fecha</strong></p>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div class="sm:col-span-2">
          <label for="inp-pre-nombre" class="block text-xs font-semibold text-slate-300 mb-1.5">Nombre deseado al llegar</label>
          <input id="inp-pre-nombre" type="text" maxlength="42" value="${esc(jug.nombre)}" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
        </div>
        <div>
          <label for="sel-pre-anios" class="block text-xs font-semibold text-slate-300 mb-1.5">Contrato</label>
          <select id="sel-pre-anios" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            <option value="2">2 años</option>
            <option value="3" selected>3 años</option>
            <option value="4">4 años</option>
          </select>
        </div>
        <div>
          <label for="sel-pre-pers" class="block text-xs font-semibold text-slate-300 mb-1.5">Personalidad al llegar</label>
          <select id="sel-pre-pers" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(jug.personalidad)}
          </select>
        </div>
      </div>

      <div class="flex gap-2 pt-1">
        <button id="btn-cancel-pre" class="flex-1 min-h-[44px] rounded-xl bg-panel text-slate-300 text-sm font-medium">Cancelar</button>
        <button id="btn-confirm-pre" class="flex-1 min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold">Firmar Pre-contrato $0</button>
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-precontrato').onclick = cerrarModal;
  document.getElementById('btn-cancel-pre').onclick = cerrarModal;
  document.getElementById('btn-confirm-pre').onclick = async () => {
    const btn = document.getElementById('btn-confirm-pre');
    btn.disabled = true;
    const nombreDeseado = document.getElementById('inp-pre-nombre').value.trim() || jug.nombre;
    const anios = clampNum(Number(document.getElementById('sel-pre-anios').value || 3), 2, 4);
    const persDeseada = document.getElementById('sel-pre-pers')?.value || jug.personalidad;
    const registro = {
      id: uuid(),
      jugador_id: jug.id,
      nombre_jugador: jug.nombre,
      nombre_deseado: nombreDeseado,
      personalidad_deseada: PERSONALIDADES[persDeseada] ? persDeseada : null,
      media: jug.media,
      club_origen_id: clubOrigen.id,
      club_destino_id: miClub.id,
      salario: salarioAcordado,
      anios_contrato: anios,
      temporada_llegada: Number(state.sala.temporada_actual || 1) + 1,
    };

    await guardarConfigCompeticionesSala(state.sala.id, (cfg) => {
      const lista = Array.isArray(cfg.precontratos) ? cfg.precontratos.slice() : [];
      if (!lista.some((x) => x.jugador_id === jug.id)) lista.push(registro);
      cfg.precontratos = lista;
      return cfg;
    });
    await publicarNoticiaChat(
      state.sala.id,
      miClub,
      'Mercado Oficial',
      `📝 PRE-CONTRATO $0: ${miClub.nombre} aseguró a ${jug.nombre} (${clubOrigen.nombre}) para la próxima temporada.`,
      'NEGOCIACION'
    );

    cerrarModal();
    await abrirSala(state.sala.id);
    toast(`¡Pre-contrato firmado! ${jug.nombre} llegará libre al inicio de la Temporada ${registro.temporada_llegada}.`);
  };
}

function abrirModalFichaJugador(jugadorOrId, { catClub = null, esCatalogo = false, volverClubTab = 'info' } = {}) {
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
  const esRivalConClub = !esMio && !esLibre && Boolean(clubDueno);
  const esPrestamoRecibido = esMio && esJugadorPrestamoRecibido(j, miClub);
  const esCedidoFilial = esMio && esJugadorCedidoAFilial(j.id, miClub);
  const tieneFilialPropio = esMio && normalizarEstadioConfig(miClub).filial?.tipo === 'TIENE_FILIAL';

  const fArrow = indicadorFlechaEstado(j.forma, 'forma');
  const aArrow = indicadorFlechaEstado(j.animo, 'animo');
  const valorBase = j.valor || calcularValorJugador(j.media, j.edad);
  const clausulaBase = j.clausula_rescision || calcularClausulaDefecto(valorBase, j.media);
  const crisisInfo = !esCatalogo && clubDueno ? obtenerPrecioCrisisJugador(j, clubDueno) : { enCrisis: false, valor: valorBase, clausula: clausulaBase };
  const valorEstimado = crisisInfo.enCrisis ? crisisInfo.valor : valorBase;
  const clausulaMonto = crisisInfo.enCrisis ? crisisInfo.clausula : clausulaBase;
  const salarioPedidoLibre = calcularSalarioAgenteLibre(j.media, j.edad);
  const malPago = j.salario < j.salarioEsperado * 0.88;
  const sinMinutos = esMio && !j.titular && !esCedidoFilial;
  const repEval = !esMio && miClub
    ? evaluarReputacionFichaje(miClub, j, {
        clubOrigen: esCatalogo ? null : clubDueno,
        catClub: esCatalogo ? catClub : null,
      })
    : { aceptado: true, motivo: '' };
  const repClausulaEval = esRivalConClub && miClub
    ? evaluarReputacionClausula(miClub, j, {
        clubOrigen: esCatalogo ? null : clubDueno,
        catClub: esCatalogo ? catClub : null,
      })
    : repEval;
  const disponibleMiClub = miClub ? calcularPresupuestoDisponible(miClub) : 0;
  const prestActivo = !esCatalogo ? obtenerPrestamoActivoJugador(j.id) : null;
  const copropActiva = !esCatalogo ? obtenerCopropiedadJugador(j.id) : null;
  const tieneCajaClausula = Boolean(miClub) && disponibleMiClub >= clausulaMonto;
  const origenMin11 = !esCatalogo && clubDueno
    ? state.jugadores.filter((p) => p.club_id === clubDueno.id && !p.retirado).length <= 11
    : false;
  const origenEsPrestamo = !esCatalogo && clubDueno ? esJugadorPrestamoRecibido(j, clubDueno) : false;
  const puedePagarClausula = esRivalConClub && !origenEsPrestamo && !prestActivo && tieneCajaClausula && repClausulaEval.aceptado && !origenMin11;
  const precontratoExistente = obtenerPrecontratosSala().find((pc) => pc.jugador_id === j.id);
  const puedePrecontrato = esRivalConClub && !esCatalogo && !origenEsPrestamo && !prestActivo && Number(j.anios_contrato || 1) <= 1 && !precontratoExistente;

  let notaAnimo = 'Cómodo con su rol y salario actual.';
  if (esCedidoFilial) {
    notaAnimo = 'Ganando rodaje en el club filial (+1500 minutos virtuales al cierre).';
  } else if (crisisInfo.enCrisis) {
    notaAnimo = 'En venta de emergencia al 50% por crisis financiera de su club (quedará libre a fin de temporada).';
  } else if (malPago && sinMinutos) {
    notaAnimo = 'Su ánimo cae por cobrar por debajo de su nivel y jugar poco.';
  } else if (malPago) {
    notaAnimo = `Cobra por debajo del salario acorde a su media (${formatoDinero(j.salarioEsperado)}/fecha).`;
  } else if (sinMinutos && j.animo <= 2) {
    notaAnimo = 'Inquieto por ser suplente habitual y perder rodaje.';
  } else if (j.animo >= 4) {
    notaAnimo = 'Muy motivado tras los últimos resultados y su participación.';
  }

  const contratoLabel = esLibre
    ? 'Agente Libre (0 años)'
    : esPrestamoRecibido
    ? 'Cesión Filial (1 temp.)'
    : esCatalogo
    ? 'Con club internacional'
    : `${j.anios_contrato} año${j.anios_contrato === 1 ? '' : 's'}${j.anios_contrato <= 1 ? ' · Por vencer' : ''}`;

  const visorClubDestino = esCatalogo ? catClub?.codigo : clubDueno?.id;
  const compRolFicha = evaluarCompatibilidadRolJugador(j, clubDueno?.estilo_juego || 'EQUILIBRADO');
  const capClubFicha = clubDueno && !esCatalogo ? obtenerCapitanClub(clubDueno) : null;
  const esCapitanFicha = Boolean(j.es_capitan || (capClubFicha && capClubFicha.id === j.id));
  const lidCapFicha = esCapitanFicha && clubDueno && !esCatalogo ? calcularLiderazgoCapitan(clubDueno) : null;
  const rolesOpcionesFicha = ROLES_TACTICOS[j.posicion] || ROLES_TACTICOS.MED;
  const colorCompRol =
    compRolFicha.etiqueta === 'Óptimo'
      ? 'text-emerald-300'
      : compRolFicha.etiqueta === 'Compatible'
      ? 'text-sky-300'
      : 'text-amber-300';

  const persFicha = PERSONALIDADES[j.personalidad] || PERSONALIDADES.PROFESIONAL;
  const dirF = clubDueno && !esCatalogo ? obtenerDirectivaPresidente(clubDueno) : {};
  const tempFicha = Number(state.sala?.temporada_actual || 1);
  const yaEntrenoMental = Number(dirF.entrenamientos_mentales?.[j.id] || 0) >= tempFicha;
  const mentoriaActual =
    esMio && Array.isArray(dirF.mentorias_juveniles)
      ? dirF.mentorias_juveniles.find((m) => m.juvenil_id === j.id && Number(m.temporada || tempFicha) === tempFicha)
      : null;
  const mentoresDisponibles =
    esMio && !esPrestamoRecibido && j.edad >= 16 && j.edad <= 19
      ? state.jugadores
          .filter((x) => x.club_id === miClub.id && !x.retirado && x.id !== j.id)
          .map(normalizarAtributosJugador)
          .filter((m) => {
            const esCapM = Boolean(m.es_capitan || (capClubFicha && capClubFicha.id === m.id));
            return esCapM || (m.edad >= 27 && (m.personalidad === 'LIDER_NATO' || m.personalidad === 'PROFESIONAL'));
          })
          .sort((a, b) => Number(b.es_capitan) - Number(a.es_capitan) || b.media - a.media)
      : [];
  const virtudesDisponibles = Object.values(VIRTUDES_CATALOGO).filter((v) => !j.virtudes.includes(v.clave));
  const tipoCarpetaFicha = esCatalogo ? 'CATALOGO' : 'JUGADOR';
  const enCarpetaFicha = !esMio && esObjetivoEnCarpeta(tipoCarpetaFicha, j.id);

  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div class="min-w-0">
          <p class="text-xs font-semibold text-emerald-400 flex flex-wrap items-center gap-1">
            <span>${esc(j.posicion)} · ${j.edad} años ·</span>
            ${
              visorClubDestino
                ? `<button type="button" id="btn-ficha-ver-club" class="underline decoration-emerald-400/50 underline-offset-2 hover:text-white">${esc(clubDueno.nombre)}</button>`
                : `<span>Agente Libre</span>`
            }
            ${esCapitanFicha ? '<span class="text-amber-300 font-bold">· © Capitán</span>' : ''}
            ${j.es_canterano ? '<span>· Inferiores</span>' : ''}
            ${esPrestamoRecibido ? '<span class="text-sky-300">· Cesión Filial Gratis</span>' : ''}
            ${esCedidoFilial ? '<span class="text-amber-300">· En Club Filial</span>' : ''}
            ${crisisInfo.enCrisis ? '<span class="text-rose-400">· Crisis -50%</span>' : ''}
          </p>
          <h3 class="font-display text-2xl font-bold text-white leading-tight mt-0.5">${esc(j.nombre)}</h3>
          <p class="text-[11px] text-slate-300 mt-0.5">
            Rol táctico: <strong class="${colorCompRol}">${esc(compRolFicha.rol.nombre)}</strong> (${esc(compRolFicha.etiqueta)} c/ ${esc(ESTILOS_JUEGO[clubDueno?.estilo_juego || 'EQUILIBRADO']?.nombre || 'Equilibrado')})
          </p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          ${
            !esMio
              ? `<button id="btn-ficha-carpeta" type="button" class="min-h-[44px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                  enCarpetaFicha
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-200 hover:bg-amber-500/30'
                    : 'bg-panel hover:bg-slate-700 border-white/10 text-slate-200'
                }">
                  ${enCarpetaFicha ? '★ En Carpeta' : '☆ En Carpeta'}
                </button>`
              : ''
          }
          <div class="px-2.5 py-1.5 rounded-xl bg-panel border border-white/10 text-center tabular-nums">
            <p class="text-[10px] text-slate-400">MED</p>
            <p class="font-mono text-base font-bold text-emerald-400">${j.media}</p>
          </div>
          <button id="cerrar-modal-ficha" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel hover:bg-slate-700 text-slate-300">✕</button>
        </div>
      </div>

      ${
        esMio
          ? `<div class="p-3.5 rounded-2xl bg-panel/80 border border-emerald-500/25 space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex-1 min-w-0">
                  <label class="block text-[11px] font-semibold text-slate-300 mb-1">Editar Nombre del Futbolista</label>
                  <div class="flex items-center gap-1.5">
                    <input id="inp-ficha-renombrar" type="text" maxlength="42" value="${esc(j.nombre)}" class="flex-1 min-w-0 min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500" />
                    <button id="btn-ficha-renombrar" type="button" class="min-h-[42px] px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-xs font-semibold text-emerald-300 shrink-0">
                      Guardar
                    </button>
                  </div>
                </div>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label class="block text-[11px] font-semibold text-slate-300 mb-1">Rol Táctico (${esc(j.posicion)})</label>
                  <select id="sel-ficha-rol" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500">
                    ${rolesOpcionesFicha
                      .map((r) => {
                        const evalOpt = evaluarCompatibilidadRolJugador({ ...j, rol_tactico: r.clave }, clubDueno?.estilo_juego || 'EQUILIBRADO');
                        return `<option value="${esc(r.clave)}" ${compRolFicha.rol.clave === r.clave ? 'selected' : ''}>${esc(r.nombre)} · ${esc(evalOpt.etiqueta)}</option>`;
                      })
                      .join('')}
                  </select>
                </div>
                <div class="flex flex-col justify-end">
                  <button id="btn-ficha-capitan" type="button" ${esCapitanFicha ? 'disabled' : ''} class="w-full min-h-[42px] px-3 rounded-xl ${
                    esCapitanFicha
                      ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200 cursor-default'
                      : 'bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-300'
                  } text-xs font-semibold">
                    ${esCapitanFicha ? '© Capitán Actual del Equipo' : 'Designar como Capitán'}
                  </button>
                </div>
              </div>
              <p class="text-[11px] text-slate-400">
                ${esc(compRolFicha.rol.desc)}${lidCapFicha ? ` · <span class="text-amber-300">${esc(lidCapFicha.resumen)}</span>` : ''}
              </p>
            </div>`
          : lidCapFicha
          ? `<div class="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30 text-xs text-amber-200">
              <strong>© Capitán del Plantel:</strong> ${esc(lidCapFicha.resumen)}
            </div>`
          : ''
      }

      <!-- Personalidad, Coaching Mental y Mentoría Juvenil -->
      <div class="p-4 rounded-2xl bg-panel/70 border ${persFicha.borde} space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p class="text-[11px] text-slate-400">Personalidad y Mentalidad</p>
            <h4 class="text-sm font-bold ${persFicha.color}">${esc(persFicha.nombre)}</h4>
          </div>
          ${
            esMio && !esPrestamoRecibido
              ? `<select id="sel-ficha-personalidad" class="min-h-[40px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500">
                  ${renderOptionsPersonalidad(j.personalidad)}
                </select>`
              : ''
          }
        </div>
        <p class="text-[11px] text-slate-300">${esc(persFicha.desc)}</p>

        ${
          esMio && !esPrestamoRecibido
            ? `<div class="pt-2 border-t border-white/10 space-y-2">
                <div class="flex items-center justify-between gap-2 text-[11px]">
                  <span class="font-semibold text-slate-200">Entrenamiento de Mentalidad</span>
                  <span class="text-slate-400">${yaEntrenoMental ? 'Ya entrenado esta temp.' : '1 por temp.'}</span>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  ${MENTALIDAD_ENTRENAMIENTOS.map((ent) => {
                    const yaEs = j.personalidad === ent.objetivo;
                    const sinCaja = miClub.presupuesto < ent.costo;
                    const deshab = yaEntrenoMental || yaEs || sinCaja;
                    return `
                      <button type="button" data-ent-mental="${esc(ent.clave)}" ${deshab ? 'disabled' : ''} class="btn-entrenar-mental min-h-[44px] p-2.5 rounded-xl bg-canvas hover:bg-slate-800 disabled:opacity-40 border border-white/10 text-left transition-colors">
                        <p class="text-[11px] font-semibold text-white truncate">${esc(PERSONALIDADES[ent.objetivo]?.nombre || ent.nombre)}</p>
                        <p class="text-[10px] font-mono text-emerald-400 tabular-nums">${yaEs ? 'Activa' : formatoDinero(ent.costo)}</p>
                      </button>`;
                  }).join('')}
                </div>
              </div>`
            : ''
        }

        ${
          esMio && !esPrestamoRecibido && j.edad >= 16 && j.edad <= 19
            ? `<div class="pt-2 border-t border-white/10 space-y-2">
                <div class="flex items-center justify-between gap-2 text-[11px]">
                  <span class="font-semibold text-amber-300">Mentoría Juvenil (16–19 años)</span>
                  ${
                    mentoriaActual
                      ? `<span class="text-emerald-300">Guía: ${esc(mentoriaActual.mentor_nombre)}</span>`
                      : `<span class="text-slate-400">Sin mentor</span>`
                  }
                </div>
                ${
                  mentoresDisponibles.length === 0
                    ? `<p class="text-[11px] text-slate-400">Necesitas un Capitán o un veterano (27+ años) Líder Nato / Profesional para tutelarlo.</p>`
                    : `<div class="flex flex-col sm:flex-row gap-2">
                        <select id="sel-ficha-mentor" class="flex-1 min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
                          ${mentoresDisponibles
                            .map(
                              (m) => `<option value="${esc(m.id)}" ${mentoriaActual?.mentor_id === m.id ? 'selected' : ''}>${esc(m.nombre)} (${m.edad}a · ${esc(PERSONALIDADES[m.personalidad]?.nombre || '')}${m.es_capitan ? ' · ©' : ''})</option>`
                            )
                            .join('')}
                        </select>
                        <button id="btn-ficha-asignar-mentor" type="button" class="min-h-[42px] px-3.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-xs font-semibold text-amber-200 shrink-0">
                          ${mentoriaActual ? 'Actualizar Mentor' : 'Asignar Mentor'}
                        </button>
                      </div>`
                }
              </div>`
            : ''
        }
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

      <!-- Sistema de Virtudes (Engarces Limitados) -->
      <div class="p-4 rounded-2xl bg-panel/70 border border-white/10 space-y-3">
        <div class="flex items-center justify-between gap-2">
          <h4 class="text-xs font-semibold text-slate-200">Virtudes del Futbolista</h4>
          <span class="font-mono text-xs text-emerald-300 tabular-nums">${j.virtudes.length}/${j.max_ranuras_virtud} ranuras</span>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          ${Array.from({ length: j.max_ranuras_virtud })
            .map((_, idx) => {
              const vKey = j.virtudes[idx];
              const vObj = vKey ? VIRTUDES_CATALOGO[vKey] : null;
              return `
                <div class="px-2.5 py-2 rounded-xl border text-[11px] text-center truncate ${
                  vObj
                    ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200 font-semibold'
                    : 'bg-canvas/70 border-dashed border-white/15 text-slate-500'
                }">
                  ${vObj ? esc(vObj.nombre) : 'Ranura Libre'}
                </div>`;
            })
            .join('')}
        </div>

        ${
          j.virtudes.length === 0
            ? `<p class="text-[11px] text-slate-400">Sin virtudes engarzadas aún.${esMio && !esPrestamoRecibido ? ' Entrena una virtud en una ranura libre con sus pros y contras.' : ''}</p>`
            : `<div class="space-y-2">
                ${j.virtudes
                  .map((vKey) => {
                    const v = VIRTUDES_CATALOGO[vKey];
                    if (!v) return '';
                    return `
                      <div class="p-2.5 rounded-xl bg-canvas/80 border border-white/10 flex items-start justify-between gap-2">
                        <div class="min-w-0 space-y-0.5 text-[11px]">
                          <p class="font-semibold text-white">${esc(v.nombre)}</p>
                          <p class="text-emerald-300">+ ${esc(v.pro)}</p>
                          <p class="text-rose-300">- ${esc(v.contra)}</p>
                        </div>
                        ${
                          esMio && !esPrestamoRecibido
                            ? `<button type="button" data-quitar-virtud="${esc(vKey)}" class="btn-quitar-virtud min-h-[38px] px-2.5 rounded-lg bg-panel hover:bg-rose-950/60 border border-white/10 text-[11px] text-rose-200 shrink-0">Quitar</button>`
                            : ''
                        }
                      </div>`;
                  })
                  .join('')}
              </div>`
        }

        ${
          esMio && !esPrestamoRecibido && j.virtudes.length < j.max_ranuras_virtud && virtudesDisponibles.length > 0
            ? (() => {
                const vDef = virtudesDisponibles[0];
                return `
                  <div class="pt-2 border-t border-white/10 space-y-2">
                    <label class="block text-[11px] font-semibold text-slate-300">Entrenar y Engarzar Nueva Virtud</label>
                    <div class="flex flex-col sm:flex-row gap-2">
                      <select id="sel-ficha-nueva-virtud" class="flex-1 min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
                        ${virtudesDisponibles
                          .map((v) => `<option value="${esc(v.clave)}">${esc(v.nombre)} (${formatoDinero(v.costoEntreno)})</option>`)
                          .join('')}
                      </select>
                      <button id="btn-agregar-virtud" type="button" class="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0 tabular-nums">
                        Engarzar (${formatoDinero(vDef.costoEntreno)})
                      </button>
                    </div>
                    <div id="preview-ficha-virtud" class="text-[11px] space-y-0.5">
                      <p class="text-emerald-300">+ ${esc(vDef.pro)}</p>
                      <p class="text-rose-300">- ${esc(vDef.contra)}</p>
                    </div>
                  </div>`;
              })()
            : ''
        }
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
          <p class="text-[11px] text-slate-500">${esCedidoFilial ? 'En Club Filial' : j.titular ? 'Titular habitual' : 'Suplente'}</p>
        </div>
      </div>

      <p class="text-xs text-slate-300 px-1">${esc(notaAnimo)}</p>

      ${(() => {
        if (esCatalogo) return '';
        const interesJug = calcularInteresMercadoJugador(j, clubDueno);
        const stJug = interesJug.stats;
        return `
          <div class="p-3.5 rounded-xl bg-panel/60 border border-white/10 space-y-1.5 tabular-nums">
            <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span class="font-semibold text-slate-200">Temporada: ${stJug.pj} PJ · ${stJug.goles}G · ${stJug.asistencias}A · ${stJug.notasCount > 0 ? `Nota ${stJug.avgNota.toFixed(1)}` : 'Sin nota'}</span>
              <span class="font-semibold ${interesJug.color}">${esc(interesJug.etiqueta)}</span>
            </div>
            ${
              interesJug.lesion
                ? `<p class="text-[11px] text-rose-300">Baja médica activa: ${esc(interesJug.lesion.tipo)} (${interesJug.lesion.fechas} fecha/s restante/s).</p>`
                : interesJug.motivos.length > 0
                ? `<p class="text-[11px] text-slate-400">Mercado: ${esc(interesJug.motivos.slice(0, 3).join(' · '))}</p>`
                : ''
            }
          </div>`;
      })()}

      <!-- Valor, Cláusula, Contrato y Salario -->
      <div class="p-3.5 rounded-xl bg-canvas/80 border border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
        <div>
          <p class="text-[11px] text-slate-400">${esLibre ? 'Traspaso' : crisisInfo.enCrisis ? 'Valor Crisis -50%' : 'Valor'}</p>
          <p class="font-mono text-sm font-bold ${esLibre ? 'text-emerald-400' : crisisInfo.enCrisis ? 'text-rose-400' : 'text-white'}">${esLibre ? '$0 (Libre)' : formatoDinero(valorEstimado)}</p>
        </div>
        <div>
          <p class="text-[11px] text-slate-400">${crisisInfo.enCrisis ? 'Cláusula -50%' : 'Cláusula'}</p>
          <p class="font-mono text-sm font-bold ${crisisInfo.enCrisis ? 'text-rose-300' : 'text-amber-300'}">${esLibre || esPrestamoRecibido ? 'Sin cláusula' : formatoDinero(clausulaMonto)}</p>
        </div>
        <div>
          <p class="text-[11px] text-slate-400">Contrato</p>
          <p class="text-xs font-bold ${j.anios_contrato <= 1 && !esCatalogo ? 'text-amber-300' : 'text-slate-200'} mt-0.5">${esc(contratoLabel)}</p>
        </div>
        <div class="sm:text-right">
          <p class="text-[11px] text-slate-400">${esLibre ? 'Sueldo Pedido' : 'Salario/Fecha'}</p>
          <p class="font-mono text-sm font-bold ${esLibre || malPago ? 'text-amber-300' : 'text-emerald-400'}">${formatoDinero(esLibre ? salarioPedidoLibre : j.salario)}</p>
        </div>
      </div>

      ${
        prestActivo
          ? (() => {
              const cedNom = prestActivo.es_catalogo
                ? catalogoClubPorCodigo(prestActivo.cat_club_codigo)?.nombre || 'Club Exterior'
                : state.clubes.find((c) => c.id === prestActivo.club_cedente_id)?.nombre || 'Club Cedente';
              const recNom = state.clubes.find((c) => c.id === prestActivo.club_receptor_id)?.nombre || 'Club Receptor';
              return `<div class="p-3 rounded-xl bg-sky-950/30 border border-sky-500/30 text-xs text-sky-100 space-y-1 tabular-nums">
                <p><strong>Préstamo Activo (1 Temp.):</strong> cedido por <strong>${esc(cedNom)}</strong> a <strong>${esc(recNom)}</strong>.</p>
                <p class="text-slate-300">Reparto de sueldo: <strong>${prestActivo.pct_sueldo_receptor}%</strong> receptor · ${
                  prestActivo.opcion_compra_monto > 0
                    ? `Opción de compra: <strong class="text-emerald-300">${formatoDinero(prestActivo.opcion_compra_monto)}</strong>`
                    : 'Sin opción de compra'
                }</p>
              </div>`;
            })()
          : ''
      }

      ${
        copropActiva
          ? (() => {
              const fedNom = state.clubes.find((c) => c.id === copropActiva.club_federativo_id)?.nombre || 'Club';
              const socNom = state.clubes.find((c) => c.id === copropActiva.socio_id)?.nombre || 'Socio';
              return `<div class="p-3 rounded-xl bg-amber-950/25 border border-amber-500/30 text-xs text-amber-100 space-y-1 tabular-nums">
                <p><strong>Copropiedad Vigente:</strong> ${esc(fedNom)} <strong>${copropActiva.pct_federativo}%</strong> (federativo) · ${esc(socNom)} <strong>${copropActiva.pct_socio}%</strong>.</p>
              </div>`;
            })()
          : ''
      }

      ${
        precontratoExistente
          ? `<div class="p-2.5 rounded-xl bg-sky-950/30 border border-sky-500/30 text-[11px] text-sky-200">
              Ya firmó pre-contrato para llegar libre a <strong>${esc(
                state.clubes.find((c) => c.id === precontratoExistente.club_destino_id)?.nombre || 'otro club'
              )}</strong> la próxima temporada.
            </div>`
          : !repClausulaEval.aceptado
          ? `<div class="p-3 rounded-xl bg-rose-950/35 border border-rose-500/35 text-xs text-rose-200">
              ${esc(repClausulaEval.motivo)}
            </div>`
          : esRivalConClub && !tieneCajaClausula
          ? `<div class="p-2.5 rounded-xl bg-panel/70 border border-white/10 text-[11px] text-slate-300 tabular-nums">
              Cláusula de salida: <strong class="text-amber-300">${formatoDinero(clausulaMonto)}</strong> (tu disponible: ${formatoDinero(disponibleMiClub)} · Caja ${formatoDinero(miClub?.presupuesto || 0)}).
            </div>`
          : origenMin11
          ? `<div class="p-2.5 rounded-xl bg-rose-950/30 border border-rose-500/30 text-[11px] text-rose-200">
              ${esc(clubDueno.nombre)} está en el mínimo de 11 futbolistas y no puede liberar jugadores.
            </div>`
          : ''
      }

      <!-- Acciones según pertenencia -->
      <div class="flex flex-col sm:flex-row flex-wrap gap-2 pt-1">
        ${
          esMio
            ? `
              <button id="btn-ficha-continuidad" class="flex-1 min-h-[44px] px-3 rounded-xl ${
                j.pedir_continuidad || obtenerContinuidadClubSet(miClub).has(j.id)
                  ? 'bg-sky-600/25 hover:bg-sky-600/35 border border-sky-400/50 text-sky-200'
                  : 'bg-panel hover:bg-slate-700 border border-white/10 text-slate-200'
              } text-xs font-semibold">
                ${
                  j.pedir_continuidad || obtenerContinuidadClubSet(miClub).has(j.id)
                    ? 'Continuidad Pedida (Activa)'
                    : 'Pedir Continuidad al DT'
                }
              </button>
              ${
                prestActivo && prestActivo.club_receptor_id === miClub.id
                  ? prestActivo.opcion_compra_monto > 0
                    ? `<button id="btn-ficha-opcion-compra" ${disponibleMiClub >= prestActivo.opcion_compra_monto ? '' : 'disabled'} class="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold tabular-nums">
                        Ejecutar Opción (${formatoDinero(prestActivo.opcion_compra_monto)})
                      </button>`
                    : `<span class="flex-1 min-h-[44px] px-3 rounded-xl bg-sky-950/30 border border-sky-500/25 text-sky-200 text-xs flex items-center justify-center">A préstamo (sin opción)</span>`
                  : !esPrestamoRecibido
                  ? `<button id="btn-ficha-renovar-modal" class="flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                      Renovar / Cláusula
                    </button>
                    <button id="btn-ficha-vender" class="flex-1 min-h-[44px] px-3 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-rose-200 text-xs font-semibold">
                      Escuchar Ofertas / Vender
                    </button>
                    <button id="btn-ficha-ceder-prestamo" class="flex-1 min-h-[44px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-sky-500/35 text-sky-200 text-xs font-semibold">
                      Ceder a Préstamo
                    </button>
                    ${
                      !copropActiva
                        ? `<button id="btn-ficha-copropiedad" class="flex-1 min-h-[44px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-200 text-xs font-semibold">
                            Vender % Copropiedad
                          </button>`
                        : copropActiva.club_federativo_id === miClub.id
                        ? `<button id="btn-ficha-copropiedad" class="flex-1 min-h-[44px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-200 text-xs font-semibold">
                            Recomprar ${copropActiva.pct_socio}% Socio
                          </button>`
                        : ''
                    }`
                  : `<span class="flex-1 min-h-[44px] px-3 rounded-xl bg-sky-950/30 border border-sky-500/25 text-sky-200 text-xs flex items-center justify-center">Cedido por convenio filial</span>`
              }
              ${
                tieneFilialPropio && !esPrestamoRecibido && !prestActivo && j.edad <= 22
                  ? `<button id="btn-ficha-filial" class="w-full min-h-[44px] px-3 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-xs font-semibold">
                      ${esCedidoFilial ? 'Repescar del Club Filial' : 'Enviar Juvenil al Club Filial (+1500\' virt.)'}
                    </button>`
                  : ''
              }
            `
            : esLibre
            ? `<button id="btn-ficha-fichar-libre" ${repEval.aceptado ? '' : 'disabled'} class="w-full min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold">
                ${repEval.aceptado ? 'Hacer Oferta Libre ($0) · Mejor Postor' : 'Reputación Insuficiente'}
              </button>`
            : `<button id="btn-ficha-ofertar-unificado" ${repEval.aceptado && !prestActivo ? '' : 'disabled'} class="flex-1 min-h-[44px] px-4 rounded-xl bg-panel hover:bg-slate-700 disabled:opacity-40 border border-emerald-500/40 text-emerald-300 text-xs font-semibold">
                ${prestActivo ? 'En Préstamo Activo' : repEval.aceptado ? 'Hacer Oferta (Negociable)' : 'Oferta Bloqueada (Rep.)'}
              </button>
              <button id="btn-ficha-pagar-clausula" ${puedePagarClausula ? '' : 'disabled'} class="flex-1 min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-bold tabular-nums">
                Pagar Cláusula (${formatoDinero(clausulaMonto)})
              </button>
              ${
                !origenEsPrestamo && !prestActivo
                  ? `<button id="btn-ficha-pedir-prestamo" ${repEval.aceptado ? '' : 'disabled'} class="flex-1 min-h-[44px] px-3 rounded-xl bg-panel hover:bg-slate-700 disabled:opacity-40 border border-sky-500/35 text-sky-200 text-xs font-semibold">
                      Pedir Préstamo (1 Temp.)
                    </button>`
                  : ''
              }
              ${
                !esCatalogo && !origenEsPrestamo && !prestActivo && (!copropActiva || copropActiva.socio_id === miClub?.id)
                  ? `<button id="btn-ficha-copropiedad-rival" class="flex-1 min-h-[44px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-200 text-xs font-semibold">
                      ${copropActiva?.socio_id === miClub?.id ? 'Comprar Resto del Pase (%)' : 'Ofertar Copropiedad (%)'}
                    </button>`
                  : ''
              }
              ${
                puedePrecontrato
                  ? `<button id="btn-ficha-precontrato" ${repEval.aceptado ? '' : 'disabled'} class="w-full min-h-[44px] px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-xs font-semibold">
                      Firmar Pre-contrato Gratis ($0 · Llega Temp. ${state.sala.temporada_actual + 1})
                    </button>`
                  : ''
              }`
        }
      </div>
    </div>
  `;

  abrirModal(html);
  document.getElementById('cerrar-modal-ficha').onclick = cerrarModal;

  const btnVerClub = document.getElementById('btn-ficha-ver-club');
  if (btnVerClub && visorClubDestino) {
    btnVerClub.onclick = () => abrirModalVisorClub(visorClubDestino, volverClubTab || 'info');
  }

  const btnRenombrarFicha = document.getElementById('btn-ficha-renombrar');
  const inpRenombrarFicha = document.getElementById('inp-ficha-renombrar');
  if (btnRenombrarFicha && inpRenombrarFicha) {
    const guardarNombreFicha = async () => {
      btnRenombrarFicha.disabled = true;
      await renombrarJugadorClub(j.id, inpRenombrarFicha.value);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
    btnRenombrarFicha.onclick = guardarNombreFicha;
    inpRenombrarFicha.onkeydown = async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        await guardarNombreFicha();
      }
    };
  }

  const selFichaRol = document.getElementById('sel-ficha-rol');
  if (selFichaRol) {
    selFichaRol.onchange = async () => {
      selFichaRol.disabled = true;
      await cambiarRolTacticoJugador(j.id, selFichaRol.value);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  }

  const btnFichaCapitan = document.getElementById('btn-ficha-capitan');
  if (btnFichaCapitan && !esCapitanFicha) {
    btnFichaCapitan.onclick = async () => {
      btnFichaCapitan.disabled = true;
      await designarCapitanClub(j.id);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  }

  const btnFichaCarpeta = document.getElementById('btn-ficha-carpeta');
  if (btnFichaCarpeta) {
    btnFichaCarpeta.onclick = async () => {
      btnFichaCarpeta.disabled = true;
      await toggleDeseadoCarpeta(
        {
          tipo: tipoCarpetaFicha,
          id: j.id,
          clubCodigo: esCatalogo ? catClub?.codigo || null : null,
          nombre: j.nombre,
          clubNombre: clubDueno?.nombre || 'Agente Libre',
          posicion: j.posicion,
          media: j.media,
          valor: valorEstimado,
          pais: clubDueno?.pais || 'Argentina',
        },
        { recargar: false }
      );
      if (state.tab === 'mercado') renderMercado();
      abrirModalFichaJugador(j, { catClub, esCatalogo, volverClubTab });
    };
  }

  const selFichaPers = document.getElementById('sel-ficha-personalidad');
  if (selFichaPers) {
    selFichaPers.onchange = async () => {
      selFichaPers.disabled = true;
      await cambiarPersonalidadJugador(j.id, selFichaPers.value);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  }

  document.querySelectorAll('.btn-entrenar-mental').forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      await entrenarMentalidadJugador(j.id, btn.dataset.entMental);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  });

  const btnAsignarMentor = document.getElementById('btn-ficha-asignar-mentor');
  const selFichaMentor = document.getElementById('sel-ficha-mentor');
  if (btnAsignarMentor && selFichaMentor) {
    btnAsignarMentor.onclick = async () => {
      btnAsignarMentor.disabled = true;
      await asignarMentoriaJuvenil(j.id, selFichaMentor.value);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  }

  document.querySelectorAll('.btn-quitar-virtud').forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      await quitarVirtudJugador(j.id, btn.dataset.quitarVirtud);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  });

  const selNuevaVirtud = document.getElementById('sel-ficha-nueva-virtud');
  const btnAgregarVirtud = document.getElementById('btn-agregar-virtud');
  const previewVirtud = document.getElementById('preview-ficha-virtud');
  if (selNuevaVirtud && btnAgregarVirtud) {
    selNuevaVirtud.onchange = () => {
      const vSel = VIRTUDES_CATALOGO[selNuevaVirtud.value];
      if (!vSel) return;
      btnAgregarVirtud.textContent = `Engarzar (${formatoDinero(vSel.costoEntreno)})`;
      if (previewVirtud) {
        previewVirtud.innerHTML = `<p class="text-emerald-300">+ ${esc(vSel.pro)}</p><p class="text-rose-300">- ${esc(vSel.contra)}</p>`;
      }
    };
    btnAgregarVirtud.onclick = async () => {
      btnAgregarVirtud.disabled = true;
      await entrenarEquiparVirtudJugador(j.id, selNuevaVirtud.value);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  }

  const btnCont = document.getElementById('btn-ficha-continuidad');
  if (btnCont) {
    btnCont.onclick = async () => {
      btnCont.disabled = true;
      await toggleContinuidadJugador(j.id);
      const jugAct = state.jugadores.find((x) => x.id === j.id);
      if (jugAct) abrirModalFichaJugador(jugAct);
    };
  }

  const btnOpcionCompra = document.getElementById('btn-ficha-opcion-compra');
  if (btnOpcionCompra && prestActivo) {
    btnOpcionCompra.onclick = async () => {
      btnOpcionCompra.disabled = true;
      cerrarModal();
      await ejecutarOpcionCompraPrestamo(prestActivo.id);
    };
  }

  const btnRenovarModal = document.getElementById('btn-ficha-renovar-modal');
  if (btnRenovarModal) {
    btnRenovarModal.onclick = () => abrirModalRenovarJugador(j.id, { recargar: true });
  }

  const btnVender = document.getElementById('btn-ficha-vender');
  if (btnVender) {
    btnVender.onclick = () => {
      cerrarModal();
      venderJugador(j.id);
    };
  }

  const btnCederPrest = document.getElementById('btn-ficha-ceder-prestamo');
  if (btnCederPrest) {
    btnCederPrest.onclick = () => {
      cerrarModal();
      abrirModalPrestamoJugador(j.id, { modo: 'CEDER' });
    };
  }

  const btnCopropMia = document.getElementById('btn-ficha-copropiedad');
  if (btnCopropMia) {
    btnCopropMia.onclick = () => {
      cerrarModal();
      abrirModalCopropiedadJugador(j.id, {
        modo: copropActiva?.club_federativo_id === miClub.id ? 'COMPRAR_PCT' : 'VENDER_PCT',
      });
    };
  }

  const btnFilial = document.getElementById('btn-ficha-filial');
  if (btnFilial) {
    btnFilial.onclick = async () => {
      btnFilial.disabled = true;
      cerrarModal();
      if (esCedidoFilial) await rescatarJugadorDeFilial(j.id);
      else await enviarJugadorAFilial(j.id);
    };
  }

  const btnFicharLibre = document.getElementById('btn-ficha-fichar-libre');
  if (btnFicharLibre) {
    btnFicharLibre.onclick = () => {
      cerrarModal();
      abrirModalCompraJugador(j.id);
    };
  }

  const btnOfertarUnif = document.getElementById('btn-ficha-ofertar-unificado');
  if (btnOfertarUnif) {
    btnOfertarUnif.onclick = () => {
      cerrarModal();
      if (esCatalogo && catClub) {
        abrirModalNegociarCatalogoJugador(j.id, catClub.codigo);
      } else {
        abrirModalOfertarJugador(j.id);
      }
    };
  }

  const btnPagarClausula = document.getElementById('btn-ficha-pagar-clausula');
  if (btnPagarClausula) {
    btnPagarClausula.onclick = async () => {
      btnPagarClausula.disabled = true;
      btnPagarClausula.textContent = 'Ejecutando cláusula...';
      await ejecutarPagoClausula(j, { catClub, esCatalogo });
    };
  }

  const btnPedirPrest = document.getElementById('btn-ficha-pedir-prestamo');
  if (btnPedirPrest) {
    btnPedirPrest.onclick = () => {
      cerrarModal();
      abrirModalPrestamoJugador(j, { catClub, esCatalogo, modo: 'PEDIR' });
    };
  }

  const btnCopRival = document.getElementById('btn-ficha-copropiedad-rival');
  if (btnCopRival) {
    btnCopRival.onclick = () => {
      cerrarModal();
      abrirModalCopropiedadJugador(j.id, { modo: 'COMPRAR_PCT' });
    };
  }

  const btnPrecontrato = document.getElementById('btn-ficha-precontrato');
  if (btnPrecontrato) {
    btnPrecontrato.onclick = () => {
      cerrarModal();
      abrirModalPrecontrato(j.id);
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

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
        </div>
        <div>
          <label for="sel-pers-promesa" class="block text-xs font-semibold text-slate-300 mb-1.5">
            Personalidad del Juvenil
          </label>
          <select id="sel-pers-promesa" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
            ${renderOptionsPersonalidad(promesa.personalidad || asignarPersonalidadDefecto(promesa))}
          </select>
        </div>
        <p class="sm:col-span-2 text-[11px] text-slate-400">Firma por 4 temporadas con salario juvenil accesible.</p>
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
    const nuevaPers = document.getElementById('sel-pers-promesa')?.value || asignarPersonalidadDefecto(promesa);
    const dorsalesUsados = new Set(state.jugadores.filter((p) => p.club_id === club.id).map((p) => p.dorsal));
    let dorsalLibre = 24;
    while (dorsalesUsados.has(dorsalLibre)) dorsalLibre++;

    const nuevoIdProm = uuid();
    const nuevoJugador = {
      id: nuevoIdProm,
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
      personalidad: PERSONALIDADES[nuevaPers] ? nuevaPers : asignarPersonalidadDefecto({ id: nuevoIdProm, edad: promesa.edad }),
      max_ranuras_virtud: calcularMaxRanurasVirtud({ id: nuevoIdProm, media: promesa.media, potencial: promesa.potencial }),
      virtudes: [],
      clausula_rescision: calcularClausulaDefecto(calcularValorJugador(promesa.media, promesa.edad), promesa.media),
    };

    const nuevoEstCfg = {
      ...estCfg,
      juveniles: {
        ...juvCfg,
        promesas: juvCfg.promesas.filter((p) => p.id !== promesa.id),
      },
    };
    const dirProm = obtenerDirectivaPresidente(club);

    await db.insertar('jugadores', nuevoJugador);
    await db.actualizarPorId('clubes', club.id, {
      presupuesto: club.presupuesto - costo,
      estadio_config: nuevoEstCfg,
      directiva_presidente: {
        ...dirProm,
        personalidades_jugadores: { ...(dirProm.personalidades_jugadores || {}), [nuevoIdProm]: nuevoJugador.personalidad },
      },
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
    .filter((j) => j.club_id === club.id && !j.retirado && !esJugadorCedidoAFilial(j.id, club))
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
  if (state.tab === 'tactica') {
    state.tab = 'plantilla';
    state.plantillaSubtab = 'tactica';
  } else if (state.tab === 'finanzas') {
    state.tab = 'club';
    state.clubSubtab = 'finanzas';
  }

  actualizarHeaderYNav();

  const vistas = ['lobby', 'resumen', 'plantilla', 'mercado', 'club', 'competiciones'];
  vistas.forEach((v) => document.getElementById(`view-${v}`)?.classList.add('hidden'));

  if (!state.sala || state.sala.fase_estado === 'LOBBY') {
    document.getElementById('view-lobby').classList.remove('hidden');
    if (!state.sala) renderLobbyInicial();
    else renderLobbySalaEspera();
    return;
  }

  if (!vistas.includes(state.tab) || state.tab === 'lobby') {
    state.tab = 'resumen';
  }

  document.getElementById(`view-${state.tab}`)?.classList.remove('hidden');
  if (state.tab === 'resumen') renderResumen();
  if (state.tab === 'plantilla') renderPlantilla();
  if (state.tab === 'mercado') renderMercado();
  if (state.tab === 'club') renderClub();
  if (state.tab === 'competiciones') renderCompeticiones();
}

function actualizarHeaderYNav() {
  const club = state.clubes.find((c) => c.id === state.miClubId);
  const btnPerfil = document.getElementById('btn-header-perfil');
  const crestEl = document.getElementById('header-crest');
  const titleEl = document.getElementById('header-title');
  const subEl = document.getElementById('header-subtitle');
  const enJuego = state.sala && state.sala.fase_estado !== 'LOBBY';

  if (!state.sala) {
    crestEl.innerHTML = `<span class="font-display font-bold text-emerald-400 text-sm">FC</span>`;
    titleEl.textContent = 'FutCel';
    subEl.textContent = USAR_SUPABASE ? 'Conectado a Supabase' : 'Modo Local · Fútbol Argentino 2026';
    if (btnPerfil) {
      btnPerfil.onclick = null;
      btnPerfil.classList.remove('cursor-pointer', 'hover:opacity-90');
    }
    crestEl.onclick = null;
    titleEl.onclick = null;
    crestEl.classList.remove('cursor-pointer', 'hover:border-emerald-500/40');
    titleEl.classList.remove('cursor-pointer', 'hover:text-emerald-300');
  } else if (state.sala.fase_estado === 'LOBBY') {
    crestEl.innerHTML = renderEscudoHTML(club, 'w-7 h-7');
    titleEl.textContent = state.sala.nombre;
    subEl.textContent = `Sala ${state.sala.codigo} · Esperando jugadores`;
    if (btnPerfil) {
      btnPerfil.onclick = null;
      btnPerfil.classList.remove('cursor-pointer', 'hover:opacity-90');
    }
    crestEl.onclick = null;
    titleEl.onclick = null;
    crestEl.classList.remove('cursor-pointer', 'hover:border-emerald-500/40');
    titleEl.classList.remove('cursor-pointer', 'hover:text-emerald-300');
  } else {
    crestEl.innerHTML = renderEscudoHTML(club, 'w-7 h-7');
    titleEl.textContent = club ? club.nombre : state.sala.nombre;
    subEl.textContent = `Sala ${state.sala.codigo} · Temp ${state.sala.temporada_actual} · Jor ${state.sala.jornada_actual}`;
    if (club?.id) {
      const abrirMiPerfil = () => abrirModalVisorClub(club.id, 'info');
      if (btnPerfil) {
        btnPerfil.onclick = abrirMiPerfil;
        btnPerfil.classList.add('cursor-pointer', 'hover:opacity-90');
      } else {
        crestEl.onclick = abrirMiPerfil;
        titleEl.onclick = abrirMiPerfil;
        crestEl.classList.add('cursor-pointer', 'hover:border-emerald-500/40');
        titleEl.classList.add('cursor-pointer', 'hover:text-emerald-300');
      }
    }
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
  root.innerHTML = `<div class="py-12 text-center text-sm text-slate-400">Cargando salas, partidas guardadas y base_datos.json...</div>`;

  let pack = null;
  let salas = [];
  let misPartidas = [];
  try {
    const [packRes, syncRes] = await Promise.all([cargarBaseDatosExterna(), db.cargarMisPartidasSincronizadas()]);
    pack = packRes;
    salas = syncRes.salas || [];
    misPartidas = syncRes.misPartidas || [];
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
              <label class="block text-xs font-medium text-slate-300 mb-1.5">Tu Nombre (Presidente)</label>
              <input id="inp-manager-nombre" type="text" required value="Presidente" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1.5">DT Inicial (2★ editable)</label>
              <input id="inp-dt-nombre" type="text" required value="DT Inicial" class="w-full min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white focus:outline-none focus:border-emerald-500" />
            </div>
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
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-2xl font-bold text-white">Mis Partidas Guardadas</h3>
            <div class="flex items-center gap-2 shrink-0">
              <span class="font-mono text-xs text-emerald-400 tabular-nums">${misPartidas.length} activa(s)</span>
              ${
                misPartidas.length > 0
                  ? `<button id="btn-limpiar-partidas" type="button" class="min-h-[36px] px-2.5 rounded-lg bg-panel hover:bg-rose-950/60 border border-white/10 hover:border-rose-500/35 text-[11px] font-semibold text-slate-300 hover:text-rose-200 transition-colors">
                      Limpiar todo
                    </button>`
                  : ''
              }
            </div>
          </div>
          ${
            misPartidas.length === 0
              ? `<p class="text-xs text-slate-400">Todavía no participas en ninguna liga activa. Crea una sala o únete por código.</p>`
              : `<div class="space-y-2.5">
                  ${misPartidas
                    .map(
                      (p) => `
                      <div class="p-3.5 rounded-xl bg-panel/75 border border-white/10 space-y-2.5">
                        <div class="flex items-start justify-between gap-2">
                          <div class="min-w-0">
                            <p class="text-sm font-semibold text-white truncate">
                              ${esc(p.nombre_sala)}${p.es_creador ? ' <span class="text-[11px] font-medium text-amber-300">· Creador</span>' : ''}
                            </p>
                            <p class="text-xs text-emerald-300 truncate">${esc(p.club_nombre)} · ${esc(p.manager_nombre || 'Presidente')}</p>
                            <p class="text-[11px] text-slate-400 font-mono tabular-nums">
                              ${esc(p.codigo)} · ${p.fase_estado === 'LOBBY' ? 'En Lobby' : `Temp ${p.temporada} · Jor ${p.jornada}`}
                            </p>
                          </div>
                        </div>
                        <div class="flex flex-wrap gap-2">
                          <button type="button" data-sala-id="${esc(p.sala_id)}" class="btn-abrir-sala flex-1 min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                            Entrar
                          </button>
                          <button type="button" data-salir-sala-id="${esc(p.sala_id)}" class="btn-salir-partida min-h-[44px] px-3 rounded-xl bg-canvas hover:bg-slate-800 border border-white/10 text-xs font-medium text-slate-200">
                            Salir (CPU)
                          </button>
                          ${
                            p.es_creador
                              ? `<button type="button" data-eliminar-sala-id="${esc(p.sala_id)}" class="btn-eliminar-partida min-h-[44px] px-3 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/35 text-xs font-semibold text-rose-200">
                                  Eliminar
                                </button>`
                              : ''
                          }
                        </div>
                      </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>

        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
          <div>
            <h3 class="font-display text-2xl font-bold text-white">Unirse por Código</h3>
            <p class="text-xs text-slate-400 mt-1">
              Si la liga ya está en curso, el sistema te asigna automáticamente el equipo CPU peor ubicado de Primera Nacional como Presidente y abre el Editor.
            </p>
          </div>
          <form id="form-unirse-codigo" class="flex gap-2">
            <input id="inp-buscar-codigo" type="text" placeholder="Ej. AFA-202" class="flex-1 min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm font-mono uppercase text-white focus:outline-none focus:border-emerald-500" />
            <button type="submit" class="min-h-[44px] px-4 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-sm font-semibold text-white">
              Entrar
            </button>
          </form>
        </div>

        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-xl font-bold text-white">Salas Recientes</h3>
            ${
              salas.length > 0
                ? `<button id="btn-limpiar-salas-recientes" type="button" class="min-h-[36px] px-2.5 rounded-lg bg-panel hover:bg-rose-950/60 border border-white/10 hover:border-rose-500/35 text-[11px] font-semibold text-slate-300 hover:text-rose-200 transition-colors">
                    Limpiar salas
                  </button>`
                : ''
            }
          </div>
          ${
            salas.length === 0
              ? `<p class="text-xs text-slate-400">No hay salas creadas todavía. Crea una para comenzar.</p>`
              : `<div class="space-y-2">
                  ${salas
                    .map(
                      (s) => `
                      <div class="flex items-center gap-1.5">
                        <button data-sala-id="${esc(s.id)}" class="btn-abrir-sala flex-1 min-w-0 min-h-[52px] px-3.5 py-2.5 rounded-xl bg-panel/70 hover:bg-panel border border-white/5 flex items-center justify-between gap-2 text-left transition-colors">
                          <div class="min-w-0">
                            <p class="text-sm font-semibold text-white truncate">${esc(s.nombre)}</p>
                            <p class="text-xs text-slate-400 font-mono tabular-nums truncate">${esc(s.codigo)} · ${s.fase_estado === 'LOBBY' ? 'En Lobby' : `Temp ${s.temporada_actual} · Jor ${s.jornada_actual}`}</p>
                          </div>
                          <span class="text-xs font-semibold text-emerald-400 shrink-0">Abrir →</span>
                        </button>
                        <button type="button" data-limpiar-sala-id="${esc(s.id)}" data-limpiar-sala-nombre="${esc(s.nombre)}" title="Limpiar esta sala" class="btn-limpiar-sala-reciente min-h-[52px] min-w-[44px] px-2.5 rounded-xl bg-panel/70 hover:bg-rose-950/60 border border-white/5 hover:border-rose-500/35 text-slate-400 hover:text-rose-200 text-sm font-semibold shrink-0 transition-colors">
                          ✕
                        </button>
                      </div>`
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
        nombreDt: document.getElementById('inp-dt-nombre').value,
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

  document.querySelectorAll('.btn-salir-partida').forEach((btn) => {
    btn.onclick = () => salirDeSala(btn.dataset.salirSalaId);
  });

  document.querySelectorAll('.btn-eliminar-partida').forEach((btn) => {
    btn.onclick = () => eliminarLigaGuardada(btn.dataset.eliminarSalaId);
  });

  document.querySelectorAll('.btn-limpiar-sala-reciente').forEach((btn) => {
    btn.onclick = () => limpiarSalaReciente(btn.dataset.limpiarSalaId, btn.dataset.limpiarSalaNombre);
  });

  const btnLimpiarPartidas = document.getElementById('btn-limpiar-partidas');
  if (btnLimpiarPartidas) {
    btnLimpiarPartidas.onclick = () => limpiarTodasLasSalasPrevias(salas);
  }
  const btnLimpiarSalasRec = document.getElementById('btn-limpiar-salas-recientes');
  if (btnLimpiarSalasRec) {
    btnLimpiarSalasRec.onclick = () => limpiarTodasLasSalasPrevias(salas);
  }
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
  const soyCreador = state.sala?.config_competiciones?.creador_token === MANAGER_TOKEN;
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
            <div class="flex flex-wrap items-center gap-2">
              <button id="btn-copiar-codigo" class="min-h-[44px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-mono font-semibold text-emerald-300">
                Copiar: ${esc(state.sala.codigo)}
              </button>
              ${
                soyCreador
                  ? `<button id="btn-eliminar-lobby" type="button" class="min-h-[44px] px-3.5 rounded-xl bg-rose-950/60 hover:bg-rose-900/80 border border-rose-500/35 text-xs font-semibold text-rose-200">
                      Eliminar Sala
                    </button>`
                  : ''
              }
            </div>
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
                        <p class="text-xs text-slate-400 truncate">Presidente: ${esc(c.manager_nombre || 'Presidente')} · DT: ${esc(c.dt_nombre || c.entrenador?.nombre || 'DT Inicial')} (${c.dt_estrellas || c.entrenador?.estrellas || 2}★) · ${esc(c.estadio)} · ${formatoDinero(c.presupuesto)}</p>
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
              ${yaTengoClub ? 'Comparte el código con amigos o agrega otro club humano antes de iniciar la liga.' : 'Funda tu propio club estándar ($7.50M, Estadio Nv. 1, DT 2★ y 18 jugadores) para unirte.'}
            </p>
          </div>

          <form id="form-inscribir-lobby" class="space-y-3">
            <div>
              <label class="block text-xs font-medium text-slate-300 mb-1">Nombre del Club</label>
              <input id="lob-club-nombre" type="text" required placeholder="Ej. Club Atlético Norte" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Presidente</label>
                <input id="lob-manager" type="text" required value="Presidente ${humanos.length + 1}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">DT Inicial (2★)</label>
                <input id="lob-dt-nombre" type="text" required value="DT Inicial ${humanos.length + 1}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Estadio (Nv. 1)</label>
                <input id="lob-estadio" type="text" required value="Fortín ${humanos.length + 1}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
              </div>
              <div>
                <label class="block text-xs font-medium text-slate-300 mb-1">Apodo de la Hinchada</label>
                <input id="lob-hinchada" type="text" required value="Los Guerreros" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
              </div>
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

  const btnEliminarLobby = document.getElementById('btn-eliminar-lobby');
  if (btnEliminarLobby) {
    btnEliminarLobby.onclick = () => eliminarLigaGuardada(state.sala.id);
  }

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
      nombreDt: document.getElementById('lob-dt-nombre').value,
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
  const dirMiClub = miClub ? obtenerDirectivaPresidente(miClub) : null;
  const ventanaMkt = obtenerEstadoVentanaMercado();
  const traspasosPendMios = miClub
    ? obtenerTraspasosPendientesSala().filter((t) => t.club_destino_id === miClub.id)
    : [];
  const precontratosMios = miClub
    ? obtenerPrecontratosSala().filter((p) => p.club_destino_id === miClub.id)
    : [];
  const ultimosEventos = Array.isArray(state.sala?.config_competiciones?.ultimos_eventos)
    ? state.sala.config_competiciones.ultimos_eventos
    : [];
  const hitosMiPres = dirMiClub?.hitos_presidente || normalizarHitosObject(null);
  const porVencerMios = miClub
    ? state.jugadores
        .filter((j) => j.club_id === miClub.id && !j.retirado)
        .map(normalizarAtributosJugador)
        .filter((j) => j.anios_contrato <= 1)
    : [];
  const clubPorIdRes = new Map(state.clubes.map((c) => [c.id, c]));
  const proximoEsClasico = proximo
    ? esPartidoClasico(clubPorIdRes.get(proximo.local_id), clubPorIdRes.get(proximo.visitante_id))
    : false;
  const ofertasAtencion = miClub
    ? state.ofertas.filter((o) => {
        const esHumana =
          o.tipo_objetivo === 'HUMANO' ||
          (o.club_origen_id && clubPorIdRes.get(o.club_origen_id)?.es_humano);
        if (esHumana && (o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA')) {
          const involucrado = o.club_origen_id === miClub.id || o.club_ofertante_id === miClub.id;
          const ultimoEmisor = o.ultimo_emisor_club_id || o.club_ofertante_id;
          return involucrado && ultimoEmisor !== miClub.id;
        }
        return o.club_ofertante_id === miClub.id && o.estado === 'ACEPTADA';
      }).length
    : 0;

  const votacionesActivas = obtenerVotacionesPresidenciaSala().filter((v) => v.estado === 'ACTIVA');
  const vivoActivo = isTransmisionEnVivoActiva(state.sala);
  const tvCfg = state.sala?.config_competiciones?.transmision_vivo || null;
  const liveIdsSet = new Set(vivoActivo && Array.isArray(tvCfg?.partido_ids) ? tvCfg.partido_ids : []);
  const minVivo = vivoActivo ? obtenerMinutoEnVivo(state.sala) : 90;

  const humanosSala = state.clubes.filter((c) => c.es_humano);
  const listosCount = humanosSala.filter((c) => Boolean(c.listo_siguiente_jornada || obtenerDirectivaPresidente(c).modo_vacaciones)).length;
  const miListo = Boolean(miClub?.listo_siguiente_jornada);
  const miVacaciones = Boolean(dirMiClub?.modo_vacaciones);
  const soyCreadorSala =
    !state.sala?.config_competiciones?.creador_token ||
    state.sala.config_competiciones.creador_token === MANAGER_TOKEN ||
    humanosSala[0]?.id === miClub?.id;
  const horarioIso = state.sala?.config_competiciones?.horario_proxima_fecha || '';
  const horarioInputVal = (() => {
    if (!horarioIso) return '';
    const dt = new Date(horarioIso);
    if (Number.isNaN(dt.getTime())) return '';
    const off = dt.getTimezoneOffset() * 60000;
    return new Date(dt.getTime() - off).toISOString().slice(0, 16);
  })();
  const disponibleMiClub = miClub ? calcularPresupuestoDisponible(miClub) : 0;

  const cardVivoHtml = vivoActivo
    ? `<div class="p-4 rounded-2xl bg-rose-950/35 border border-rose-500/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-0.5">
          <div class="flex items-center gap-2">
            <span class="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold tracking-wider animate-pulse">EN VIVO</span>
            <span class="text-xs font-semibold text-rose-200 tabular-nums">Jornada ${tvCfg?.jornada || state.sala.jornada_actual} · <strong id="lbl-en-vivo-min">${minVivo}' / 90'</strong></span>
          </div>
          <h3 class="font-display text-xl font-bold text-white">Relato Minuto a Minuto en Simultáneo</h3>
          <p class="text-xs text-slate-300">Sigue todos los partidos en carrusel con goles, cambios del DT y tabla en vivo.</p>
        </div>
        <button id="btn-ver-vivo-resumen" type="button" class="min-h-[44px] px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold shrink-0">
          Ver Transmisión →
        </button>
      </div>`
    : '';

  const puedePretemporada = Boolean(
    miClub &&
      !finTemporada &&
      state.sala.jornada_actual === 1 &&
      jugadosCount === 0 &&
      dirMiClub &&
      dirMiClub.pretemporada_temp !== state.sala.temporada_actual
  );
  const preResTempActual =
    dirMiClub?.pretemporada_temp === state.sala.temporada_actual ? dirMiClub.pretemporada_resumen : null;

  const cardPretemporadaHtml = puedePretemporada
    ? `<div class="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-0.5">
          <p class="text-[11px] font-semibold text-emerald-300">Pretemporada · Previa a Fecha 1</p>
          <h3 class="font-display text-lg font-bold text-white">3 Invitaciones de Gira Disponibles</h3>
          <p class="text-xs text-slate-300">Según tu prestigio (Rep <strong class="text-white tabular-nums">${repMiClub}</strong>). Suma ingresos, forma física y reputación antes de debutar.</p>
        </div>
        <button id="btn-abrir-pretemporada" type="button" class="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shrink-0 transition-colors">
          Ver Invitaciones →
        </button>
      </div>`
    : preResTempActual
    ? `<div class="px-4 py-2.5 rounded-xl bg-panel/60 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span>Pretemporada T${state.sala.temporada_actual}: <strong class="text-white">${esc(preResTempActual.titulo)}</strong> (${preResTempActual.ganados}G-${preResTempActual.empatados}E-${preResTempActual.perdidos}P)</span>
        <span class="font-mono text-emerald-400 font-semibold tabular-nums">+${formatoDinero(preResTempActual.premioTotal)} · +${preResTempActual.formaBonus} Forma</span>
      </div>`
    : '';

  const infoFechaFifa = state.sala?.config_competiciones?.ultima_fecha_fifa;
  const miFifaClub =
    miClub &&
    infoFechaFifa &&
    infoFechaFifa.temporada === state.sala.temporada_actual &&
    Math.abs((state.sala.jornada_actual || 1) - infoFechaFifa.jornada) <= 1
      ? infoFechaFifa.porClub?.[miClub.id] || null
      : null;

  const cardFechaFifaHtml = miFifaClub
    ? `<div class="p-4 rounded-2xl bg-sky-950/30 border border-sky-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-0.5">
          <p class="text-[11px] font-semibold text-sky-300">Fecha FIFA · J${infoFechaFifa.jornada}</p>
          <h3 class="font-display text-lg font-bold text-white">${miFifaClub.jugadores.length} Convocado(s) a Selección</h3>
          <p class="text-xs text-slate-300">${esc(miFifaClub.jugadores.map((x) => x.nombre).join(', '))} sumaron cotización internacional.</p>
        </div>
        <span class="font-mono text-base font-bold text-emerald-400 tabular-nums shrink-0">+${formatoDinero(miFifaClub.totalPremio)}</span>
      </div>`
    : '';

  const ofertaDtPend = dirMiClub?.oferta_dt_pendiente || null;
  const cardOfertaDtHtml = ofertaDtPend
    ? `<div class="p-4 rounded-2xl bg-amber-950/35 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="space-y-0.5">
          <p class="text-[11px] font-semibold text-amber-300">Oferta Espontánea por tu DT</p>
          <h3 class="font-display text-lg font-bold text-white">${esc(ofertaDtPend.club_nombre)} (${esc(ofertaDtPend.pais)}) quiere a ${esc(ofertaDtPend.dt_nombre)}</h3>
          <p class="text-xs text-slate-300">${esc(ofertaDtPend.motivo)} · Compensación: <strong class="font-mono text-emerald-400 tabular-nums">+${formatoDinero(ofertaDtPend.compensacion)}</strong></p>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button id="btn-resumen-dt-aceptar" type="button" class="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">Aceptar</button>
          <button id="btn-resumen-dt-rechazar" type="button" class="min-h-[44px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold">Rechazar</button>
        </div>
      </div>`
    : '';

  const cardVotacionesHtml =
    cardFechaFifaHtml || cardOfertaDtHtml || votacionesActivas.length > 0
      ? `<div class="space-y-3">
          ${cardFechaFifaHtml}
          ${cardOfertaDtHtml}
          ${
            votacionesActivas.length > 0
              ? `<div class="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <h3 class="font-display text-xl font-bold text-amber-200">Votación de Cambio Presidencial</h3>
                    <span class="text-[11px] text-amber-300 font-semibold tabular-nums">${votacionesActivas.length} activa(s)</span>
                  </div>
                  <div class="space-y-2.5">
                    ${votacionesActivas
                      .map((v) => {
                        const elegibles = Array.isArray(v.elegibles) ? v.elegibles : [];
                        const mayoria = Math.floor(Math.max(1, elegibles.length) / 2) + 1;
                        const siCount = Object.values(v.votos || {}).filter((x) => x === 'SI').length;
                        const noCount = Object.values(v.votos || {}).filter((x) => x === 'NO').length;
                        const esSolicitante = v.solicitante_token === MANAGER_TOKEN;
                        const miVoto = (v.votos || {})[MANAGER_TOKEN];
                        return `
                          <div class="p-3.5 rounded-xl bg-surface/90 border border-white/10 space-y-2.5">
                            <div class="flex flex-wrap items-center justify-between gap-2">
                              <div class="min-w-0">
                                <p class="text-xs sm:text-sm font-semibold text-white">
                                  ${esc(v.solicitante_nombre)} pide pasar de <span class="text-slate-300">${esc(v.club_origen_nombre)}</span> a <span class="text-emerald-300">${esc(v.club_destino_nombre)}</span>
                                </p>
                                <p class="text-[11px] text-slate-400 tabular-nums mt-0.5">
                                  Votos: <strong class="text-emerald-300">${siCount} A favor</strong> · <strong class="text-rose-300">${noCount} En contra</strong> · Mayoría requerida: ${mayoria}/${Math.max(1, elegibles.length)}
                                </p>
                              </div>
                            </div>
                            ${
                              esSolicitante
                                ? `<div class="flex items-center justify-between gap-2">
                                    <span class="text-[11px] text-amber-200">Esperando la votación de los demás presidentes...</span>
                                    <button type="button" data-cancel-voto="${esc(v.id)}" class="btn-cancel-votacion min-h-[40px] px-3 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-xs font-semibold text-slate-300">
                                      Cancelar
                                    </button>
                                  </div>`
                                : miVoto
                                ? `<p class="text-xs font-semibold ${miVoto === 'SI' ? 'text-emerald-300' : 'text-rose-300'}">
                                    Ya emitiste tu voto: ${miVoto === 'SI' ? 'Aprobado' : 'Rechazado'}
                                  </p>`
                                : `<div class="grid grid-cols-2 gap-2">
                                    <button type="button" data-voto-id="${esc(v.id)}" data-voto-val="SI" class="btn-votar-pres min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">
                                      Aprobar Cambio
                                    </button>
                                    <button type="button" data-voto-id="${esc(v.id)}" data-voto-val="NO" class="btn-votar-pres min-h-[44px] rounded-xl bg-rose-950/70 hover:bg-rose-900 border border-rose-500/35 text-rose-200 text-xs font-bold">
                                      Rechazar
                                    </button>
                                  </div>`
                            }
                          </div>`;
                      })
                      .join('')}
                  </div>
                </div>`
              : ''
          }
        </div>`
      : '';

  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <section class="lg:col-span-7 space-y-4">
        ${cardVivoHtml}
        ${cardVotacionesHtml}
        ${cardPretemporadaHtml}
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              data-visor-club="${esc(miClub?.id || '')}"
              class="btn-visor-club flex items-center gap-4 text-left group rounded-xl p-1 -m-1 hover:bg-white/5 transition-colors"
            >
              <div class="w-14 h-14 rounded-xl bg-panel border border-white/10 group-hover:border-emerald-500/40 flex items-center justify-center shrink-0 p-1.5 transition-colors">
                ${renderEscudoHTML(miClub, 'w-full h-full')}
              </div>
              <div>
                <p class="text-[11px] font-semibold text-emerald-400">${esc(ligaMiClub)} · Rep ${repMiClub} · Estadio Nv. ${miClub?.estadio_nivel || 1} (${capEstadio.toLocaleString('es-AR')} esp.)</p>
                <h2 class="font-display text-2xl font-bold text-white group-hover:text-emerald-300 leading-tight transition-colors">${esc(miClub?.nombre || 'Sin club')}</h2>
                <p class="text-xs text-slate-400 mt-0.5">
                  Presidente: ${esc(miClub?.manager_nombre || 'Presidente')} · DT: ${esc(bal.entrenador?.nombre || 'DT Inicial')} (${bal.entrenador?.estrellas || 2}★) · Plan ${esc(PLANES_CAMBIOS_DT[bal.entrenador?.plan_cambios]?.nombre || 'Conservador')}
                </p>
              </div>
            </button>
            <div class="grid grid-cols-3 gap-3 sm:text-right border-t sm:border-t-0 border-white/10 pt-3 sm:pt-0">
              <div>
                <p class="text-[11px] text-slate-400">Caja / Disp.</p>
                <p class="font-mono text-sm font-bold ${(miClub?.presupuesto || 0) < 0 ? 'text-rose-400' : 'text-emerald-400'} tabular-nums">${formatoDinero(miClub?.presupuesto)}</p>
                <p class="font-mono text-[10px] ${disponibleMiClub < 0 ? 'text-rose-300' : 'text-slate-400'} tabular-nums">Disp. ${formatoDinero(disponibleMiClub)}</p>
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

          ${
            dirMiClub?.crisis_financiera
              ? `<div class="p-3 rounded-xl bg-rose-950/45 border border-rose-500/40 text-xs text-rose-200">
                  <strong>CRISIS FINANCIERA (${dirMiClub.fechas_negativo} fechas en rojo):</strong> tus figuras mejor pagas piden quedar libres a fin de temporada y entraron en venta de emergencia al 50% de su valor.
                </div>`
              : dirMiClub?.fechas_negativo > 0
              ? `<div class="p-3 rounded-xl bg-amber-950/35 border border-amber-500/35 text-xs text-amber-200">
                  <strong>Alerta Financiera (${dirMiClub.fechas_negativo}/3):</strong> si completas 3 fechas seguidas con caja negativa se declarará crisis financiera.
                </div>`
              : ''
          }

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

          <div class="p-3 rounded-xl bg-canvas/70 border border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span class="${ventanaMkt.abierta ? 'text-emerald-300' : 'text-amber-300'} font-medium">
              Mercado: ${esc(ventanaMkt.nombreVentana)}
            </span>
            <span class="text-slate-400 tabular-nums">
              ${
                ventanaMkt.abierta
                  ? 'Fichajes efectivos al instante'
                  : `Próxima ventana: ${esc(ventanaMkt.proximaVentana)}`
              }${traspasosPendMios.length > 0 ? ` · ${traspasosPendMios.length} en espera` : ''}${precontratosMios.length > 0 ? ` · ${precontratosMios.length} pre-contrato(s)` : ''}
            </span>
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
                    <p class="text-[11px] text-emerald-400 font-medium truncate">
                      ${esc(compNombre(proximo.competicion_id))} · ${esc(proximo.fase)}${proximoEsClasico ? ' · <span class="text-amber-300 font-bold">CLÁSICO</span>' : ''}
                    </p>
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

          ${
            !finTemporada
              ? `<div class="pt-3 border-t border-white/10 space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span class="font-semibold text-slate-300">
                      Asistencia de Sala: <strong class="text-emerald-400 tabular-nums">${listosCount}/${humanosSala.length} listos</strong>
                    </span>
                    ${
                      horarioIso
                        ? `<span class="font-mono text-amber-300 tabular-nums">Inicio pactado: <strong id="lbl-horario-restante">--:--:--</strong></span>`
                        : `<span class="text-slate-400">Sin horario fijo pactado</span>`
                    }
                  </div>
                  ${
                    humanosSala.length > 0
                      ? `<div class="flex flex-wrap gap-1.5">
                          ${humanosSala
                            .map((hc) => {
                              const hcVac = Boolean(obtenerDirectivaPresidente(hc).modo_vacaciones);
                              const hcOk = Boolean(hc.listo_siguiente_jornada || hcVac);
                              return `<span class="px-2 py-1 rounded-lg border text-[11px] font-medium ${
                                hcOk ? 'bg-emerald-950/40 border-emerald-500/35 text-emerald-300' : 'bg-panel/70 border-white/10 text-slate-400'
                              }">${esc(hc.nombre_corto || hc.nombre)} ${hcVac ? '· Auto' : hcOk ? '· Listo' : '· Esperando'}</span>`;
                            })
                            .join('')}
                        </div>`
                      : ''
                  }
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button id="btn-toggle-listo" type="button" class="min-h-[44px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                      miListo ? 'bg-emerald-600/25 border-emerald-400/50 text-emerald-200' : 'bg-panel hover:bg-slate-700 border-white/10 text-slate-200'
                    }">
                      ${miListo ? 'Listo para Fecha ✓' : 'Marcar Listo para Fecha'}
                    </button>
                    <button id="btn-toggle-vacaciones" type="button" class="min-h-[44px] px-3 rounded-xl border text-xs font-semibold transition-colors ${
                      miVacaciones ? 'bg-sky-600/25 border-sky-400/50 text-sky-200' : 'bg-panel hover:bg-slate-700 border-white/10 text-slate-300'
                    }">
                      ${miVacaciones ? 'Modo Vacaciones: ACTIVO' : 'Modo Automático / Vacaciones'}
                    </button>
                  </div>
                  ${
                    soyCreadorSala
                      ? `<div class="p-3 rounded-xl bg-canvas/80 border border-white/10 space-y-2">
                          <label for="inp-horario-fecha" class="block text-[11px] font-semibold text-slate-300">Horario Pactado Próxima Fecha (Creador)</label>
                          <div class="flex flex-col sm:flex-row gap-2">
                            <input id="inp-horario-fecha" type="datetime-local" value="${esc(horarioInputVal)}" class="flex-1 min-h-[42px] px-3 rounded-xl bg-surface border border-white/15 text-xs text-white" />
                            <button id="btn-guardar-horario" type="button" class="min-h-[42px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0">Pactar Hora</button>
                            ${
                              horarioIso
                                ? `<button id="btn-limpiar-horario" type="button" class="min-h-[42px] px-3 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-rose-200 text-xs font-semibold shrink-0">Quitar</button>`
                                : ''
                            }
                          </div>
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }
        </div>

        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-xl font-bold text-white">Últimos Resultados de tu Club</h3>
            <span class="text-[11px] text-slate-400">Toca un resultado para ver crónica y cambios</span>
          </div>
          ${
            recientesMios.length === 0
              ? `<p class="text-xs text-slate-400">Aún no se han jugado partidos esta temporada.</p>`
              : `<div class="space-y-2">
                  ${recientesMios
                    .map((m) => {
                      const esEnVivoMatch = liveIdsSet.has(m.id);
                      const scoreVivo = esEnVivoMatch ? calcularMarcadorEnVivo(m, minVivo) : null;
                      const gL = esEnVivoMatch ? scoreVivo.gl : m.goles_local;
                      const gV = esEnVivoMatch ? scoreVivo.gv : m.goles_visitante;
                      return `
                      <div data-cronica-id="${esc(m.id)}" data-es-vivo="${esEnVivoMatch ? '1' : '0'}" role="button" tabindex="0" class="card-cronica-partido cursor-pointer px-3.5 py-2.5 rounded-xl ${esEnVivoMatch ? 'bg-rose-950/25 border-rose-500/40' : 'bg-panel/60 border-white/5'} hover:bg-panel border flex items-center justify-between gap-3 transition-colors">
                        <div class="min-w-0">
                          <p class="text-[11px] ${esEnVivoMatch ? 'text-rose-300 font-semibold' : 'text-slate-400'} truncate">${esEnVivoMatch ? `EN VIVO ${minVivo}' · ` : ''}${esc(compNombre(m.competicion_id))} · ${esc(m.fase)} · J${m.jornada}</p>
                          <p class="text-sm text-white truncate flex flex-wrap items-center gap-1">
                            <button type="button" data-visor-club="${esc(m.local_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(clubNombre(m.local_id))}</button>
                            <span class="text-slate-500">-</span>
                            <button type="button" data-visor-club="${esc(m.visitante_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left transition-colors">${esc(clubNombre(m.visitante_id))}</button>
                          </p>
                        </div>
                        <div class="text-right shrink-0 tabular-nums">
                          <div class="font-mono text-base font-bold ${esEnVivoMatch ? 'text-rose-300' : 'text-emerald-400'}">
                            ${gL} - ${gV}
                            ${!esEnVivoMatch && m.penales_local !== null ? `<span class="text-[11px] text-amber-400">(${m.penales_local}-${m.penales_visitante}p)</span>` : ''}
                          </div>
                          <p class="text-[10px] text-slate-400">${esEnVivoMatch ? 'Ver En Vivo →' : 'Crónica →'}</p>
                        </div>
                      </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
      </section>

      <section class="lg:col-span-5 space-y-4">
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-xl font-bold text-white">Hitos del Presidente</h3>
            ${
              miClub?.id
                ? `<button type="button" data-visor-club="${esc(miClub.id)}" class="btn-visor-club text-xs font-semibold text-emerald-400 hover:text-emerald-300">Perfil Completo →</button>`
                : ''
            }
          </div>
          <div class="grid grid-cols-3 gap-2 tabular-nums">
            <div class="p-2.5 rounded-xl bg-panel/60 border border-white/5 text-center">
              <p class="text-[10px] text-slate-400">Títulos</p>
              <p class="font-mono text-base font-bold text-amber-300">${hitosMiPres.titulos.length}</p>
            </div>
            <div class="p-2.5 rounded-xl bg-panel/60 border border-white/5 text-center">
              <p class="text-[10px] text-slate-400">Ascensos</p>
              <p class="font-mono text-base font-bold text-emerald-400">${hitosMiPres.ascensos.length}</p>
            </div>
            <div class="p-2.5 rounded-xl bg-panel/60 border border-white/5 text-center">
              <p class="text-[10px] text-slate-400">Logros</p>
              <p class="font-mono text-base font-bold text-sky-300">${hitosMiPres.logros.length}</p>
            </div>
          </div>
          <p class="text-[11px] text-slate-400 tabular-nums">
            ${
              hitosMiPres.venta_record
                ? `Venta récord: <strong class="text-white">${esc(hitosMiPres.venta_record.jugador)}</strong> (${formatoDinero(hitosMiPres.venta_record.monto)})`
                : 'Sin ventas récord registradas aún.'
            }
          </p>
        </div>

        ${
          ultimosEventos.length > 0
            ? `<div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-2.5">
                <h3 class="font-display text-xl font-bold text-white">Boletín de Eventos</h3>
                <div class="space-y-1.5">
                  ${ultimosEventos
                    .slice(0, 4)
                    .map(
                      (ev) => `
                      <div class="px-3 py-2 rounded-xl bg-panel/60 border border-white/5 text-xs text-slate-300">
                        <strong class="text-emerald-400">${esc(ev.titulo || 'Evento')}</strong> · ${esc(ev.texto)}
                      </div>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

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
                      ${
                        camp
                          ? `<span role="button" tabindex="0" data-visor-club="${esc(c.campeon_club_id)}" class="btn-visor-club underline decoration-amber-400/50 underline-offset-2 hover:text-amber-200">🏆 ${esc(camp)}</span>`
                          : esMundialInactivo
                          ? 'En espera'
                          : 'Ver →'
                      }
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
                          .map((x) => {
                            const campObj = state.clubes.find(
                              (cl) => cl.nombre.trim().toLowerCase() === String(x.campeon || '').trim().toLowerCase()
                            );
                            return `<p class="text-slate-300">${esc(x.competicion)}: ${
                              campObj
                                ? `<button type="button" data-visor-club="${esc(campObj.id)}" class="btn-visor-club font-bold text-white hover:text-emerald-300 underline decoration-white/20 underline-offset-2">${esc(x.campeon)}</button>`
                                : `<strong class="text-white">${esc(x.campeon)}</strong>`
                            }</p>`;
                          })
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

  const btnAbrirPre = document.getElementById('btn-abrir-pretemporada');
  if (btnAbrirPre) btnAbrirPre.onclick = abrirModalPretemporada;

  const btnDtAceptarRes = document.getElementById('btn-resumen-dt-aceptar');
  if (btnDtAceptarRes) btnDtAceptarRes.onclick = () => responderOfertaDt(true);
  const btnDtRechazarRes = document.getElementById('btn-resumen-dt-rechazar');
  if (btnDtRechazarRes) btnDtRechazarRes.onclick = () => responderOfertaDt(false);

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
    state.tab = 'club';
    state.clubSubtab = 'finanzas';
    renderizarTodo();
  };
  document.getElementById('btn-cambiar-club').onclick = abrirModalSeleccionClub;

  const btnVerVivo = document.getElementById('btn-ver-vivo-resumen');
  if (btnVerVivo) btnVerVivo.onclick = () => abrirModalTransmisionEnVivo();

  const btnToggleListo = document.getElementById('btn-toggle-listo');
  if (btnToggleListo) btnToggleListo.onclick = async () => { btnToggleListo.disabled = true; await toggleListoJornada(); };

  const btnToggleVac = document.getElementById('btn-toggle-vacaciones');
  if (btnToggleVac) btnToggleVac.onclick = async () => { btnToggleVac.disabled = true; await toggleModoVacaciones(); };

  const btnSaveHor = document.getElementById('btn-guardar-horario');
  if (btnSaveHor) {
    btnSaveHor.onclick = async () => {
      btnSaveHor.disabled = true;
      await guardarHorarioProximaFecha(document.getElementById('inp-horario-fecha')?.value || '');
      if (document.getElementById('btn-guardar-horario')) document.getElementById('btn-guardar-horario').disabled = false;
    };
  }
  const btnClearHor = document.getElementById('btn-limpiar-horario');
  if (btnClearHor) {
    btnClearHor.onclick = async () => {
      btnClearHor.disabled = true;
      await guardarHorarioProximaFecha('');
    };
  }

  document.querySelectorAll('.btn-votar-pres').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      await votarCambioPresidencia(b.dataset.votoId, b.dataset.votoVal);
    };
  });
  document.querySelectorAll('.btn-cancel-votacion').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      await cancelarVotacionPresidencia(b.dataset.cancelVoto);
    };
  });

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
  document.querySelectorAll('.card-cronica-partido').forEach((card) => {
    const abrir = () => {
      if (card.dataset.esVivo === '1' && isTransmisionEnVivoActiva(state.sala)) {
        abrirModalTransmisionEnVivo();
      } else {
        abrirModalCronicaPartido(card.dataset.cronicaId);
      }
    };
    card.onclick = abrir;
    card.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrir();
      }
    };
  });
}

function abrirModalCronicaPartido(partidoId) {
  const m = state.partidos.find((p) => p.id === partidoId);
  if (!m) return;
  const loc = state.clubes.find((c) => c.id === m.local_id);
  const vis = state.clubes.find((c) => c.id === m.visitante_id);
  const comp = state.competiciones.find((c) => c.id === m.competicion_id);
  const cronicaRaw = Array.isArray(m.cronica) ? m.cronica : [];
  const valBlock = cronicaRaw.find((ev) => ev?.tipo === 'VALORACIONES' && Array.isArray(ev.datos));
  const mvp = valBlock?.datos?.slice().sort((a, b) => Number(b.nota || 0) - Number(a.nota || 0))[0] || null;
  const climaCronica = obtenerClimaPartido(m);
  const eventos = [
    { tipo: 'OCASION', min: 1, lado: 'L', sub: 'CLIMA' },
    ...cronicaRaw.filter((ev) => ev && ev.tipo !== 'VALORACIONES'),
  ].sort((a, b) => Number(a.min || 0) - Number(b.min || 0));

  const html = `
    <div class="space-y-4">
      <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <p class="text-[11px] font-semibold text-emerald-400">${esc(comp?.nombre || 'Partido')} · ${esc(m.fase)} · J${m.jornada} · ${climaCronica.icono} ${esc(climaCronica.nombre)}</p>
          <h3 class="font-display text-2xl font-bold text-white mt-0.5 tabular-nums flex flex-wrap items-center gap-1.5">
            <button type="button" data-visor-club="${esc(m.local_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left">${esc(loc?.nombre || 'Local')}</button>
            <span>${m.goles_local} - ${m.goles_visitante}</span>
            <button type="button" data-visor-club="${esc(m.visitante_id)}" class="btn-visor-club hover:text-emerald-300 underline decoration-white/20 underline-offset-2 text-left">${esc(vis?.nombre || 'Visitante')}</button>
          </h3>
          ${m.penales_local !== null ? `<p class="text-xs text-amber-300 font-mono">Penales: ${m.penales_local} - ${m.penales_visitante}</p>` : ''}
          ${mvp ? `<p class="text-xs text-sky-300 mt-1 tabular-nums">Figura del partido: <strong class="text-white">${esc(mvp.nombre)}</strong> (${esc(mvp.club_id === m.local_id ? loc?.nombre : vis?.nombre)} · Nota ${Number(mvp.nota).toFixed(1)})</p>` : ''}
        </div>
        <button id="cerrar-modal-cronica" class="min-h-[40px] min-w-[40px] rounded-xl bg-panel text-slate-300 shrink-0">✕</button>
      </div>

      ${
        eventos.length === 0
          ? `<p class="text-xs text-slate-400 py-4 text-center">Sin incidencias registradas en este encuentro.</p>`
          : `<div class="space-y-2 max-h-[58vh] overflow-y-auto pr-1">
              ${eventos
                .map((ev) => {
                  const rel = expandirRelatoEventoCliente(ev, m, loc, vis, climaCronica);
                  const borde =
                    ev.tipo === 'GOL'
                      ? 'bg-emerald-950/30 border-emerald-500/30'
                      : ev.tipo === 'CAMBIO'
                      ? 'bg-panel/60 border-sky-500/25'
                      : ev.tipo === 'TARJETA' && ev.tarjeta === 'ROJA'
                      ? 'bg-rose-950/30 border-rose-500/35'
                      : ev.tipo === 'TARJETA' || ev.sub === 'CAPITAN'
                      ? 'bg-amber-950/20 border-amber-500/25'
                      : ev.tipo === 'LESION'
                      ? 'bg-rose-950/25 border-rose-500/30'
                      : 'bg-panel/60 border-white/10';
                  const minCol =
                    ev.tipo === 'GOL'
                      ? 'text-emerald-400'
                      : ev.tipo === 'CAMBIO'
                      ? 'text-sky-400'
                      : ev.tipo === 'TARJETA' && ev.tarjeta === 'ROJA'
                      ? 'text-rose-400'
                      : ev.tipo === 'TARJETA' || ev.sub === 'CAPITAN'
                      ? 'text-amber-300'
                      : ev.tipo === 'LESION'
                      ? 'text-rose-400'
                      : 'text-slate-300';
                  return `
                    <div class="p-3 rounded-xl border ${borde} flex items-start gap-2.5 text-xs">
                      <span class="font-mono font-bold ${minCol} w-8 shrink-0 pt-0.5 tabular-nums">${ev.min}'</span>
                      <div class="min-w-0 flex-1">
                        <p class="text-white font-semibold leading-snug">${rel.titulo}</p>
                        <p class="text-[11px] text-slate-300 leading-relaxed mt-0.5">${rel.texto}</p>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
      }
    </div>
  `;
  abrirModal(html);
  document.getElementById('cerrar-modal-cronica').onclick = cerrarModal;
  document.querySelectorAll('.btn-visor-club').forEach((btn) => {
    btn.onclick = (e) => {
      e.stopPropagation();
      if (btn.dataset.visorClub) abrirModalVisorClub(btn.dataset.visorClub, 'info');
    };
  });
}

function abrirModalSeleccionClub() {
  const clubesHumanosYArg = state.clubes
    .filter((c) => c.pais === 'Argentina')
    .sort((a, b) => Number(b.es_humano) - Number(a.es_humano) || a.nombre.localeCompare(b.nombre));
  const enCurso = state.sala && state.sala.fase_estado !== 'LOBBY';
  const otrosHumanosCount = state.clubes.filter(
    (c) => c.es_humano && c.manager_token && c.manager_token !== MANAGER_TOKEN
  ).length;
  const miClubObj = state.clubes.find((c) => c.id === state.miClubId);
  const requiereVoto = enCurso && otrosHumanosCount >= 1 && miClubObj?.manager_token === MANAGER_TOKEN;

  const html = `
    <div class="space-y-4">
      <div class="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h3 class="font-display text-2xl font-bold text-white">Cambiar de Club</h3>
          <p class="text-[11px] text-slate-400">
            ${requiereVoto ? 'Con otros presidentes activos, el cambio pasa a votación por mayoría.' : 'Elige un club disponible para presidir.'}
          </p>
        </div>
        <button id="cerrar-modal-club" class="min-h-[44px] min-w-[44px] rounded-lg bg-panel text-slate-300">✕</button>
      </div>
      ${
        enCurso
          ? `<div class="flex flex-wrap gap-2">
              ${
                !miClubObj || miClubObj.manager_token !== MANAGER_TOKEN
                  ? `<button id="btn-unirse-peor-cpu" type="button" class="flex-1 min-h-[44px] px-4 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-200 text-xs font-semibold text-left">
                      Tomar el peor equipo CPU de 2ª División como Presidente →
                    </button>`
                  : `<button id="btn-salir-sala-modal" type="button" class="w-full min-h-[44px] px-4 rounded-xl bg-rose-950/50 hover:bg-rose-900/70 border border-rose-500/35 text-rose-200 text-xs font-semibold">
                      Salir de la Sala (Devolver club a la CPU)
                    </button>`
              }
            </div>`
          : ''
      }
      <div class="space-y-2 max-h-[56vh] overflow-y-auto pr-1">
        ${clubesHumanosYArg
          .map((c) => {
            const divNombre = state.competiciones.find((cp) => cp.id === c.liga_id)?.nombre || 'Argentina';
            const ocupadoOtro = c.es_humano && c.manager_token && c.manager_token !== MANAGER_TOKEN;
            const esActual = c.id === state.miClubId;
            return `
              <button data-club-id="${esc(c.id)}" ${ocupadoOtro ? 'disabled' : ''} class="btn-pick-club w-full min-h-[54px] p-3 rounded-xl bg-panel/70 hover:bg-panel disabled:opacity-50 border ${
                esActual ? 'border-emerald-500/50' : 'border-white/5'
              } flex items-center justify-between text-left">
                <div class="flex items-center gap-3 min-w-0">
                  ${renderEscudoHTML(c, 'w-8 h-8 shrink-0')}
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-white truncate">${esc(c.nombre)} ${c.es_humano ? '<span class="text-xs text-emerald-400">· Humano</span>' : ''}</p>
                    <p class="text-xs text-slate-400 truncate">${esc(divNombre)} · ${c.manager_nombre ? `Presidente: ${esc(c.manager_nombre)}` : 'CPU Disponible'}</p>
                  </div>
                </div>
                <span class="text-xs font-semibold shrink-0 ${esActual ? 'text-emerald-400' : ocupadoOtro ? 'text-slate-500' : 'text-amber-300'}">
                  ${esActual ? 'Actual' : ocupadoOtro ? 'Ocupado' : requiereVoto ? 'Pedir Voto' : 'Presidir'}
                </span>
              </button>`;
          })
          .join('')}
      </div>
    </div>
  `;
  abrirModal(html);
  document.getElementById('cerrar-modal-club').onclick = cerrarModal;
  const btnSalirModal = document.getElementById('btn-salir-sala-modal');
  if (btnSalirModal) {
    btnSalirModal.onclick = async () => {
      await salirDeSala(state.sala.id);
    };
  }
  const btnPeor = document.getElementById('btn-unirse-peor-cpu');
  if (btnPeor) {
    btnPeor.onclick = async () => {
      btnPeor.disabled = true;
      cerrarModal();
      const yaTiene = state.clubes.find((c) => c.manager_token === MANAGER_TOKEN);
      if (yaTiene) {
        state.miClubId = yaTiene.id;
        state.tab = 'club';
        state.clubSubtab = 'editor';
        renderizarTodo();
        toast(`Ya presides ${yaTiene.nombre}. Abriendo Editor.`);
      } else {
        await unirseEnCursoComoPresidente(state.sala.id, 'Presidente');
      }
    };
  }
  document.querySelectorAll('.btn-pick-club').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      await reclamarClub(b.dataset.clubId, miClubObj?.manager_nombre || 'Presidente');
      cerrarModal();
    };
  });
}

// ============================================================================
// PANTALLA DEDICADA DE TÁCTICA Y FORMACIONES
// ============================================================================
function renderTactica(targetSelector = '#plantel-tactica-host') {
  const root = document.querySelector(targetSelector) || document.getElementById('plantel-tactica-host') || document.getElementById('view-plantilla');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!root || !club) return;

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
  const continuidadSet = obtenerContinuidadClubSet(club);
  const dirPres = obtenerDirectivaPresidente(club);
  const planCambiosAct = PLANES_CAMBIOS_DT[dirPres.plan_cambios] ? dirPres.plan_cambios : 'CONSERVADOR';

  const capTacId = bal.liderazgoCapitan?.capitan?.id || null;

  const renderFilaTactica = (j, esTitular) => {
    const fArrow = indicadorFlechaEstado(j.forma, 'forma');
    const aArrow = indicadorFlechaEstado(j.animo, 'animo');
    const tieneCont = Boolean(j.pedir_continuidad || continuidadSet.has(j.id));
    const lesTac = obtenerLesionJugador(j.id);
    const compRolTac = evaluarCompatibilidadRolJugador(j, bal.estiloKey);
    const esCapTac = Boolean(j.es_capitan || (capTacId && j.id === capTacId));
    const rolColorTac =
      compRolTac.etiqueta === 'Óptimo'
        ? 'text-emerald-300'
        : compRolTac.etiqueta === 'Compatible'
        ? 'text-sky-300'
        : 'text-amber-300';
    return `
      <div class="flex items-center gap-1.5">
        <button data-tac-jug="${esc(j.id)}" class="btn-tac-swap flex-1 min-h-[46px] px-3 py-2 rounded-xl border ${
          j.id === selId ? 'bg-emerald-500/20 border-emerald-400' : esTitular ? 'bg-panel/70 border-white/5 hover:bg-panel' : 'bg-canvas/70 border-white/5 hover:bg-panel'
        } flex items-center justify-between text-left transition-colors min-w-0">
          <div class="min-w-0">
            <div class="flex items-center gap-2 min-w-0">
              <span class="font-mono text-xs font-bold w-8 shrink-0 ${esTitular ? 'text-emerald-400' : 'text-slate-400'}">${j.posicion}</span>
              ${esCapTac ? '<span title="Capitán" class="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-extrabold leading-none shrink-0">C</span>' : ''}
              <span class="text-sm font-medium ${esTitular ? 'text-white' : 'text-slate-200'} truncate">${esc(j.nombre)}</span>
              ${lesTac ? `<span class="text-[10px] font-semibold text-rose-400 shrink-0">· Lesión ${lesTac.fechas}f</span>` : ''}
              ${tieneCont ? `<span class="text-[10px] font-semibold text-amber-300 shrink-0">· Continuidad</span>` : ''}
            </div>
            <p class="text-[10px] ${rolColorTac} pl-10 truncate">${esc(compRolTac.rol.nombre)} · ${esc(compRolTac.etiqueta)}</p>
          </div>
          <div class="flex items-center gap-2.5 shrink-0 tabular-nums">
            <span title="Forma física: ${esc(fArrow.etiqueta)}" class="font-mono text-xs font-bold ${fArrow.color}">F${fArrow.simbolo}</span>
            <span title="Estado de ánimo: ${esc(aArrow.etiqueta)}" class="font-mono text-xs font-bold ${aArrow.color}">A${aArrow.simbolo}</span>
            <span class="font-mono text-sm font-bold ${esTitular ? 'text-white' : 'text-slate-300'} w-6 text-right">${j.media}</span>
          </div>
        </button>
        <button data-ficha-id="${esc(j.id)}" title="Editar rol, capitán, nombre o ver ficha" class="btn-abrir-ficha-tac min-w-[46px] min-h-[46px] px-2 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-[11px] font-semibold text-slate-300 hover:text-white shrink-0">
          Ficha
        </button>
      </div>`;
  };

  root.innerHTML = `
    <div class="space-y-4">
      <!-- Barra superior de Táctica -->
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
        <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-1">
            <div>
              <h2 class="font-display text-2xl font-bold text-white">Táctica y Formaciones · ${esc(club.nombre)}</h2>
              <p class="text-xs text-slate-400 tabular-nums">
                Perfil XI: Vel ${bal.avgVelocidad} · Alt ${bal.avgAltura} cm · Téc ${bal.avgTecnica} · Hinchada <strong class="${moralDesc.color}">${esc(moralDesc.etiqueta)} (${moralHinchada}%)</strong>
              </p>
              <p class="text-[11px] text-slate-300 tabular-nums mt-1">
                © Capitán: <strong class="text-amber-300">${esc(bal.liderazgoCapitan?.capitan?.nombre || 'Sin asignar')}</strong> (${esc(bal.liderazgoCapitan?.resumen || 'Sin capitán')}) · Roles afines: <strong class="text-emerald-300">${bal.rolesOptimosCount || 0}/11</strong>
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

        ${
          bal.armonia
            ? `<div class="p-3 rounded-xl bg-canvas/70 border border-white/10 space-y-1.5">
                <div class="flex flex-wrap items-center justify-between gap-2 text-xs tabular-nums">
                  <span class="font-semibold text-slate-200">
                    Armonía del Vestuario: <strong class="${bal.armonia.color}">${bal.armonia.score}/100 (${esc(bal.armonia.estado)})</strong>
                  </span>
                  <span class="font-mono text-[11px] ${bal.armonia.bonoRendimiento >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
                    Impacto partido: ${bal.armonia.bonoRendimiento >= 0 ? '+' : ''}${bal.armonia.bonoRendimiento.toFixed(2)} pts
                  </span>
                </div>
                <div class="h-1.5 rounded-full bg-panel overflow-hidden">
                  <div class="h-full ${bal.armonia.score >= 80 ? 'bg-emerald-500' : bal.armonia.score >= 60 ? 'bg-sky-400' : bal.armonia.score >= 45 ? 'bg-amber-400' : 'bg-rose-500'}" style="width: ${bal.armonia.score}%"></div>
                </div>
                ${
                  bal.armonia.factores?.length
                    ? `<p class="text-[11px] text-slate-400">${esc(bal.armonia.factores.join(' · '))}</p>`
                    : ''
                }
              </div>`
            : ''
        }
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
                <span class="font-mono text-[11px] font-semibold ${bal.bonoEstiloAtributo + bal.bonoRolesTotal >= 0 ? 'text-emerald-400' : 'text-amber-300'} tabular-nums">
                  Sinergia XI: ${bal.bonoEstiloAtributo >= 0 ? '+' : ''}${bal.bonoEstiloAtributo.toFixed(1)} · Roles: ${bal.bonoRolesTotal >= 0 ? '+' : ''}${bal.bonoRolesTotal.toFixed(1)}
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

            <div class="pt-3 border-t border-white/10 space-y-3">
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="min-w-0 flex-1">
                  <p class="text-[11px] text-slate-400">Director Técnico Actual <span class="text-amber-400 font-mono">${estrellasTexto(bal.entrenador.estrellas)}</span></p>
                  <div class="flex items-center gap-1.5 mt-1">
                    <input id="inp-dt-nombre-tac" type="text" maxlength="42" value="${esc(bal.entrenador.nombre)}" class="flex-1 min-w-0 min-h-[40px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500" />
                    <button id="btn-guardar-dt-nombre" type="button" class="min-h-[40px] px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-xs font-semibold text-emerald-300 shrink-0">
                      Renombrar DT
                    </button>
                  </div>
                  <p class="text-[11px] text-slate-400 tabular-nums mt-1">
                    Prefiere ${esc(ESTILOS_JUEGO[bal.entrenador.estilo_preferido]?.nombre || 'Equilibrado')} · Bono +${bal.bonoDtTotal.toFixed(1)} ${bal.afinidadDt > 0 ? '(Afinidad activa)' : ''}
                  </p>
                </div>
                <button id="btn-ir-mercado-dt" class="min-h-[40px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs font-semibold text-emerald-300 shrink-0 self-start sm:self-end">
                  Contratar Otro DT →
                </button>
              </div>

              <div class="pt-2 border-t border-white/10 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <h3 class="text-xs font-semibold text-slate-300">Plan de Cambios del DT (Min. 55’–80’)</h3>
                  <span class="text-[11px] text-amber-300 tabular-nums">${continuidadSet.size} c/ pedido de continuidad</span>
                </div>
                <div class="grid grid-cols-3 gap-2">
                  ${Object.values(PLANES_CAMBIOS_DT)
                    .map(
                      (pl) => `
                      <button type="button" data-plan-cambios="${esc(pl.clave)}" class="btn-plan-cambios min-h-[44px] px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                        planCambiosAct === pl.clave
                          ? 'bg-emerald-600 text-white font-bold'
                          : 'bg-panel text-slate-300 hover:text-white border border-white/10'
                      }">
                        ${esc(pl.nombre)}
                      </button>`
                    )
                    .join('')}
                </div>
                <p class="text-[11px] text-slate-400">${esc(PLANES_CAMBIOS_DT[planCambiosAct].resumen)}</p>
              </div>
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
                  const esCapNodo = Boolean(jugador && (jugador.es_capitan || (capTacId && jugador.id === capTacId)));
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
                        class="relative w-9 h-9 rounded-full border-2 flex items-center justify-center font-mono text-xs font-bold shadow-lg ${isSel ? 'ring-4 ring-emerald-400/60 scale-110' : ''} transition-transform"
                      >
                        ${jugador ? jugador.media : '--'}
                        ${esCapNodo ? '<span class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 text-slate-950 font-mono text-[9px] font-black flex items-center justify-center shadow">C</span>' : ''}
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
    state.plantillaSubtab = 'equipo';
    renderPlantilla();
  };

  const btnIrDt = document.getElementById('btn-ir-mercado-dt');
  if (btnIrDt) {
    btnIrDt.onclick = () => {
      state.tab = 'mercado';
      state.mercadoSubtab = 'entrenadores';
      renderizarTodo();
    };
  }

  const btnGuardarDtNombre = document.getElementById('btn-guardar-dt-nombre');
  const inpDtNombre = document.getElementById('inp-dt-nombre-tac');
  if (btnGuardarDtNombre && inpDtNombre) {
    btnGuardarDtNombre.onclick = async () => {
      btnGuardarDtNombre.disabled = true;
      await guardarNombreDtClub(inpDtNombre.value);
    };
    inpDtNombre.onkeydown = async (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        btnGuardarDtNombre.disabled = true;
        await guardarNombreDtClub(inpDtNombre.value);
      }
    };
  }

  document.querySelectorAll('.btn-plan-cambios').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      await cambiarPlanCambiosDt(b.dataset.planCambios);
    };
  });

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
  const locales = club.id
    ? state.jugadores
        .filter((j) => j.club_id === club.id && !j.retirado)
        .map((j) => ({ ...normalizarAtributosJugador(j), _esCatalogo: false }))
        .sort((a, b) => Number(b.titular) - Number(a.titular) || (ordenPos[a.posicion] || 9) - (ordenPos[b.posicion] || 9) || b.media - a.media)
    : [];

  if (locales.length > 0) {
    return { plantel: locales, catClub: null, esCatalogo: false };
  }

  const catClub = catalogoClubPorCodigo(club.codigo_externo);
  if (!catClub) return { plantel: [], catClub: null, esCatalogo: false };

  const { fichados, vendidos } = obtenerConfigSalaCatalogo();
  const propiosCat = (catClub.jugadores || []).filter((p) => !fichados.has(p.id));
  const llegadosCat = vendidos.filter((v) => v.club_codigo === catClub.codigo);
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
  const partidosClub = [];

  if (!clubId) {
    return { statsJug, resumenTemp, racha: [] };
  }

  for (const m of state.partidos) {
    if (!m.jugado) continue;
    const esLocal = m.local_id === clubId;
    const esVis = m.visitante_id === clubId;
    if (!esLocal && !esVis) continue;

    const gf = esLocal ? Number(m.goles_local || 0) : Number(m.goles_visitante || 0);
    const gc = esLocal ? Number(m.goles_visitante || 0) : Number(m.goles_local || 0);
    const rivalId = esLocal ? m.visitante_id : m.local_id;
    const rivalClub = state.clubes.find((c) => c.id === rivalId);
    const resLetra = gf > gc ? 'G' : gf === gc ? 'E' : 'P';

    partidosClub.push({
      id: m.id,
      temporada: Number(m.temporada || tempActual),
      jornada: Number(m.jornada || 0),
      res: resLetra,
      gf,
      gc,
      esLocal,
      rivalId,
      rivalNombre: rivalClub?.nombre || 'Rival',
      fase: m.fase || '',
    });

    const esTempActual = m.temporada === tempActual;
    if (esTempActual) {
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
        const esEventoGol = ev.tipo === 'GOL' || (!ev.tipo && ev.jugador);
        if (!esEventoGol) continue;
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

  partidosClub.sort((a, b) => a.temporada - b.temporada || a.jornada - b.jornada);
  const racha = partidosClub.slice(-5).reverse();

  return { statsJug, resumenTemp, racha };
}

function obtenerPalmaresClubVisor(club) {
  const titulos = [];
  const ascensos = [];
  const nombreNorm = String(club?.nombre || '').trim().toLowerCase();

  for (const c of state.competiciones) {
    if (club?.id && c.campeon_club_id === club.id) {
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

  const competicionesActuales = club?.id
    ? state.participantes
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
        .filter(Boolean)
    : [];

  return { titulos, ascensos, competicionesActuales };
}

async function abrirModalVisorClub(clubIdOrCodigo, tabInicial = 'info') {
  if (!clubIdOrCodigo) return;

  let club = state.clubes.find((c) => c.id === clubIdOrCodigo || c.codigo_externo === clubIdOrCodigo) || null;
  if (!state.catalogo?.clubes?.length && (!club || club.codigo_externo || club.pais !== 'Argentina')) {
    await cargarCatalogoMundial();
  }

  if (!club) {
    const catDirecto = catalogoClubPorCodigo(clubIdOrCodigo);
    if (!catDirecto) return;
    club = {
      id: null,
      codigo_externo: catDirecto.codigo,
      nombre: catDirecto.nombre,
      nombre_corto: catDirecto.nombre.slice(0, 3).toUpperCase(),
      pais: catDirecto.pais || 'Internacional',
      liga_ext: catDirecto.liga || `${catDirecto.pais} (${catDirecto.division === 'SEGUNDA' ? '2ª Div.' : '1ª Div.'})`,
      apodo_hinchada: catDirecto.apodo_hinchada || `Hinchada de ${catDirecto.nombre}`,
      estadio: catDirecto.estadio || `Estadio de ${catDirecto.nombre}`,
      estadio_nivel: catDirecto.reputacion >= 84 ? 4 : catDirecto.reputacion >= 74 ? 3 : 2,
      moral_hinchada: 65,
      reputacion: catDirecto.reputacion || 72,
      media_general: catDirecto.media_general || 72,
      colores: catDirecto.colores || ['#10b981', '#0f172a'],
      es_humano: false,
      manager_nombre: null,
      dt_nombre: catDirecto.entrenador?.nombre || `DT ${catDirecto.nombre}`,
      dt_estrellas: catDirecto.entrenador?.estrellas || 3,
      dt_estilo: catDirecto.entrenador?.estilo_preferido || 'EQUILIBRADO',
      dt_plan_cambios: 'CONSERVADOR',
      formacion: '4-4-2',
      estilo_juego: catDirecto.entrenador?.estilo_preferido || 'EQUILIBRADO',
      _soloCatalogo: true,
    };
  }

  const { plantel, catClub, esCatalogo } = obtenerPlantelCompletoClub(club);
  const { statsJug, resumenTemp, racha } = obtenerEstadisticasClubVisor(club.id);
  const { titulos, ascensos, competicionesActuales } = obtenerPalmaresClubVisor(club);

  const dt = normalizarEntrenadorClub(club);
  const capEstadio = club.pais === 'Argentina' || club.es_humano ? capacidadEstadioClub(club) : null;
  const moralHinchada = normalizarMoralHinchada(club);
  const moralDesc = describirMoralHinchada(moralHinchada);
  const bonoLocal = Number((((moralHinchada - 50) / 50) * 1.8).toFixed(1));
  const ligaNombre =
    state.competiciones.find((c) => c.id === club.liga_id)?.nombre ||
    club.liga_ext ||
    (club.pais !== 'Argentina' ? `Exterior · ${club.pais}` : 'Fútbol Argentino');
  const repClub = club._soloCatalogo ? Number(club.reputacion || 72) : calcularReputacionClub(club);
  const esMiClub = Boolean(club.id) && club.id === state.miClubId;
  const dirVisor = club._soloCatalogo ? null : obtenerDirectivaPresidente(club);
  const estCfgVisor = club._soloCatalogo ? { filial: null } : normalizarEstadioConfig(club);
  const hitosPres = dirVisor?.hitos_presidente || normalizarHitosObject(null);

  const mediaPlantel =
    plantel.length > 0
      ? Math.round(plantel.reduce((s, j) => s + j.media, 0) / plantel.length)
      : catClub?.media_general || club.media_general || 70;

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
  const sumaValorPlantel = plantel.reduce(
    (s, j) => s + Number(j.valor || calcularValorJugador(j.media, j.edad)),
    0
  );

  let tabActiva = ['info', 'estadisticas', 'plantel'].includes(tabInicial)
    ? tabInicial
    : tabInicial === 'palmares'
    ? 'estadisticas'
    : 'info';

  const renderContenidoVisor = () => {
    let cuerpoTab = '';

    if (tabActiva === 'info') {
      cuerpoTab = `
        <div class="space-y-4">
          ${
            dirVisor?.crisis_financiera
              ? `<div class="p-3 rounded-xl bg-rose-950/45 border border-rose-500/40 text-xs text-rose-200">
                  <strong>Club en Crisis Financiera (${dirVisor.fechas_negativo} fechas en rojo):</strong> sus figuras mejor pagas están en venta de emergencia al 50% de su valor y cláusula.
                </div>`
              : ''
          }
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-4 rounded-xl bg-panel/70 border border-white/10 space-y-1.5">
              <p class="text-[11px] font-semibold text-emerald-400">Conducción del Club</p>
              <p class="text-xs text-slate-300">
                Presidente: <strong class="text-white">${esc(club.manager_nombre || (club.es_humano ? 'Presidente' : 'Comisión Directiva CPU'))}</strong>
              </p>
              <p class="text-xs text-slate-300">
                Director Técnico: <strong class="text-white">${esc(dt.nombre)}</strong>
                <span class="font-mono text-amber-300 ml-1">${dt.estrellas}★</span>
              </p>
              <p class="text-[11px] text-slate-400">
                Estilo DT: ${esc(ESTILOS_JUEGO[dt.estilo_preferido]?.nombre || dt.estilo_preferido)} · Táctica: ${esc(club.tactica || club.formacion || '4-4-2')} (${esc(PLANES_CAMBIOS_DT[dt.plan_cambios]?.nombre || 'Conservador')})
              </p>
              ${
                estCfgVisor.filial
                  ? `<p class="text-[11px] text-sky-300">Convenio: ${estCfgVisor.filial.tipo === 'FILIAL_DE' ? 'Filial de' : 'Club filial:'} <strong>${esc(estCfgVisor.filial.partner_nombre)}</strong></p>`
                  : ''
              }
            </div>

            <div class="p-4 rounded-xl bg-panel/70 border border-white/10 space-y-1.5">
              <p class="text-[11px] font-semibold text-amber-300">Estadio y Reputación</p>
              <p class="text-sm font-bold text-white truncate">${esc(club.estadio || `Estadio de ${club.nombre}`)}</p>
              <p class="text-xs text-slate-300 tabular-nums">
                ${
                  capEstadio
                    ? `Nivel ${club.estadio_nivel || 1} · Capacidad ${capEstadio.toLocaleString('es-AR')} esp.`
                    : `Estadio Internacional · ${esc(club.pais || 'Exterior')}`
                }
              </p>
              <p class="text-xs text-slate-300 tabular-nums">
                Reputación: <strong class="text-emerald-400">${repClub}/100</strong>
                ${
                  club.pais === 'Argentina' || club.es_humano
                    ? ` · Presupuesto: <strong class="${(club.presupuesto || 0) < 0 ? 'text-rose-400' : 'text-white'}">${formatoDinero(club.presupuesto || 0)}</strong>`
                    : ''
                }
              </p>
            </div>
          </div>

          <div class="p-4 rounded-xl bg-panel/60 border border-white/10 space-y-2">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="text-slate-300 font-medium">
                Moral de la Hinchada (${esc(club.apodo_hinchada || 'La Hinchada')}): <strong class="${moralDesc.color}">${esc(moralDesc.etiqueta)}</strong>
              </span>
              <span class="font-mono font-bold text-white tabular-nums">
                ${moralHinchada}/100 <span class="${bonoLocal >= 0 ? 'text-emerald-400' : 'text-rose-400'}">(${bonoLocal >= 0 ? '+' : ''}${bonoLocal.toFixed(1)} local)</span>
              </span>
            </div>
            <div class="w-full h-2.5 rounded-full bg-canvas overflow-hidden">
              <div class="h-full ${moralDesc.barra} transition-all duration-300" style="width: ${moralHinchada}%"></div>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-2.5 tabular-nums">
            <div class="p-3 rounded-xl bg-canvas/60 border border-white/10">
              <p class="text-[11px] text-slate-400">Media General</p>
              <p class="font-mono text-base font-bold text-emerald-400 mt-0.5">${mediaPlantel}</p>
            </div>
            <div class="p-3 rounded-xl bg-canvas/60 border border-white/10">
              <p class="text-[11px] text-slate-400">Plantel</p>
              <p class="font-mono text-base font-bold text-white mt-0.5">${plantel.length} jug.</p>
            </div>
            <div class="p-3 rounded-xl bg-canvas/60 border border-white/10">
              <p class="text-[11px] text-slate-400">Valor Plantel</p>
              <p class="font-mono text-sm font-bold text-amber-300 mt-0.5 truncate">${formatoDinero(sumaValorPlantel)}</p>
            </div>
          </div>

          ${
            club.es_humano
              ? `<div class="p-4 rounded-xl bg-panel/50 border border-white/10 space-y-2.5">
                  <div class="flex items-center justify-between gap-2">
                    <h4 class="text-xs font-semibold text-amber-300">Historial Permanente del Presidente</h4>
                    <span class="font-mono text-[11px] text-slate-300 tabular-nums">${hitosPres.titulos.length} Tít. · ${hitosPres.ascensos.length} Asc. · ${hitosPres.logros.length} Logros</span>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs tabular-nums">
                    <div class="p-2.5 rounded-lg bg-canvas/70 border border-white/5">
                      <p class="text-[10px] text-slate-400">Venta Récord</p>
                      <p class="font-semibold text-emerald-300 truncate">${hitosPres.venta_record ? `${esc(hitosPres.venta_record.jugador)} (${formatoDinero(hitosPres.venta_record.monto)})` : 'Sin registros'}</p>
                    </div>
                    <div class="p-2.5 rounded-lg bg-canvas/70 border border-white/5">
                      <p class="text-[10px] text-slate-400">Fichaje Récord</p>
                      <p class="font-semibold text-amber-300 truncate">${hitosPres.compra_record ? `${esc(hitosPres.compra_record.jugador)} (${formatoDinero(hitosPres.compra_record.monto)})` : 'Sin registros'}</p>
                    </div>
                  </div>
                  ${
                    hitosPres.logros.length > 0
                      ? `<div class="flex flex-wrap gap-1.5 text-[11px] text-slate-300">
                          ${hitosPres.logros
                            .slice(0, 5)
                            .map((l) => `<span class="px-2 py-1 rounded-lg bg-canvas/80 border border-white/10">${esc(l.titulo)}</span>`)
                            .join('')}
                        </div>`
                      : ''
                  }
                </div>`
              : ''
          }

          <div class="p-4 rounded-xl bg-panel/50 border border-white/10 space-y-2">
            <h4 class="text-xs font-semibold text-slate-300">Participación en la Sala (Temp. ${state.sala?.temporada_actual || 1})</h4>
            ${
              competicionesActuales.length === 0
                ? `<p class="text-xs text-slate-400">${esCatalogo ? 'Club internacional del Mercado Global / copas continentales.' : 'Sin torneos activos registrados.'}</p>`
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
    } else if (tabActiva === 'estadisticas') {
      cuerpoTab = `
        <div class="space-y-4">
          <div class="p-4 rounded-xl bg-panel/70 border border-white/10 space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              <h4 class="text-xs font-semibold text-emerald-400">Racha Reciente (Últimos 5 partidos)</h4>
              <span class="font-mono text-xs text-slate-300 tabular-nums">Temp. ${state.sala?.temporada_actual || 1}: ${resumenTemp.pg}G-${resumenTemp.pe}E-${resumenTemp.pp}P (${resumenTemp.gf}:${resumenTemp.gc})</span>
            </div>
            ${
              racha.length === 0
                ? `<p class="text-xs text-slate-400">Aún no disputó partidos oficiales simulados en esta sala.</p>`
                : `<div class="flex items-center gap-2 flex-wrap">
                    ${racha
                      .map((r) => {
                        const cls =
                          r.res === 'G'
                            ? 'bg-emerald-600/30 border-emerald-500/50 text-emerald-300'
                            : r.res === 'E'
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                            : 'bg-rose-950/60 border-rose-500/40 text-rose-300';
                        return `<span class="px-2.5 py-1 rounded-lg border font-mono text-xs font-bold ${cls} tabular-nums">${r.res} ${r.gf}-${r.gc} vs ${esc(r.rivalNombre)}</span>`;
                      })
                      .join('')}
                  </div>`
            }
          </div>

          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 tabular-nums">
            <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
              <p class="text-[11px] text-slate-400">Partidos (Temp.)</p>
              <p class="font-mono text-sm font-bold text-white mt-0.5">${resumenTemp.pj} PJ</p>
            </div>
            <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
              <p class="text-[11px] text-slate-400">Goles a Favor</p>
              <p class="font-mono text-sm font-bold text-emerald-400 mt-0.5">${resumenTemp.gf} GF</p>
            </div>
            <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
              <p class="text-[11px] text-slate-400">Goles en Contra</p>
              <p class="font-mono text-sm font-bold text-rose-300 mt-0.5">${resumenTemp.gc} GC</p>
            </div>
            <div class="p-3 rounded-xl bg-panel/70 border border-white/5">
              <p class="text-[11px] text-slate-400">Asistencias Reg.</p>
              <p class="font-mono text-sm font-bold text-sky-300 mt-0.5">${totalAsisClub} Asist.</p>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div class="p-3.5 rounded-xl bg-panel/50 border border-white/10 space-y-2">
              <p class="text-xs font-semibold text-emerald-400">Figuras · Goleadores (${totalGolesClub} temp.)</p>
              ${
                topGoleadores.length === 0
                  ? `<p class="text-xs text-slate-400">Sin goles registrados en la sala.</p>`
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
              <p class="text-xs font-semibold text-sky-400">Figuras · Asistidores (${totalAsisClub} temp.)</p>
              ${
                topAsistidores.length === 0
                  ? `<p class="text-xs text-slate-400">Sin asistencias registradas en la sala.</p>`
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
          </div>

          <div class="p-4 rounded-xl bg-panel/50 border border-white/10 space-y-2.5">
            <div class="flex items-center justify-between">
              <h4 class="text-xs font-semibold text-amber-300">Palmarés en la Sala</h4>
              <span class="font-mono text-xs font-bold text-white tabular-nums">${titulos.length} título(s) · ${ascensos.length} ascenso(s)</span>
            </div>
            ${
              titulos.length === 0 && ascensos.length === 0
                ? `<p class="text-xs text-slate-400">Aún no suma títulos ni ascensos oficiales en esta sala.</p>`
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
        </div>
      `;
    } else {
      cuerpoTab = `
        <div class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <p class="text-xs text-slate-300">
              ${
                esMiClub
                  ? `Tu plantel (${plantel.length}) · Toca un futbolista para ver ficha o ajustar su cláusula.`
                  : `Plantel (${plantel.length}) · Toca cualquier jugador para elegir <strong class="text-emerald-300">Hacer Oferta</strong> o <strong class="text-amber-300">Pagar Cláusula</strong>.`
              }
            </p>
            ${esCatalogo ? `<span class="text-[11px] text-amber-300 font-medium">Catálogo Global</span>` : ''}
          </div>
          ${
            plantel.length === 0
              ? `<div class="p-6 rounded-xl bg-panel/50 text-center text-xs text-slate-400">No hay futbolistas registrados en este club.</div>`
              : `<div class="rounded-xl border border-white/10 overflow-hidden bg-canvas/50">
                  <div class="max-h-[48vh] overflow-y-auto divide-y divide-white/5">
                    ${plantel
                      .map((j) => {
                        const st = statPorNombre(j.nombre);
                        const crisisJ = !esCatalogo ? obtenerPrecioCrisisJugador(j, club) : { enCrisis: false };
                        const valorJ = crisisJ.enCrisis ? crisisJ.valor : j.valor || calcularValorJugador(j.media, j.edad);
                        const clausulaJ = crisisJ.enCrisis
                          ? crisisJ.clausula
                          : j.clausula_rescision || calcularClausulaDefecto(valorJ, j.media);
                        const enFilialJ = !esCatalogo && esJugadorCedidoAFilial(j.id, club);
                        const prestJ = !esCatalogo && esJugadorPrestamoRecibido(j, club);
                        return `
                          <button
                            type="button"
                            data-visor-jug-id="${esc(j.id)}"
                            class="btn-visor-jug w-full min-h-[54px] px-3 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-panel/80 transition-colors"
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
                                  ${enFilialJ ? '<span class="ml-1 text-[10px] text-amber-300 font-medium">Filial</span>' : ''}
                                  ${prestJ ? '<span class="ml-1 text-[10px] text-sky-300 font-medium">Cedido</span>' : ''}
                                  ${crisisJ.enCrisis ? '<span class="ml-1 text-[10px] text-rose-400 font-semibold">-50% Crisis</span>' : ''}
                                </p>
                                <p class="text-[11px] text-slate-400 tabular-nums truncate">
                                  ${j.edad} años · Val: <span class="${crisisJ.enCrisis ? 'text-rose-300 font-semibold' : 'text-slate-200'}">${formatoDinero(valorJ)}</span> · Cláusula: <strong class="text-amber-300">${prestJ ? 'Cesión' : formatoDinero(clausulaJ)}</strong>
                                </p>
                              </div>
                            </div>
                            <div class="flex items-center gap-2.5 shrink-0 tabular-nums">
                              ${
                                st.golesTemp > 0 || st.asistenciasTemp > 0
                                  ? `<div class="text-right text-[11px] hidden sm:block">
                                      <span class="font-mono font-semibold text-emerald-300">${st.golesTemp}G</span>
                                      <span class="text-slate-500">·</span>
                                      <span class="font-mono font-semibold text-sky-300">${st.asistenciasTemp}A</span>
                                    </div>`
                                  : ''
                              }
                              <span class="w-8 h-8 rounded-lg bg-panel border border-white/10 flex items-center justify-center font-mono text-xs font-bold text-white">${j.media}</span>
                            </div>
                          </button>`;
                      })
                      .join('')}
                  </div>
                </div>`
          }
        </div>
      `;
    }

    const html = `
      <div class="space-y-4">
        <div class="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-12 h-12 rounded-xl bg-panel border border-white/10 p-1.5 flex items-center justify-center shrink-0">
              ${renderEscudoHTML(club, 'w-full h-full')}
            </div>
            <div class="min-w-0">
              <p class="text-[11px] font-semibold text-emerald-400 truncate">
                ${esc(ligaNombre)} · Rep ${repClub}${club.es_humano ? ` · Pres: ${esc(club.manager_nombre || 'Presidente')}` : ' · CPU'}
              </p>
              <h3 class="font-display text-2xl font-bold text-white leading-tight truncate">${esc(club.nombre)}</h3>
              <p class="text-xs text-slate-400 truncate">${esc(club.apodo_hinchada || 'Hinchada')}${esMiClub ? ' · Tu Club' : ''}</p>
            </div>
          </div>
          <button id="cerrar-modal-visor" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel hover:bg-slate-700 text-slate-300 shrink-0">✕</button>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            <button
              type="button"
              data-visor-tab="info"
              class="btn-visor-tab min-h-[42px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                tabActiva === 'info' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white'
              }"
            >
              Info / Estadio
            </button>
            <button
              type="button"
              data-visor-tab="estadisticas"
              class="btn-visor-tab min-h-[42px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                tabActiva === 'estadisticas' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white'
              }"
            >
              Estadísticas
            </button>
            <button
              type="button"
              data-visor-tab="plantel"
              class="btn-visor-tab min-h-[42px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                tabActiva === 'plantel' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white'
              }"
            >
              Plantel (${plantel.length})
            </button>
          </div>
          ${
            club.es_humano && !esMiClub
              ? `<button id="btn-visor-negociar-chat" type="button" class="min-h-[42px] px-3.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold shrink-0">
                  Negociar en Chat
                </button>`
              : !club._soloCatalogo && !club.es_humano && club.pais === 'Argentina' && !esMiClub && state.sala?.fase_estado !== 'LOBBY'
              ? `<button id="btn-visor-solicitar-club" type="button" class="min-h-[42px] px-3.5 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-xs font-semibold shrink-0">
                  Solicitar Presidir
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
          volverClubTab: 'plantel',
        });
      };
    });

    const btnNegChat = document.getElementById('btn-visor-negociar-chat');
    if (btnNegChat) {
      btnNegChat.onclick = () => {
        state.chatTipo = 'NEGOCIACION';
        state.chatDraft = `@${club.nombre} `;
        abrirModalChatLiga(true);
      };
    }

    const btnSolClub = document.getElementById('btn-visor-solicitar-club');
    if (btnSolClub) {
      btnSolClub.onclick = async () => {
        btnSolClub.disabled = true;
        cerrarModal();
        const miClubObj = state.clubes.find((c) => c.id === state.miClubId);
        await reclamarClub(club.id, miClubObj?.manager_nombre || 'Presidente');
      };
    }
  };

  renderContenidoVisor();
}

// ============================================================================
// VISTA DE COMPETICIONES (LIGAS CON ZONAS + PLAYOFFS, COPAS NACIONALES E INT.)
// ============================================================================
function obtenerEstadisticasCompeticion(compId) {
  const tempActual = state.sala?.temporada_actual || 1;
  const partidosComp = state.partidos.filter(
    (p) => p.competicion_id === compId && p.temporada === tempActual && p.jugado
  );
  const jugMap = new Map();
  const jugPorId = new Map(state.jugadores.map((j) => [j.id, j]));

  const obtenerRow = (id, nombre, clubId, pos = null) => {
    const jugReal = id ? jugPorId.get(id) : null;
    const clave = id || `${clubId || ''}|${String(nombre || '').trim().toLowerCase()}`;
    if (!clave || !nombre) return null;
    if (!jugMap.has(clave)) {
      jugMap.set(clave, {
        id: jugReal?.id || id || null,
        nombre: jugReal?.nombre || nombre,
        club_id: jugReal?.club_id || clubId || null,
        pos: jugReal?.posicion || pos || 'MED',
        goles: 0,
        asistencias: 0,
        amarillas: 0,
        rojas: 0,
        sumaNotas: 0,
        notasCount: 0,
      });
    }
    return jugMap.get(clave);
  };

  for (const m of partidosComp) {
    if (!Array.isArray(m.cronica)) continue;
    for (const ev of m.cronica) {
      if (!ev) continue;
      if (ev.tipo === 'VALORACIONES' && Array.isArray(ev.datos)) {
        for (const d of ev.datos) {
          const r = obtenerRow(d.id, d.nombre, d.club_id, d.pos);
          if (r && Number(d.nota) > 0) {
            r.sumaNotas += Number(d.nota);
            r.notasCount += 1;
          }
        }
        continue;
      }

      const clubEvId = ev.lado === 'L' ? m.local_id : ev.lado === 'V' ? m.visitante_id : null;
      if (ev.tipo === 'TARJETA') {
        const r = obtenerRow(ev.jugador_id, ev.jugador, clubEvId);
        if (r) {
          if (ev.tarjeta === 'ROJA') r.rojas += 1;
          else r.amarillas += 1;
        }
        continue;
      }

      if (ev.tipo === 'GOL' || (!ev.tipo && ev.jugador)) {
        if (ev.jugador && ev.jugador !== 'Autogol') {
          const rG = obtenerRow(ev.jugador_id, ev.jugador, clubEvId);
          if (rG) rG.goles += 1;
        }
        if (ev.asistencia) {
          const rA = obtenerRow(ev.asistencia_id, ev.asistencia, clubEvId);
          if (rA) rA.asistencias += 1;
        }
      }
    }
  }

  return Array.from(jugMap.values()).map((r) => ({
    ...r,
    promedioNota: r.notasCount > 0 ? Math.round((r.sumaNotas / r.notasCount) * 100) / 100 : 0,
    tarjetasPuntos: r.amarillas + r.rojas * 3,
  }));
}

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
  const subTab = ['tabla', 'fixture', 'estadisticas'].includes(state.compSubTab) ? state.compSubTab : 'tabla';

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
  const partidosElim = partidosComp.filter((m) => ['DIECISEISAVOS', 'OCTAVOS', 'CUARTOS', 'SEMIFINAL', 'FINAL'].includes(m.fase));

  let cuerpoSubTab = '';

  if (subTab === 'tabla') {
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

    cuerpoSubTab = `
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
                      <div ${m.jugado ? `data-cronica-id="${esc(m.id)}" role="button" tabindex="0"` : ''} class="${m.jugado ? 'card-cronica-partido cursor-pointer hover:bg-panel' : ''} px-3.5 py-2.5 rounded-xl bg-panel/70 border ${esMio ? 'border-emerald-500/40' : 'border-white/5'} flex items-center justify-between gap-2 text-xs sm:text-sm transition-colors">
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
    `;
  } else if (subTab === 'fixture') {
    let filtrados = partidosComp.slice();
    if (state.compFiltroSoloMio && state.miClubId) {
      filtrados = filtrados.filter((m) => m.local_id === state.miClubId || m.visitante_id === state.miClubId);
    }
    const jornadasDisponibles = [...new Set(partidosComp.map((m) => m.jornada))].sort((a, b) => a - b);
    if (!state.compFiltroSoloMio && state.compJornadaFiltro !== 'TODAS' && jornadasDisponibles.length > 0) {
      const jSel =
        state.compJornadaFiltro === 'ACTUAL'
          ? jornadasDisponibles.find((j) => partidosComp.some((m) => m.jornada === j && !m.jugado)) || jornadasDisponibles[jornadasDisponibles.length - 1]
          : Number(state.compJornadaFiltro);
      if (jornadasDisponibles.includes(jSel)) {
        filtrados = filtrados.filter((m) => m.jornada === jSel);
      }
    }

    const jornadasEnVista = [...new Set(filtrados.map((m) => m.jornada))].sort((a, b) => a - b);

    cuerpoSubTab = `
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-xl font-bold text-white">Fixture Completo · ${esc(comp.nombre)}</h3>
            <p class="text-[11px] text-slate-400 tabular-nums">${partidosComp.filter((m) => m.jugado).length} / ${partidosComp.length} partidos jugados</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button id="btn-toggle-mio" class="min-h-[40px] px-3 rounded-xl text-xs font-medium ${
              state.compFiltroSoloMio ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 border border-white/10'
            }">
              Solo mi club
            </button>
            ${
              !state.compFiltroSoloMio && jornadasDisponibles.length > 0
                ? `<select id="sel-jornada-comp" class="min-h-[40px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
                    <option value="TODAS" ${state.compJornadaFiltro === 'TODAS' ? 'selected' : ''}>Todas las fechas</option>
                    <option value="ACTUAL" ${state.compJornadaFiltro === 'ACTUAL' ? 'selected' : ''}>Jornada Actual</option>
                    ${jornadasDisponibles.map((j) => `<option value="${j}" ${Number(state.compJornadaFiltro) === j ? 'selected' : ''}>Fecha ${j}</option>`).join('')}
                  </select>`
                : ''
            }
          </div>
        </div>

        ${
          filtrados.length === 0
            ? `<p class="text-xs text-slate-400 py-4 text-center">No hay encuentros programados con el filtro actual.</p>`
            : `<div class="space-y-4">
                ${jornadasEnVista
                  .map((jNum) => {
                    const listaJ = filtrados.filter((m) => m.jornada === jNum);
                    return `
                      <div class="space-y-2">
                        <div class="flex items-center justify-between border-b border-white/10 pb-1">
                          <span class="text-xs font-bold text-emerald-400 tabular-nums">Fecha ${jNum}</span>
                          <span class="text-[11px] text-slate-400 tabular-nums">${listaJ.length} partido(s)</span>
                        </div>
                        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          ${listaJ
                            .map((m) => {
                              const loc = clubPorId.get(m.local_id);
                              const vis = clubPorId.get(m.visitante_id);
                              const esMio = m.local_id === state.miClubId || m.visitante_id === state.miClubId;
                              return `
                                <div ${m.jugado ? `data-cronica-id="${esc(m.id)}" role="button" tabindex="0"` : ''} class="${m.jugado ? 'card-cronica-partido cursor-pointer hover:bg-panel' : ''} px-3.5 py-2.5 rounded-xl bg-panel/70 border ${esMio ? 'border-emerald-500/40' : 'border-white/5'} flex items-center justify-between gap-2 text-xs sm:text-sm transition-colors">
                                  <div class="min-w-0 flex-1">
                                    <p class="text-[11px] text-slate-400">${esc(m.fase.replace('_', ' '))}</p>
                                    <p class="text-white truncate flex flex-wrap items-center gap-1 mt-0.5">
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
                      </div>`;
                  })
                  .join('')}
              </div>`
        }
      </div>
    `;
  } else {
    const filtroStats = ['goleadores', 'asistencias', 'puntajes', 'tarjetas'].includes(state.compStatsFiltro)
      ? state.compStatsFiltro
      : 'goleadores';
    const statsLista = obtenerEstadisticasCompeticion(comp.id);
    let ranking = [];
    let colTitulo = 'Goles';

    if (filtroStats === 'goleadores') {
      colTitulo = 'Goles';
      ranking = statsLista
        .filter((r) => r.goles > 0)
        .sort((a, b) => b.goles - a.goles || b.asistencias - a.asistencias || b.promedioNota - a.promedioNota)
        .slice(0, 20);
    } else if (filtroStats === 'asistencias') {
      colTitulo = 'Asist.';
      ranking = statsLista
        .filter((r) => r.asistencias > 0)
        .sort((a, b) => b.asistencias - a.asistencias || b.goles - a.goles)
        .slice(0, 20);
    } else if (filtroStats === 'puntajes') {
      colTitulo = 'Nota Prom.';
      ranking = statsLista
        .filter((r) => r.notasCount > 0)
        .sort((a, b) => b.promedioNota - a.promedioNota || b.notasCount - a.notasCount || b.goles - a.goles)
        .slice(0, 20);
    } else {
      colTitulo = 'Amar. / Roj.';
      ranking = statsLista
        .filter((r) => r.amarillas > 0 || r.rojas > 0)
        .sort((a, b) => b.tarjetasPuntos - a.tarjetasPuntos || b.rojas - a.rojas || b.amarillas - a.amarillas)
        .slice(0, 20);
    }

    cuerpoSubTab = `
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 class="font-display text-xl font-bold text-white">Estadísticas · ${esc(comp.nombre)}</h3>
            <p class="text-[11px] text-slate-400">Rendimiento acumulado de la Temporada ${state.sala.temporada_actual}</p>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${[
              { k: 'goleadores', lbl: 'Goleadores' },
              { k: 'asistencias', lbl: 'Asistencias' },
              { k: 'puntajes', lbl: 'Mejores Puntajes' },
              { k: 'tarjetas', lbl: 'Tarjetas' },
            ]
              .map(
                (f) => `
                <button type="button" data-comp-stat="${f.k}" class="btn-comp-stat min-h-[38px] px-3 rounded-xl text-xs font-semibold transition-colors ${
                  filtroStats === f.k ? 'bg-emerald-600 text-white' : 'bg-panel border border-white/10 text-slate-300 hover:text-white'
                }">
                  ${f.lbl}
                </button>`
              )
              .join('')}
          </div>
        </div>

        ${
          ranking.length === 0
            ? `<p class="text-xs text-slate-400 py-6 text-center">Aún no hay registros suficientes en este rubro. Simula jornadas para ver el ranking.</p>`
            : `<div class="rounded-xl bg-panel/40 border border-white/10 overflow-x-auto">
                <table class="w-full text-xs sm:text-sm">
                  <thead>
                    <tr class="text-slate-400 border-b border-white/10 text-left">
                      <th class="py-2.5 px-3 font-medium">#</th>
                      <th class="py-2.5 px-2 font-medium">Jugador</th>
                      <th class="py-2.5 px-2 font-medium">Club</th>
                      <th class="py-2.5 px-2 font-medium text-right font-mono">PJ</th>
                      <th class="py-2.5 px-3 font-medium text-right font-mono text-white">${colTitulo}</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-white/5 tabular-nums">
                    ${ranking
                      .map((r, i) => {
                        const c = clubPorId.get(r.club_id);
                        const esMio = r.club_id === state.miClubId;
                        let valorHtml = '';
                        if (filtroStats === 'goleadores') valorHtml = `<strong class="text-emerald-400">${r.goles}</strong>`;
                        else if (filtroStats === 'asistencias') valorHtml = `<strong class="text-sky-300">${r.asistencias}</strong>`;
                        else if (filtroStats === 'puntajes') valorHtml = `<strong class="text-amber-300">${r.promedioNota.toFixed(2)}</strong>`;
                        else valorHtml = `<span class="text-amber-300">${r.amarillas}A</span> <span class="text-rose-400 ml-1">${r.rojas}R</span>`;

                        return `
                          <tr class="${esMio ? 'bg-emerald-500/10' : 'hover:bg-panel/60'}">
                            <td class="py-2.5 px-3 font-mono ${i < 3 ? 'text-amber-300 font-bold' : 'text-slate-400'}">${i + 1}</td>
                            <td class="py-2.5 px-2">
                              <span class="font-medium text-white">${esc(r.nombre)}</span>
                              <span class="text-[10px] text-slate-400 ml-1">${esc(r.pos)}</span>
                            </td>
                            <td class="py-2.5 px-2">
                              ${
                                c
                                  ? `<button type="button" data-visor-club="${esc(c.id)}" class="btn-visor-club flex items-center gap-1.5 text-left hover:text-emerald-300 transition-colors">
                                      ${renderEscudoHTML(c, 'w-4 h-4 shrink-0')}
                                      <span class="truncate max-w-[130px] text-slate-300">${esc(c.nombre)}</span>
                                    </button>`
                                  : '<span class="text-slate-400">—</span>'
                              }
                            </td>
                            <td class="py-2.5 px-2 text-right font-mono text-slate-300">${r.notasCount || '—'}</td>
                            <td class="py-2.5 px-3 text-right font-mono">${valorHtml}</td>
                          </tr>`;
                      })
                      .join('')}
                  </tbody>
                </table>
              </div>`
        }
      </div>
    `;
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

      <div class="grid grid-cols-3 gap-2 p-1 rounded-xl bg-surface border border-white/10">
        ${[
          { k: 'tabla', lbl: 'Tabla / Llaves' },
          { k: 'fixture', lbl: 'Fixture Completo' },
          { k: 'estadisticas', lbl: 'Estadísticas' },
        ]
          .map(
            (t) => `
            <button type="button" data-comp-sub="${t.k}" class="btn-comp-sub min-h-[44px] rounded-lg text-xs sm:text-sm font-semibold transition-colors ${
              subTab === t.k ? 'bg-emerald-600 text-white' : 'text-slate-300 hover:text-white'
            }">
              ${t.lbl}
            </button>`
          )
          .join('')}
      </div>

      ${cuerpoSubTab}
    </div>
  `;

  document.querySelectorAll('.btn-tab-comp').forEach((b) => {
    b.onclick = () => {
      state.competicionActivaId = b.dataset.compId;
      state.compJornadaFiltro = 'ACTUAL';
      renderCompeticiones();
    };
  });

  document.querySelectorAll('.btn-comp-sub').forEach((b) => {
    b.onclick = () => {
      state.compSubTab = b.dataset.compSub;
      renderCompeticiones();
    };
  });

  document.querySelectorAll('.btn-comp-stat').forEach((b) => {
    b.onclick = () => {
      state.compStatsFiltro = b.dataset.compStat;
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

  document.querySelectorAll('.card-cronica-partido').forEach((card) => {
    const abrir = () => abrirModalCronicaPartido(card.dataset.cronicaId);
    card.onclick = abrir;
    card.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        abrir();
      }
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
  const continuidadSet = obtenerContinuidadClubSet(club);
  const capClubPl = obtenerCapitanClub(club, jugadores);
  const lidCapPl = calcularLiderazgoCapitan(club, jugadores);
  const armoniaPl = calcularArmoniaVestuario(club);
  const tempPl = Number(state.sala?.temporada_actual || 1);
  const mentoriaPorJuv = new Map(
    (obtenerDirectivaPresidente(club).mentorias_juveniles || [])
      .filter((m) => Number(m.temporada || tempPl) === tempPl)
      .map((m) => [m.juvenil_id, m])
  );
  const juvCfg = normalizarJuvenilesConfig(club);
  const nivelInfo = OJEADORES_NIVELES[juvCfg.nivel_ojeadores] || OJEADORES_NIVELES[1];
  const sigNivelInfo = juvCfg.nivel_ojeadores < 5 ? OJEADORES_NIVELES[juvCfg.nivel_ojeadores + 1] : null;
  const busquedaGratis = juvCfg.ultima_busqueda_gratis_temp < state.sala.temporada_actual;

  let cuerpoPlantilla = '';
  if (state.plantillaSubtab === 'tactica') {
    cuerpoPlantilla = `<div id="plantel-tactica-host"></div>`;
  } else if (state.plantillaSubtab === 'juveniles') {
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
            const pideCont = Boolean(j.pedir_continuidad || continuidadSet.has(j.id));
            const enFilial = esJugadorCedidoAFilial(j.id, club);
            const esPrestamo = esJugadorPrestamoRecibido(j, club);
            const prestMkt = obtenerPrestamoActivoJugador(j.id);
            const copMkt = obtenerCopropiedadJugador(j.id);
            const enCrisis = esJugadorEnCrisis(j.id, club);
            const tieneFilialPl = normalizarEstadioConfig(club).filial?.tipo === 'TIENE_FILIAL';
            const interesPl = calcularInteresMercadoJugador(j, club);
            const stPl = interesPl.stats;
            const lesPl = interesPl.lesion;
            const compRolPl = evaluarCompatibilidadRolJugador(j, club.estilo_juego || 'EQUILIBRADO');
            const esCapPl = Boolean(j.es_capitan || (capClubPl && capClubPl.id === j.id));
            const colorRolPl =
              compRolPl.etiqueta === 'Óptimo'
                ? 'text-emerald-300'
                : compRolPl.etiqueta === 'Compatible'
                ? 'text-sky-300'
                : 'text-amber-300';
            const tagInteres =
              interesPl.nivel === 'MUY_ALTO' || interesPl.nivel === 'ALTO' || interesPl.nivel === 'BAJO'
                ? `<span class="text-[11px] ${interesPl.color}">· ${esc(interesPl.etiqueta)}</span>`
                : '';
            return `
              <div data-ficha-id="${esc(j.id)}" role="button" tabindex="0" class="card-ficha-pl cursor-pointer p-3.5 rounded-2xl bg-surface hover:bg-panel/80 border ${enCrisis ? 'border-rose-500/45' : esCapPl ? 'border-amber-400/40' : porVencerJug ? 'border-amber-500/35' : pideCont ? 'border-emerald-500/35' : 'border-white/10'} flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 transition-colors">
                <div class="flex items-center gap-3 min-w-0">
                  <div class="relative w-10 h-10 rounded-xl ${j.titular ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-300' : 'bg-panel border-white/10 text-slate-400'} border flex items-center justify-center font-mono text-sm font-bold shrink-0 tabular-nums">
                    ${j.media}
                    ${esCapPl ? '<span title="Capitán" class="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-amber-400 text-slate-950 font-mono text-[9px] font-black flex items-center justify-center">C</span>' : ''}
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-semibold text-white truncate">
                      ${esc(j.nombre)}
                      ${esCapPl ? '<span class="text-[11px] font-bold text-amber-300">· © Capitán</span>' : ''}
                      ${j.es_canterano ? '<span class="text-[11px] text-emerald-400">· Cantera</span>' : ''}
                      ${esPrestamo ? '<span class="text-[11px] text-sky-300">· Cedido Filial</span>' : ''}
                      ${prestMkt ? '<span class="text-[11px] text-sky-300">· Préstamo</span>' : ''}
                      ${copMkt ? `<span class="text-[11px] text-amber-300">· Coprop. ${copMkt.pct_federativo}%</span>` : ''}
                      ${enFilial ? '<span class="text-[11px] text-amber-300">· En Filial</span>' : ''}
                      ${enCrisis ? '<span class="text-[11px] text-rose-400">· Crisis -50%</span>' : ''}
                      ${lesPl ? `<span class="text-[11px] text-rose-400">· Lesionado ${lesPl.fechas}f</span>` : ''}
                      ${tagInteres}
                    </p>
                    <p class="text-xs text-slate-400 tabular-nums">
                      ${j.posicion} · <span class="${colorRolPl}">${esc(compRolPl.rol.nombre)}</span> · ${j.edad}a · <span class="${porVencerJug ? 'text-amber-300 font-semibold' : 'text-slate-300'}">${esPrestamo || prestMkt ? 'Préstamo' : `${j.anios_contrato}a cto`}</span> · ${j.minutos_temporada || 0}m${stPl.notasCount > 0 ? ` · Nota ${stPl.avgNota.toFixed(1)}` : ''} ·
                      <span class="font-mono font-bold ${fArrow.color}" title="Forma física: ${esc(fArrow.etiqueta)}">F${fArrow.simbolo}</span>
                      <span class="font-mono font-bold ${aArrow.color} ml-1" title="Estado de ánimo: ${esc(aArrow.etiqueta)}">A${aArrow.simbolo}</span>
                    </p>
                    <p class="text-[11px] text-slate-400 tabular-nums mt-0.5">
                      <span class="${PERSONALIDADES[j.personalidad]?.color || 'text-slate-300'}">${esc(PERSONALIDADES[j.personalidad]?.nombre || 'Profesional')}</span> · <span class="text-emerald-300">${j.virtudes.length}/${j.max_ranuras_virtud}V</span>${mentoriaPorJuv.has(j.id) ? ` · <span class="text-amber-300">Mentoría: ${esc(mentoriaPorJuv.get(j.id).mentor_nombre)}</span>` : ''}
                    </p>
                  </div>
                </div>
                <div class="flex flex-wrap sm:flex-nowrap items-center gap-1.5 shrink-0">
                  <button data-capitan-pl="${esc(j.id)}" ${esCapPl ? 'disabled' : ''} class="btn-capitan-pl min-h-[44px] px-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    esCapPl
                      ? 'bg-amber-500/20 border-amber-400/50 text-amber-200 cursor-default'
                      : 'bg-panel hover:bg-slate-700 border-white/10 text-amber-300'
                  }">
                    ${esCapPl ? '© Capitán' : 'Hacer Cap.'}
                  </button>
                  <button data-continuidad-pl="${esc(j.id)}" class="btn-continuidad-pl min-h-[44px] px-2.5 rounded-xl border text-xs font-semibold transition-colors ${
                    pideCont
                      ? 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/50 text-amber-200'
                      : 'bg-panel hover:bg-slate-700 border-white/10 text-slate-300'
                  }">
                    ${pideCont ? 'Continuidad ON' : 'Pedir continuidad'}
                  </button>
                  ${
                    tieneFilialPl && !esPrestamo && !prestMkt && j.edad <= 22
                      ? `<button data-filial-pl="${esc(j.id)}" data-filial-act="${enFilial ? 'RESCATAR' : 'ENVIAR'}" class="btn-filial-pl min-h-[44px] px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-xs font-semibold text-amber-200">
                          ${enFilial ? 'Repescar' : 'A Filial'}
                        </button>`
                      : ''
                  }
                  ${
                    porVencerJug && !esPrestamo && !prestMkt
                      ? `<button data-renovar-pl="${esc(j.id)}" class="btn-renovar-pl min-h-[44px] px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
                          Renovar
                        </button>`
                      : ''
                  }
                  ${
                    !esPrestamo && !prestMkt && !enFilial
                      ? `<button data-vender-id="${esc(j.id)}" class="btn-vender-jug min-h-[44px] px-3 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-xs text-slate-300 hover:text-rose-200">
                          Vender
                        </button>`
                      : ''
                  }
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
          <h2 class="font-display text-2xl font-bold text-white">Plantel y Táctica · ${esc(club.nombre)}</h2>
          <p class="text-xs text-slate-400 tabular-nums">
            ${jugadores.length} jugadores · ${titularesCount}/11 titulares · © Capitán: <strong class="text-amber-300">${esc(capClubPl?.nombre || '—')}</strong> (${esc(lidCapPl.resumen)}) · Armonía <strong class="${armoniaPl.color}">${armoniaPl.score}/100 (${esc(armoniaPl.estado)})</strong>
          </p>
        </div>
        <button id="btn-ir-tactica-pl" class="min-h-[40px] px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-xs font-semibold text-emerald-300">
          ${state.plantillaSubtab === 'tactica' ? 'Ver Lista de Plantel →' : 'Táctica y Formaciones →'}
        </button>
      </div>

      <div class="flex gap-2 overflow-x-auto no-scrollbar">
        <button data-pl-tab="equipo" class="btn-pl-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.plantillaSubtab !== 'tactica' && state.plantillaSubtab !== 'juveniles' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Plantel (${jugadores.length})${porVencer.length > 0 ? ` · ${porVencer.length} vence(n)` : ''}
        </button>
        <button data-pl-tab="tactica" class="btn-pl-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.plantillaSubtab === 'tactica' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Táctica y XI (${club.tactica || '4-4-2'})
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
    state.plantillaSubtab = state.plantillaSubtab === 'tactica' ? 'equipo' : 'tactica';
    renderPlantilla();
  };

  document.querySelectorAll('.btn-pl-subtab').forEach((b) => {
    b.onclick = () => {
      state.plantillaSubtab = b.dataset.plTab;
      renderPlantilla();
    };
  });

  if (state.plantillaSubtab === 'tactica') {
    renderTactica('#plantel-tactica-host');
    return;
  }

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

  document.querySelectorAll('.btn-capitan-pl').forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      if (b.disabled) return;
      b.disabled = true;
      await designarCapitanClub(b.dataset.capitanPl);
    };
  });

  document.querySelectorAll('.btn-continuidad-pl').forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      b.disabled = true;
      await toggleContinuidadJugador(b.dataset.continuidadPl);
    };
  });

  document.querySelectorAll('.btn-filial-pl').forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      b.disabled = true;
      if (b.dataset.filialAct === 'RESCATAR') await rescatarJugadorDeFilial(b.dataset.filialPl);
      else await enviarJugadorAFilial(b.dataset.filialPl);
    };
  });

  document.querySelectorAll('.btn-renovar-pl').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      abrirModalRenovarJugador(b.dataset.renovarPl, { recargar: true });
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
  const disponibleClub = calcularPresupuestoDisponible(club);

  const carpetaDeseados = obtenerCarpetaDeseadosClub(club);
  const alertasCarpeta = evaluarAlertasCarpetaDeseados(club);
  const precontratosActivos = obtenerPrecontratosSala();
  const precontratosSet = new Set(precontratosActivos.map((pc) => pc.jugador_id));
  const prestamosActivosSet = new Set(obtenerPrestamosActivosSala().map((pr) => pr.jugador_id));

  const libresTotalesCount = state.jugadores.filter((j) => !j.retirado && !j.club_id && j.en_mercado).length;
  const pujasColaCountPorKey = new Map();
  for (const o of state.ofertas) {
    if (o.estado !== 'PENDIENTE') continue;
    const key = o.tipo_objetivo === 'CATALOGO' && o.codigo_externo_jugador ? `cat_${o.codigo_externo_jugador}` : `jug_${o.jugador_id}`;
    pujasColaCountPorKey.set(key, (pujasColaCountPorKey.get(key) || 0) + 1);
  }

  const esOfertaHumana = (o) =>
    o.tipo_objetivo === 'HUMANO' || Boolean(o.club_origen_id && clubPorId.get(o.club_origen_id)?.es_humano);
  const ofertasHumanasPendientes = state.ofertas.filter((o) => {
    if (!esOfertaHumana(o)) return false;
    const involucrado = o.club_origen_id === club.id || o.club_ofertante_id === club.id;
    if (!involucrado) return false;
    if (o.estado === 'ACEPTADA' && o.club_ofertante_id === club.id) return true;
    if (o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA') {
      const ultimoEmisor = o.ultimo_emisor_club_id || o.club_ofertante_id;
      return ultimoEmisor !== club.id;
    }
    return false;
  });
  const pendientesBadge = ofertasHumanasPendientes.length;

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

    if (!soloLibresTab && state.mercadoOportunidad !== 'TODAS') {
      const op = state.mercadoOportunidad;
      if (op === 'LIBRES') {
        lista = lista.filter((j) => j._esLibre);
      } else if (op === 'PRECONTRATOS') {
        lista = lista.filter(
          (j) =>
            !j._esCatalogo &&
            !j._esLibre &&
            j._clubOrigenObj &&
            Number(j.anios_contrato ?? 2) <= 1 &&
            !precontratosSet.has(j.id) &&
            !prestamosActivosSet.has(j.id) &&
            !esJugadorPrestamoRecibido(j, j._clubOrigenObj)
        );
      } else if (op === 'TRANSFERIBLES') {
        lista = lista.filter(
          (j) =>
            (!j._esLibre && Boolean(j.en_mercado)) ||
            (!j._esCatalogo && j._clubOrigenObj && esJugadorEnCrisis(j.id, j._clubOrigenObj))
        );
      } else if (op === 'PRESTAMOS') {
        lista = lista.filter(
          (j) =>
            !j._esLibre &&
            !prestamosActivosSet.has(j.id) &&
            (j._esCatalogo || (j._clubOrigenObj && !esJugadorPrestamoRecibido(j, j._clubOrigenObj))) &&
            (j.edad <= 23 || !j.titular || j.en_mercado)
        );
      }
    }

    if (state.mercadoFiltroPresupuestoMax !== 'TODOS') {
      const topePres =
        state.mercadoFiltroPresupuestoMax === 'DENTRO_DISP'
          ? Math.max(0, disponibleClub)
          : Number(state.mercadoFiltroPresupuestoMax || 0);
      lista = lista.filter((j) => {
        if (j._esLibre) return true;
        const valEff =
          !j._esCatalogo && j._clubOrigenObj && esJugadorEnCrisis(j.id, j._clubOrigenObj)
            ? obtenerPrecioCrisisJugador(j, j._clubOrigenObj).valor
            : Number(j.valor || calcularValorJugador(j.media, j.edad));
        return valEff <= topePres;
      });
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

    const necesitaAtributosFiltro =
      state.mercadoFiltroRol !== 'TODOS' ||
      Number(state.mercadoFiltroVelMin || 0) > 0 ||
      Number(state.mercadoFiltroAltMin || 0) > 0 ||
      Number(state.mercadoFiltroTecMin || 0) > 0;

    if (necesitaAtributosFiltro) {
      const rolObj = state.mercadoFiltroRol;
      const velMin = Number(state.mercadoFiltroVelMin || 0);
      const altMin = Number(state.mercadoFiltroAltMin || 0);
      const tecMin = Number(state.mercadoFiltroTecMin || 0);
      lista = lista.filter((j) => {
        const jN = normalizarAtributosJugador(j);
        if (rolObj !== 'TODOS' && jN.rol_tactico !== rolObj) return false;
        if (velMin > 0 && jN.velocidad < velMin) return false;
        if (altMin > 0 && jN.altura < altMin) return false;
        if (tecMin > 0 && jN.tecnica < tecMin) return false;
        return true;
      });
    }

    if (state.mercadoOrden === 'valor_asc') lista.sort((a, b) => (a._esLibre ? 0 : a.valor) - (b._esLibre ? 0 : b.valor) || b.media - a.media);
    else if (state.mercadoOrden === 'edad_asc') lista.sort((a, b) => a.edad - b.edad || b.media - a.media);
    else lista.sort((a, b) => b.media - a.media || a.valor - b.valor);

    const totalEncontrados = lista.length;
    const visibles = lista.slice(0, 60);
    const visiblesPorKey = new Map();

    const clubesCoincidentes = [];
    if (!soloLibresTab && state.mercadoBusqueda.trim()) {
      const qClub = state.mercadoBusqueda.trim().toLowerCase();
      const vistosC = new Set();
      for (const c of state.clubes) {
        if (c.nombre.toLowerCase().includes(qClub) || (c.pais || '').toLowerCase().includes(qClub)) {
          vistosC.add(c.nombre.toLowerCase());
          clubesCoincidentes.push({
            key: c.id,
            nombre: c.nombre,
            pais: c.pais || 'Argentina',
            clubObj: c,
          });
        }
      }
      for (const cc of clubesCatalogo) {
        if (vistosC.has(cc.nombre.toLowerCase())) continue;
        if (cc.nombre.toLowerCase().includes(qClub) || (cc.pais || '').toLowerCase().includes(qClub)) {
          vistosC.add(cc.nombre.toLowerCase());
          clubesCoincidentes.push({
            key: cc.codigo,
            nombre: cc.nombre,
            pais: cc.pais,
            clubObj: { nombre: cc.nombre, colores: cc.colores },
          });
        }
      }
    }

    const rolesDisponiblesFiltro =
      state.mercadoFiltroPos !== 'TODOS' && ROLES_TACTICOS[state.mercadoFiltroPos]
        ? ROLES_TACTICOS[state.mercadoFiltroPos]
        : Object.values(ROLES_POR_CLAVE);

    const hayFiltrosActivos =
      state.mercadoFiltroPos !== 'TODOS' ||
      state.mercadoFiltroEdad !== 'TODAS' ||
      Number(state.mercadoFiltroMediaMin || 0) > 0 ||
      state.mercadoFiltroRol !== 'TODOS' ||
      Number(state.mercadoFiltroVelMin || 0) > 0 ||
      Number(state.mercadoFiltroAltMin || 0) > 0 ||
      Number(state.mercadoFiltroTecMin || 0) > 0 ||
      state.mercadoFiltroPresupuestoMax !== 'TODOS' ||
      (!soloLibresTab &&
        (state.mercadoOportunidad !== 'TODAS' ||
          state.mercadoFiltroOrigen !== 'TODOS' ||
          state.mercadoFiltroPais !== 'TODOS' ||
          state.mercadoFiltroDisponibilidad !== 'TODOS')) ||
      Boolean(state.mercadoBusqueda.trim());

    cuerpoHtml = `
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
        ${
          soloLibresTab
            ? `<div class="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-xs text-emerald-200">
                <strong>Agentes Libres (Traspaso $0):</strong> Sin costo de pase, pero exigen un salario más alto por fecha. Estrellas (78+ MED) pueden rechazar ofertas de Segunda División o baja reputación.
              </div>`
            : `<div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                ${[
                  { k: 'TODAS', l: 'Todas las oportunidades' },
                  { k: 'LIBRES', l: 'Agentes Libres ($0)' },
                  { k: 'PRECONTRATOS', l: 'Pre-contratos ($0)' },
                  { k: 'TRANSFERIBLES', l: 'Transferibles / Crisis' },
                  { k: 'PRESTAMOS', l: 'Préstamos' },
                ]
                  .map(
                    (op) => `
                    <button type="button" data-op="${op.k}" class="btn-mkt-oportunidad min-h-[38px] px-3 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                      state.mercadoOportunidad === op.k
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-panel hover:bg-slate-700 border border-white/10 text-slate-300'
                    }">
                      ${op.l}
                    </button>`
                  )
                  .join('')}
              </div>`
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

        <div class="grid grid-cols-2 ${soloLibresTab ? 'lg:grid-cols-4' : 'lg:grid-cols-6'} gap-2.5">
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

        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 pt-1 border-t border-white/5">
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Rol Táctico</label>
            <select id="sel-mkt-rol" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="TODOS" ${state.mercadoFiltroRol === 'TODOS' ? 'selected' : ''}>Cualquier rol</option>
              ${rolesDisponiblesFiltro
                .map((r) => `<option value="${esc(r.clave)}" ${state.mercadoFiltroRol === r.clave ? 'selected' : ''}>${esc(r.nombre)}</option>`)
                .join('')}
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Presupuesto Máx.</label>
            <select id="sel-mkt-presupuesto" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="TODOS" ${state.mercadoFiltroPresupuestoMax === 'TODOS' ? 'selected' : ''}>Sin límite</option>
              <option value="DENTRO_DISP" ${state.mercadoFiltroPresupuestoMax === 'DENTRO_DISP' ? 'selected' : ''}>Mi Disponible (${formatoDinero(Math.max(0, disponibleClub))})</option>
              <option value="1000000" ${state.mercadoFiltroPresupuestoMax === '1000000' ? 'selected' : ''}>Hasta $1.00M</option>
              <option value="3000000" ${state.mercadoFiltroPresupuestoMax === '3000000' ? 'selected' : ''}>Hasta $3.00M</option>
              <option value="8000000" ${state.mercadoFiltroPresupuestoMax === '8000000' ? 'selected' : ''}>Hasta $8.00M</option>
              <option value="20000000" ${state.mercadoFiltroPresupuestoMax === '20000000' ? 'selected' : ''}>Hasta $20.00M</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Velocidad Mín.</label>
            <select id="sel-mkt-vel" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="0" ${Number(state.mercadoFiltroVelMin) === 0 ? 'selected' : ''}>Cualquiera</option>
              <option value="70" ${Number(state.mercadoFiltroVelMin) === 70 ? 'selected' : ''}>70+ Vel</option>
              <option value="78" ${Number(state.mercadoFiltroVelMin) === 78 ? 'selected' : ''}>78+ Vel</option>
              <option value="85" ${Number(state.mercadoFiltroVelMin) === 85 ? 'selected' : ''}>85+ Vel</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Altura Mín.</label>
            <select id="sel-mkt-alt" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="0" ${Number(state.mercadoFiltroAltMin) === 0 ? 'selected' : ''}>Cualquiera</option>
              <option value="175" ${Number(state.mercadoFiltroAltMin) === 175 ? 'selected' : ''}>175+ cm</option>
              <option value="182" ${Number(state.mercadoFiltroAltMin) === 182 ? 'selected' : ''}>182+ cm</option>
              <option value="188" ${Number(state.mercadoFiltroAltMin) === 188 ? 'selected' : ''}>188+ cm</option>
            </select>
          </div>
          <div>
            <label class="block text-[11px] text-slate-400 mb-1">Técnica Mín.</label>
            <select id="sel-mkt-tec" class="w-full min-h-[42px] px-3 rounded-xl bg-canvas border border-white/15 text-xs text-white">
              <option value="0" ${Number(state.mercadoFiltroTecMin) === 0 ? 'selected' : ''}>Cualquiera</option>
              <option value="70" ${Number(state.mercadoFiltroTecMin) === 70 ? 'selected' : ''}>70+ Téc</option>
              <option value="78" ${Number(state.mercadoFiltroTecMin) === 78 ? 'selected' : ''}>78+ Téc</option>
              <option value="85" ${Number(state.mercadoFiltroTecMin) === 85 ? 'selected' : ''}>85+ Téc</option>
            </select>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-2">
          <p class="text-[11px] text-slate-400 tabular-nums">
            Mostrando ${visibles.length} de ${totalEncontrados} ${soloLibresTab ? 'agentes libres disponibles' : 'futbolistas'}. Tu club: <strong class="text-slate-200">${enPrimera ? '1ª División' : '2ª División'} · Rep ${repMiClub}</strong>.
          </p>
          ${
            hayFiltrosActivos
              ? `<button id="btn-mkt-limpiar-filtros" type="button" class="min-h-[34px] px-3 rounded-lg bg-panel hover:bg-slate-700 border border-white/10 text-[11px] font-semibold text-amber-300">
                  Limpiar filtros
                </button>`
              : ''
          }
        </div>
      </div>

      ${
        clubesCoincidentes.length > 0
          ? `<div class="p-3.5 rounded-2xl bg-panel/60 border border-white/10 space-y-2">
              <p class="text-[11px] font-semibold text-emerald-400">Perfiles de Clubes encontrados (toca para ver Info, Estadísticas y Plantel)</p>
              <div class="flex flex-wrap gap-2">
                ${clubesCoincidentes
                  .slice(0, 6)
                  .map(
                    (cm) => `
                    <button type="button" data-visor-club="${esc(cm.key)}" class="btn-visor-club min-h-[40px] px-3 py-1.5 rounded-xl bg-surface hover:bg-panel border border-white/10 flex items-center gap-2 text-xs text-white transition-colors">
                      ${renderEscudoHTML(cm.clubObj, 'w-5 h-5 shrink-0')}
                      <span class="font-semibold">${esc(cm.nombre)}</span>
                      <span class="text-[10px] text-slate-400">${esc(cm.pais)}</span>
                    </button>`
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }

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
                  const crisisMkt = !j._esCatalogo && j._clubOrigenObj ? obtenerPrecioCrisisJugador(jNorm, j._clubOrigenObj) : { enCrisis: false, valor: j.valor, clausula: jNorm.clausula_rescision };
                  const precontratoYa = !j._esCatalogo && precontratosSet.has(j.id);
                  const puedePreMkt = !j._esCatalogo && !j._esLibre && j._clubOrigenObj && Number(jNorm.anios_contrato || 2) <= 1 && !precontratoYa && !esJugadorPrestamoRecibido(jNorm, j._clubOrigenObj);
                  const keyObjCola = j._esCatalogo ? `cat_${j.id}` : `jug_${j.id}`;
                  const cantPujasCola = pujasColaCountPorKey.get(keyObjCola) || 0;
                  const visorDestinoMkt = j._esLibre ? null : j._esCatalogo ? j._catClub?.codigo : j.club_id;
                  const tipoCarp = j._esCatalogo ? 'CATALOGO' : 'JUGADOR';
                  const enCarpeta = esObjetivoEnCarpeta(tipoCarp, j.id, club);
                  const rolNomMkt = ROLES_POR_CLAVE[jNorm.rol_tactico]?.nombre || jNorm.rol_tactico;
                  const persMkt = PERSONALIDADES[jNorm.personalidad] || PERSONALIDADES.PROFESIONAL;
                  return `
                    <div data-mkt-key="${esc(key)}" role="button" tabindex="0" class="card-ficha-mkt cursor-pointer p-4 rounded-2xl bg-surface hover:bg-panel/80 border ${crisisMkt.enCrisis ? 'border-rose-500/40' : enCarpeta ? 'border-amber-500/40' : 'border-white/10'} flex flex-col justify-between gap-3 transition-colors">
                      <div class="flex items-start justify-between gap-2.5">
                        <div class="min-w-0">
                          <p class="font-semibold text-white truncate">
                            ${esc(j.nombre)}
                            ${crisisMkt.enCrisis ? '<span class="ml-1 text-[10px] text-rose-400 font-bold">· Crisis -50%</span>' : ''}
                          </p>
                          <p class="text-xs text-slate-400 tabular-nums">
                            ${j.posicion} · ${j.edad} años · Pot ${j.potencial || j.media}
                            <span class="font-mono font-bold ${fArrow.color} ml-1" title="Forma: ${esc(fArrow.etiqueta)}">F${fArrow.simbolo}</span>
                            <span class="font-mono font-bold ${aArrow.color} ml-0.5" title="Ánimo: ${esc(aArrow.etiqueta)}">A${aArrow.simbolo}</span>
                          </p>
                          <p class="text-[11px] text-slate-300 tabular-nums truncate mt-0.5">
                            ${esc(rolNomMkt)} · <span class="${persMkt.color}">${esc(persMkt.nombre)}</span> · <span class="text-emerald-300">${jNorm.virtudes.length}/${jNorm.max_ranuras_virtud}V</span>
                          </p>
                          <p class="text-[10px] text-slate-400 tabular-nums">
                            Vel ${jNorm.velocidad} · Téc ${jNorm.tecnica} · ${jNorm.altura} cm · Salario ${formatoDinero(j._esLibre ? sueldoLibre : jNorm.salario)}/f
                          </p>
                          <p class="text-[11px] mt-1 ${j._esLibre ? 'text-emerald-400 font-medium' : j._esHumano ? 'text-amber-300 font-medium' : 'text-slate-300'} truncate">
                            ${
                              visorDestinoMkt
                                ? `<button type="button" data-visor-club="${esc(visorDestinoMkt)}" class="btn-visor-club-mkt underline decoration-white/25 underline-offset-2 hover:text-emerald-300 text-left">${esc(j._clubNombre)}</button>`
                                : esc(j._clubNombre)
                            }${j._esHumano ? ' (Usuario)' : !j._esLibre ? ` · ${esc(j._pais)}${j._catClub?.division === 'SEGUNDA' ? ' (2ª)' : ''}` : ''}
                          </p>
                          ${
                            cantPujasCola > 0
                              ? `<p class="text-[11px] text-sky-300 mt-0.5 tabular-nums">${cantPujasCola} oferta(s) en puja al cierre</p>`
                              : ''
                          }
                          ${
                            !repEval.aceptado
                              ? `<p class="text-[11px] text-rose-300 mt-1 truncate">Rechaza (${!enPrimera && repEval.repRequerida <= 72 ? 'Exige 1ª Div.' : `Rep ≥ ${repEval.repRequerida}`})</p>`
                              : ''
                          }
                        </div>
                        <div class="flex flex-col items-end gap-1.5 shrink-0">
                          <div class="w-10 h-10 rounded-xl bg-panel border border-white/10 flex items-center justify-center font-mono text-sm font-bold text-emerald-400 tabular-nums">
                            ${j.media}
                          </div>
                          <button type="button" data-carp-key="${esc(key)}" title="${enCarpeta ? 'Quitar de Carpeta' : 'Guardar en Carpeta'}" class="btn-toggle-carpeta min-h-[34px] min-w-[36px] px-2 rounded-lg border text-xs font-bold transition-colors ${
                            enCarpeta
                              ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                              : 'bg-panel hover:bg-slate-700 border-white/10 text-slate-400 hover:text-white'
                          }">
                            ${enCarpeta ? '★' : '☆'}
                          </button>
                        </div>
                      </div>
                      <div class="flex items-center justify-between pt-2 border-t border-white/5 gap-2">
                        <div class="min-w-0 tabular-nums">
                          <span class="font-mono text-sm font-bold ${j._esLibre ? 'text-emerald-400' : crisisMkt.enCrisis ? 'text-rose-400' : 'text-white'} block">${j._esLibre ? 'Pase $0' : formatoDinero(crisisMkt.enCrisis ? crisisMkt.valor : j.valor)}</span>
                          ${!j._esLibre ? `<span class="text-[10px] text-amber-300/90 font-mono">Cláus. ${formatoDinero(crisisMkt.enCrisis ? crisisMkt.clausula : jNorm.clausula_rescision)}</span>` : ''}
                        </div>
                        <div class="flex items-center gap-1.5 shrink-0">
                          ${
                            !repEval.aceptado
                              ? `<button type="button" data-bloqueado="1" class="min-h-[40px] px-3 rounded-xl bg-panel/60 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                                  Sin Reputación
                                </button>`
                              : j._esCatalogo
                              ? `<button data-cat-jug="${esc(j.id)}" data-cat-club="${esc(j._catClub.codigo)}" class="btn-neg-cat min-h-[40px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
                                  Ofertar / Cláusula
                                </button>`
                              : !j._esLibre
                              ? `${
                                  puedePreMkt
                                    ? `<button data-pre-jug="${esc(j.id)}" class="btn-precontrato-mkt min-h-[40px] px-2.5 rounded-xl bg-sky-600/25 hover:bg-sky-600/40 border border-sky-500/40 text-sky-200 text-xs font-semibold">
                                        Pre-$0
                                      </button>`
                                    : ''
                                }
                                <button data-ofertar-id="${esc(j.id)}" class="btn-ofertar-jug min-h-[40px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-300 text-xs font-semibold">
                                  ${j._esHumano ? 'Pujar / Negociar' : 'Ofertar'}
                                </button>`
                              : `<button data-fichar-id="${esc(j.id)}" class="btn-fichar min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                                  Ofertar $0
                                </button>`
                          }
                        </div>
                      </div>
                    </div>`;
                })
                .join('')}
            </div>`
      }
    `;
    state._visiblesMercadoMap = visiblesPorKey;
  } else if (state.mercadoSubtab === 'deseados') {
    const carpetaMapItems = new Map();
    const catJugPorId = new Map();
    for (const cc of clubesCatalogo) {
      for (const p of cc.jugadores || []) {
        catJugPorId.set(p.id, { jug: p, catClub: cc });
      }
      for (const v of vendidos) {
        if (v.club_codigo === cc.codigo) catJugPorId.set(v.id, { jug: v, catClub: cc });
      }
    }

    cuerpoHtml = `
      <div class="space-y-4">
        <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 class="font-display text-xl font-bold text-white">Carpeta de Seguimiento (Lista de Deseados)</h3>
            <p class="text-xs text-slate-400">
              Sigue la evolución, cláusula y contrato de jugadores y DTs. Recibes alertas si quedan libres, entran en su último año o reciben ofertas rivales.
            </p>
          </div>
          <span class="font-mono text-xs font-bold text-amber-300 tabular-nums shrink-0">${carpetaDeseados.length} en carpeta</span>
        </div>

        ${
          alertasCarpeta.length > 0
            ? `<div class="p-4 rounded-2xl bg-amber-950/30 border border-amber-500/40 space-y-2.5">
                <p class="text-xs font-bold text-amber-300">Alertas de Oportunidad y Competencia (${alertasCarpeta.length})</p>
                <div class="space-y-2">
                  ${alertasCarpeta
                    .map(
                      (al) => `
                      <div class="p-3 rounded-xl bg-canvas/70 border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                        <div>
                          <p class="font-semibold ${al.nivel === 'LIBRE' ? 'text-emerald-300' : al.nivel === 'OFERTA_RIVAL' ? 'text-rose-300' : 'text-sky-300'}">${esc(al.titulo)}</p>
                          <p class="text-slate-200 mt-0.5">${esc(al.detalle)}</p>
                        </div>
                        ${
                          al.jug && al.nivel === 'LIBRE'
                            ? `<button type="button" data-fichar-id="${esc(al.jug.id)}" class="btn-fichar min-h-[38px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0">Ofertar $0</button>`
                            : al.jug && al.nivel === 'PRECONTRATO'
                            ? `<button type="button" data-pre-jug="${esc(al.jug.id)}" class="btn-precontrato-mkt min-h-[38px] px-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold shrink-0">Pre-contrato $0</button>`
                            : al.item.tipo === 'JUGADOR' && al.jug
                            ? `<button type="button" data-ofertar-id="${esc(al.jug.id)}" class="btn-ofertar-jug min-h-[38px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold shrink-0">Ofertar</button>`
                            : al.item.tipo === 'CATALOGO' && al.item.club_codigo
                            ? `<button type="button" data-cat-jug="${esc(al.item.id)}" data-cat-club="${esc(al.item.club_codigo)}" class="btn-neg-cat min-h-[38px] px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-200 text-xs font-semibold shrink-0">Negociar</button>`
                            : ''
                        }
                      </div>`
                    )
                    .join('')}
                </div>
              </div>`
            : ''
        }

        ${
          carpetaDeseados.length === 0
            ? `<div class="p-8 rounded-2xl bg-surface border border-white/10 text-center text-sm text-slate-400">
                Todavía no guardaste jugadores ni entrenadores en tu Carpeta. Pulsa <strong>☆</strong> en cualquier ficha o tarjeta del mercado para seguirlo aquí.
              </div>`
            : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                ${carpetaDeseados
                  .map((item, idx) => {
                    const cKey = `carp_${idx}`;
                    if (item.tipo === 'DT') {
                      const persDt = PERSONALIDADES[asignarPersonalidadDtDefecto({ id: item.id, nombre: item.nombre })] || PERSONALIDADES.PROFESIONAL;
                      const dtEnMercado =
                        state.entrenadores.some((e) => e.id === item.id && e.en_mercado) ||
                        (!fichados.has(item.id) && item.id !== dtActual.id);
                      const puedeDt = dtEnMercado && club.presupuesto >= Number(item.valor || 0);
                      return `
                        <div class="p-4 rounded-2xl bg-surface border border-amber-500/30 flex flex-col justify-between gap-3">
                          <div class="space-y-1">
                            <div class="flex items-center justify-between gap-2">
                              <span class="text-[11px] font-bold text-amber-300">DIRECTOR TÉCNICO · ${estrellasTexto(item.estrellas || 3)}</span>
                              <button type="button" data-carp-tipo="DT" data-carp-id="${esc(item.id)}" data-carp-nom="${esc(item.nombre)}" class="btn-quitar-carpeta min-h-[34px] px-2.5 rounded-lg bg-panel hover:bg-rose-950/60 border border-white/10 text-[11px] text-rose-200">Quitar</button>
                            </div>
                            <p class="font-semibold text-white text-base truncate">${esc(item.nombre)}</p>
                            <p class="text-xs text-slate-400 truncate">${esc(item.club_nombre || 'Mercado')} · ${esc(item.pais || '')}</p>
                            <p class="text-[11px] ${persDt.color}">${esc(persDt.nombre)}</p>
                          </div>
                          <div class="flex items-center justify-between pt-2 border-t border-white/5 gap-2">
                            <span class="font-mono text-sm font-bold text-white tabular-nums">${formatoDinero(item.valor || 0)}</span>
                            ${
                              dtEnMercado
                                ? `<button type="button" data-dt-id="${esc(item.id)}" ${puedeDt ? '' : 'disabled'} class="btn-contratar-dt min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold">Contratar DT</button>`
                                : `<span class="text-[11px] text-slate-400">Ya contratado</span>`
                            }
                          </div>
                        </div>`;
                    }

                    if (item.tipo === 'CATALOGO') {
                      const catMatch = catJugPorId.get(item.id);
                      const yaFichado = fichados.has(item.id);
                      const catClub = catMatch?.catClub || (item.club_codigo ? catalogoClubPorCodigo(item.club_codigo) : null);
                      const jug = catMatch?.jug
                        ? normalizarAtributosJugador({ ...catMatch.jug, _esCatalogo: true })
                        : normalizarAtributosJugador({
                            id: item.id,
                            nombre: item.nombre,
                            posicion: item.posicion || 'MED',
                            media: item.media || 72,
                            valor: item.valor || 1000000,
                            edad: 24,
                            _esCatalogo: true,
                          });
                      if (catClub && !yaFichado) {
                        carpetaMapItems.set(cKey, { item: jug, catClub, esCatalogo: true });
                      }
                      const valorCat = jug.valor || calcularValorJugador(jug.media, jug.edad);
                      const clausCat = jug.clausula_rescision || calcularClausulaDefecto(valorCat, jug.media);
                      return `
                        <div class="p-4 rounded-2xl bg-surface border border-white/10 flex flex-col justify-between gap-3">
                          <div class="flex items-start justify-between gap-2">
                            <div class="min-w-0">
                              <p class="font-semibold text-white truncate">${esc(jug.nombre)}</p>
                              <p class="text-xs text-slate-400 tabular-nums">${esc(jug.posicion)} · ${jug.edad}a · ${esc(catClub?.nombre || item.club_nombre || 'Club Global')}</p>
                              <p class="text-[11px] text-slate-300 mt-1 tabular-nums">
                                <span class="${PERSONALIDADES[jug.personalidad]?.color || 'text-slate-300'}">${esc(PERSONALIDADES[jug.personalidad]?.nombre || '')}</span> · ${jug.virtudes.length}/${jug.max_ranuras_virtud}V
                              </p>
                              <p class="text-[11px] text-amber-300 font-mono tabular-nums mt-0.5">Cláus. ${formatoDinero(clausCat)}</p>
                            </div>
                            <div class="w-10 h-10 rounded-xl bg-panel border border-white/10 flex items-center justify-center font-mono text-sm font-bold text-emerald-400 shrink-0 tabular-nums">${jug.media}</div>
                          </div>
                          <div class="flex items-center justify-between pt-2 border-t border-white/5 gap-1.5">
                            <button type="button" data-carp-tipo="CATALOGO" data-carp-id="${esc(item.id)}" data-carp-nom="${esc(jug.nombre)}" class="btn-quitar-carpeta min-h-[38px] px-2.5 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-[11px] text-rose-200">Quitar</button>
                            <div class="flex items-center gap-1.5">
                              ${
                                yaFichado || !catClub
                                  ? `<span class="text-[11px] text-slate-400">Ya transferido</span>`
                                  : `<button type="button" data-carp-ficha="${esc(cKey)}" class="btn-ficha-carpeta-item min-h-[38px] px-2.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs text-slate-200">Ficha</button>
                                     <button type="button" data-cat-jug="${esc(jug.id)}" data-cat-club="${esc(catClub.codigo)}" class="btn-neg-cat min-h-[38px] px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-500/40 text-xs font-semibold text-emerald-200">Ofertar</button>`
                              }
                            </div>
                          </div>
                        </div>`;
                    }

                    const rawJug = jugPorId.get(item.id);
                    if (!rawJug || rawJug.retirado) {
                      return `
                        <div class="p-4 rounded-2xl bg-surface border border-white/10 flex items-center justify-between gap-2">
                          <div>
                            <p class="font-semibold text-white">${esc(item.nombre)}</p>
                            <p class="text-xs text-slate-400">Jugador retirado o no disponible.</p>
                          </div>
                          <button type="button" data-carp-tipo="JUGADOR" data-carp-id="${esc(item.id)}" data-carp-nom="${esc(item.nombre)}" class="btn-quitar-carpeta min-h-[38px] px-3 rounded-xl bg-panel border border-white/10 text-xs text-rose-200">Quitar</button>
                        </div>`;
                    }
                    const jug = normalizarAtributosJugador(rawJug);
                    const clubDueno = jug.club_id ? clubPorId.get(jug.club_id) : null;
                    const esMioCarp = jug.club_id === club.id;
                    const esLibreCarp = !jug.club_id && jug.en_mercado;
                    const puedePreCarp =
                      !esMioCarp &&
                      !esLibreCarp &&
                      clubDueno &&
                      Number(jug.anios_contrato || 2) <= 1 &&
                      !precontratosSet.has(jug.id) &&
                      !esJugadorPrestamoRecibido(jug, clubDueno);
                    carpetaMapItems.set(cKey, { item: jug, catClub: null, esCatalogo: false });
                    return `
                      <div class="p-4 rounded-2xl bg-surface border ${esLibreCarp ? 'border-emerald-500/45' : puedePreCarp ? 'border-sky-500/45' : 'border-white/10'} flex flex-col justify-between gap-3">
                        <div class="flex items-start justify-between gap-2">
                          <div class="min-w-0">
                            <p class="font-semibold text-white truncate">${esc(jug.nombre)}</p>
                            <p class="text-xs text-slate-400 tabular-nums">${esc(jug.posicion)} · ${jug.edad}a · ${esMioCarp ? 'Tu Club' : esc(clubDueno?.nombre || 'Agente Libre')}</p>
                            <p class="text-[11px] text-slate-300 mt-1 tabular-nums">
                              ${esLibreCarp ? '<strong class="text-emerald-300">Agente Libre ($0)</strong>' : `${jug.anios_contrato}a cto · Cláus. <strong class="text-amber-300">${formatoDinero(jug.clausula_rescision)}</strong>`}
                            </p>
                            <p class="text-[10px] text-slate-400 tabular-nums mt-0.5">
                              <span class="${PERSONALIDADES[jug.personalidad]?.color || 'text-slate-300'}">${esc(PERSONALIDADES[jug.personalidad]?.nombre || '')}</span> · ${jug.virtudes.length}/${jug.max_ranuras_virtud}V · ${formatoDinero(jug.salario)}/f
                            </p>
                          </div>
                          <div class="w-10 h-10 rounded-xl bg-panel border border-white/10 flex items-center justify-center font-mono text-sm font-bold text-emerald-400 shrink-0 tabular-nums">${jug.media}</div>
                        </div>
                        <div class="flex items-center justify-between pt-2 border-t border-white/5 gap-1.5">
                          <button type="button" data-carp-tipo="JUGADOR" data-carp-id="${esc(jug.id)}" data-carp-nom="${esc(jug.nombre)}" class="btn-quitar-carpeta min-h-[38px] px-2.5 rounded-xl bg-panel hover:bg-rose-950/60 border border-white/10 text-[11px] text-rose-200">Quitar</button>
                          <div class="flex items-center gap-1.5">
                            <button type="button" data-carp-ficha="${esc(cKey)}" class="btn-ficha-carpeta-item min-h-[38px] px-2.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-xs text-slate-200">Ficha</button>
                            ${
                              esMioCarp
                                ? `<span class="text-[11px] text-emerald-300 font-semibold px-2">En tu plantel</span>`
                                : esLibreCarp
                                ? `<button type="button" data-fichar-id="${esc(jug.id)}" class="btn-fichar min-h-[38px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">Ofertar $0</button>`
                                : `${puedePreCarp ? `<button type="button" data-pre-jug="${esc(jug.id)}" class="btn-precontrato-mkt min-h-[38px] px-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold">Pre-$0</button>` : ''}
                                   <button type="button" data-ofertar-id="${esc(jug.id)}" class="btn-ofertar-jug min-h-[38px] px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold">Ofertar</button>`
                            }
                          </div>
                        </div>
                      </div>`;
                  })
                  .join('')}
              </div>`
        }
      </div>
    `;
    state._carpetaMercadoMap = carpetaMapItems;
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

    const interesDt = calcularInteresMercadoDT(club);
    const ofertaDtPendMkt = obtenerDirectivaPresidente(club).oferta_dt_pendiente;
    const persDtActual = PERSONALIDADES[dtActual.personalidad] || PERSONALIDADES.PROFESIONAL;
    const visiblesDtMap = new Map();

    cuerpoHtml = `
      <div class="p-5 rounded-2xl bg-surface border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div class="space-y-1">
          <p class="text-xs text-emerald-400 font-semibold">Director Técnico Actual · ${esc(club.nombre)}</p>
          <h3 class="font-display text-2xl font-bold text-white">
            ${esc(dtActual.nombre)} <span class="font-mono text-amber-400 text-lg">${estrellasTexto(dtActual.estrellas)}</span>
          </h3>
          <p class="text-xs text-slate-300 tabular-nums">
            Personalidad: <strong class="${persDtActual.color}">${esc(persDtActual.nombre)}</strong> ·
            Estilo preferido: <strong class="text-white">${esc(ESTILOS_JUEGO[dtActual.estilo_preferido]?.nombre || 'Equilibrado')}</strong> ·
            Bono rendimiento: <strong class="text-emerald-400">+${dtBonoActual.rendimiento.toFixed(1)}</strong> (${club.estilo_juego === dtActual.estilo_preferido ? `+${ESTILO_AFINIDAD_BONO} por afinidad táctica` : 'cambia estilo para +0.8 extra'}) ·
            Cantera Sub-23: <strong class="text-amber-300">+${dtBonoActual.canteraExtraFijo}${dtBonoActual.canteraBonusProb > 0 ? '/+' + (dtBonoActual.canteraExtraFijo + 1) : ''} MED/año</strong>
          </p>
          <p class="text-xs text-slate-400 tabular-nums">
            Interés en tu DT: <strong class="${interesDt.color}">${esc(interesDt.etiqueta)}</strong>
            (${esc(interesDt.motivos.slice(0, 2).join(' · ') || 'Sin movimiento')})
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
        ofertaDtPendMkt
          ? `<div class="p-4 rounded-2xl bg-amber-950/35 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div class="space-y-0.5">
                <p class="text-[11px] font-semibold text-amber-300">Propuesta Vigente por tu Entrenador</p>
                <p class="text-sm font-bold text-white">${esc(ofertaDtPendMkt.club_nombre)} (${esc(ofertaDtPendMkt.pais)}) ofrece <span class="font-mono text-emerald-400 tabular-nums">+${formatoDinero(ofertaDtPendMkt.compensacion)}</span></p>
                <p class="text-xs text-slate-300">${esc(ofertaDtPendMkt.motivo)} · Si aceptas asume un DT Interino (2★).</p>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <button id="btn-mkt-dt-aceptar" type="button" class="min-h-[44px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold">Aceptar Venta</button>
                <button id="btn-mkt-dt-rechazar" type="button" class="min-h-[44px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold">Rechazar</button>
              </div>
            </div>`
          : ''
      }

      ${
        disponibles.length === 0
          ? `<div class="p-8 rounded-2xl bg-surface border border-white/10 text-center text-sm text-slate-400">No hay directores técnicos disponibles con ese filtro.</div>`
          : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              ${disponibles
                .map((dt) => {
                  visiblesDtMap.set(dt.id, dt);
                  const bono = ENTRENADOR_BONOS[dt.estrellas] || ENTRENADOR_BONOS[1];
                  const puedePagar = club.presupuesto >= dt.costo_fichaje;
                  const coincideEstilo = club.estilo_juego === dt.estilo_preferido;
                  const persDtKey = asignarPersonalidadDtDefecto(dt);
                  const persDt = PERSONALIDADES[persDtKey] || PERSONALIDADES.PROFESIONAL;
                  const enCarpDt = esObjetivoEnCarpeta('DT', dt.id, club);
                  return `
                    <div class="p-4 rounded-2xl bg-surface border ${enCarpDt ? 'border-amber-500/40' : 'border-white/10'} flex flex-col justify-between gap-3">
                      <div class="space-y-1.5">
                        <div class="flex items-center justify-between gap-2">
                          <span class="font-mono text-sm font-bold text-amber-400">${estrellasTexto(dt.estrellas)}</span>
                          <div class="flex items-center gap-1.5">
                            <span class="text-[11px] text-slate-400">${esc(bono.etiqueta)}</span>
                            <button type="button" data-carp-dt-id="${esc(dt.id)}" title="${enCarpDt ? 'Quitar de Carpeta' : 'Guardar DT en Carpeta'}" class="btn-toggle-carpeta-dt min-h-[30px] min-w-[30px] px-1.5 rounded-lg border text-xs font-bold ${
                              enCarpDt
                                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                                : 'bg-panel hover:bg-slate-700 border-white/10 text-slate-400 hover:text-white'
                            }">
                              ${enCarpDt ? '★' : '☆'}
                            </button>
                          </div>
                        </div>
                        <p class="font-semibold text-white text-base">${esc(dt.nombre)}</p>
                        <p class="text-[11px] text-slate-400">${esc(dt._clubOrigen)} · ${esc(dt._pais)}</p>
                        <p class="text-xs text-slate-300">
                          Estilo: <strong class="${coincideEstilo ? 'text-emerald-400' : 'text-white'}">${esc(ESTILOS_JUEGO[dt.estilo_preferido]?.nombre || dt.estilo_preferido)}</strong>
                          ${coincideEstilo ? ' (Afinidad +0.8)' : ''} · <span class="${persDt.color}">${esc(persDt.nombre)}</span>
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
    state._visiblesDtMap = visiblesDtMap;
  } else {
    const humanasTodas = state.ofertas
      .filter(
        (o) =>
          esOfertaHumana(o) &&
          (o.club_origen_id === club.id || o.club_ofertante_id === club.id)
      )
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

    const colaTodas = state.ofertas
      .filter((o) => !esOfertaHumana(o) && o.club_ofertante_id === club.id)
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));

    cuerpoHtml = `
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-xl font-bold text-white">Negociaciones Directas y Ofertas Recibidas</h3>
            <span class="text-[11px] text-slate-400">Expiran tras 2 fechas sin respuesta</span>
          </div>
          ${
            humanasTodas.length === 0
              ? `<p class="text-xs text-slate-400">No hay negociaciones directas ni ofertas recibidas activas.</p>`
              : `<div class="space-y-2.5">
                  ${humanasTodas
                    .map((o) => {
                      const jug = jugPorId.get(o.jugador_id);
                      const negAdv = obtenerNegociacionAvanzadaOferta(o.id);
                      const soyVendedor = o.club_origen_id === club.id;
                      const otroClub = clubPorId.get(soyVendedor ? o.club_ofertante_id : o.club_origen_id);
                      const montoVigente = Number(o.contraoferta_monto || o.monto_oferta || 0);
                      const ultimoEmisor = o.ultimo_emisor_club_id || o.club_ofertante_id;
                      const enCurso = o.estado === 'PENDIENTE' || o.estado === 'CONTRAOFERTA';
                      const esMiTurno = enCurso && ultimoEmisor !== club.id;
                      const jornadaExp = Number(o.jornada_expira || (o.jornada_creada || state.sala.jornada_actual) + 2);
                      const estColor =
                        o.estado === 'ACEPTADA' || o.estado === 'CONCRETADA'
                          ? 'text-emerald-400'
                          : o.estado === 'RECHAZADA' || o.estado === 'EXPIRADA'
                          ? 'text-rose-400'
                          : 'text-amber-300';
                      const rolLabel = negAdv?.subtipo === 'PRESTAMO'
                        ? (negAdv.club_cedente_id === club.id ? 'Receptor' : 'Cedente')
                        : negAdv?.subtipo === 'COPROPIEDAD'
                        ? 'Socio'
                        : soyVendedor ? 'Comprador' : 'Vendedor';

                      return `
                        <div class="p-3.5 rounded-xl bg-panel/70 border ${esMiTurno ? 'border-amber-500/45' : 'border-white/10'} space-y-2">
                          <div class="flex items-center justify-between gap-2">
                            <div class="min-w-0">
                              <p class="text-sm font-semibold text-white truncate flex flex-wrap items-center gap-1.5">
                                <span>${esc(jug?.nombre || 'Jugador')}</span>
                                ${o.es_clausula ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold text-amber-300">Cláusula Ejecutada</span>` : ''}
                                ${negAdv?.subtipo === 'PRESTAMO' ? `<span class="px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-500/40 text-[10px] font-bold text-sky-300">Préstamo ${negAdv.pct_sueldo_receptor}%</span>` : ''}
                                ${negAdv?.subtipo === 'COPROPIEDAD' ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold text-amber-200">Copropiedad ${negAdv.pct_pase}%</span>` : ''}
                              </p>
                              <p class="text-xs text-slate-400 truncate">
                                ${rolLabel}: ${esc(otroClub?.nombre || 'Club')} · <strong class="${estColor}">${esc(o.estado)}</strong>
                                ${enCurso ? ` · Expira J${jornadaExp}` : ''}
                              </p>
                            </div>
                            <span class="font-mono text-sm font-bold text-emerald-400 tabular-nums shrink-0">${negAdv?.subtipo === 'PRESTAMO' && montoVigente === 0 ? 'Cargo $0' : formatoDinero(montoVigente)}</span>
                          </div>
                          ${o.mensaje ? `<p class="text-[11px] text-slate-300">"${esc(o.mensaje)}"</p>` : ''}
                          ${
                            esMiTurno
                              ? `<div class="grid grid-cols-3 gap-1.5 pt-1">
                                  <button data-resp-id="${esc(o.id)}" data-accion="ACEPTAR" class="btn-resp-oferta min-h-[42px] px-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">Aceptar</button>
                                  <button data-contra-id="${esc(o.id)}" class="btn-contraofertar-oferta min-h-[42px] px-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold">Contraofertar</button>
                                  <button data-resp-id="${esc(o.id)}" data-accion="RECHAZAR" class="btn-resp-oferta min-h-[42px] px-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/30 text-rose-200 text-xs font-semibold">Rechazar</button>
                                </div>`
                              : enCurso
                              ? `<div class="flex items-center justify-between gap-2 pt-1">
                                  <span class="text-[11px] text-slate-400">Esperando respuesta rival...</span>
                                  <div class="flex items-center gap-1.5">
                                    ${
                                      !soyVendedor && jug
                                        ? `<button data-ofertar-id="${esc(jug.id)}" class="btn-ofertar-jug min-h-[38px] px-3 rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-amber-300 text-xs font-semibold">Subir Puja</button>`
                                        : ''
                                    }
                                    <button data-retirar-id="${esc(o.id)}" class="btn-retirar-oferta min-h-[38px] px-3 rounded-xl bg-canvas hover:bg-rose-950/60 border border-white/10 text-slate-300 hover:text-rose-200 text-xs font-semibold">Retirar</button>
                                  </div>
                                </div>`
                              : o.estado === 'ACEPTADA' && !soyVendedor
                              ? `<button data-concretar-id="${esc(o.id)}" class="btn-concretar-puja w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
                                  Concretar Compra y Editar Nombre
                                </button>`
                              : ''
                          }
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </section>

        <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-xl font-bold text-white">Ofertas y Cláusulas (Libres, CPU y Global)</h3>
            <span class="text-[11px] text-slate-400">Mejor postor al cierre / Cláusulas directas</span>
          </div>
          ${
            colaTodas.length === 0
              ? `<p class="text-xs text-slate-400">Aún no tienes ofertas en cola para el cierre de la fecha.</p>`
              : `<div class="space-y-2.5">
                  ${colaTodas
                    .map((o) => {
                      const tipo = o.tipo_objetivo || (o.club_origen_id ? 'CPU' : 'LIBRE');
                      const jug = o.jugador_id ? jugPorId.get(o.jugador_id) : null;
                      const extParts = String(o.codigo_externo_jugador || '').split('::');
                      const catCod = o.codigo_club_catalogo || (extParts.length >= 2 ? extParts[0] : '');
                      const catJugId = extParts.length >= 2 ? extParts.slice(1).join('::') : o.codigo_externo_jugador || '';
                      const catClub = catCod ? catalogoClubPorCodigo(catCod) : null;
                      const jugNombre = o.nombre_deseado || jug?.nombre || catClub?.jugadores?.find((x) => x.id === catJugId)?.nombre || 'Futbolista';
                      const origenNombre = tipo === 'LIBRE' ? 'Agente Libre' : tipo === 'CATALOGO' ? catClub?.nombre || catCod || 'Club Global' : clubPorId.get(o.club_origen_id)?.nombre || 'Club CPU';
                      const estColor =
                        o.estado === 'CONCRETADA'
                          ? 'text-emerald-400'
                          : o.estado === 'RECHAZADA' || o.estado === 'EXPIRADA'
                          ? 'text-rose-400'
                          : 'text-sky-300';

                      return `
                        <div class="p-3.5 rounded-xl bg-panel/70 border border-white/10 space-y-2">
                          <div class="flex items-center justify-between gap-2">
                            <div class="min-w-0">
                              <p class="text-sm font-semibold text-white truncate flex flex-wrap items-center gap-1.5">
                                <span>${esc(jugNombre)}</span>
                                ${o.es_clausula ? `<span class="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 text-[10px] font-bold text-amber-300">Cláusula Ejecutada</span>` : ''}
                              </p>
                              <p class="text-xs text-slate-400 truncate">
                                ${esc(origenNombre)} (${esc(tipo)}) · <strong class="${estColor}">${o.estado === 'PENDIENTE' ? 'EN COLA (CIERRE)' : esc(o.estado)}</strong>
                              </p>
                            </div>
                            <div class="text-right shrink-0 tabular-nums">
                              <p class="font-mono text-sm font-bold text-white">${tipo === 'LIBRE' ? 'Pase $0' : formatoDinero(o.monto_oferta)}</p>
                              ${o.salario_ofrecido ? `<p class="text-[11px] font-mono text-emerald-400">${formatoDinero(o.salario_ofrecido)}/f</p>` : ''}
                            </div>
                          </div>
                          ${o.mensaje ? `<p class="text-[11px] text-slate-300">${esc(o.mensaje)}</p>` : ''}
                          ${
                            o.estado === 'PENDIENTE'
                              ? `<div class="flex gap-2 pt-1">
                                  <button
                                    data-cola-tipo="${esc(tipo)}"
                                    data-cola-jug="${esc(tipo === 'CATALOGO' ? catJugId : o.jugador_id || '')}"
                                    data-cola-club="${esc(catCod)}"
                                    class="btn-editar-cola flex-1 min-h-[40px] rounded-xl bg-panel hover:bg-slate-700 border border-white/10 text-amber-300 text-xs font-semibold"
                                  >
                                    Editar / Subir Puja
                                  </button>
                                  <button data-retirar-id="${esc(o.id)}" class="btn-retirar-oferta min-h-[40px] px-3.5 rounded-xl bg-canvas hover:bg-rose-950/60 border border-white/10 text-slate-300 hover:text-rose-200 text-xs font-semibold">
                                    Retirar
                                  </button>
                                </div>`
                              : ''
                          }
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </section>
      </div>

      ${(() => {
        const pendVentana = obtenerTraspasosPendientesSala().filter(
          (t) => t.club_destino_id === club.id || t.club_origen_id === club.id
        );
        const precontratosMios = precontratosActivos.filter(
          (p) => p.club_destino_id === club.id || p.club_origen_id === club.id
        );
        const ventanaM = obtenerEstadoVentanaMercado();
        if (pendVentana.length === 0 && precontratosMios.length === 0) return '';
        return `
          <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="font-display text-xl font-bold text-white">Fichajes Programados y Pre-contratos ($0)</h3>
              <span class="text-xs text-amber-300">Próxima ventana: ${esc(ventanaM.proximaVentana)}</span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              ${pendVentana
                .map((tr) => {
                  const nomJ = tr.nombre_deseado || tr.cat_jugador?.nombre || jugPorId.get(tr.jugador_id)?.nombre || 'Refuerzo';
                  const esLlegada = tr.club_destino_id === club.id;
                  return `
                    <div class="p-3 rounded-xl bg-panel/70 border border-amber-500/30 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <p class="font-semibold text-white truncate">${esc(nomJ)}</p>
                        <p class="text-slate-400 truncate">${esLlegada ? 'Llega' : 'Sale'} en ${esc(tr.ventana_objetivo || ventanaM.proximaVentana)} · ${tr.anios_contrato || 3}a</p>
                      </div>
                      <span class="font-mono font-bold text-emerald-400 tabular-nums shrink-0">${formatoDinero(tr.monto || 0)}</span>
                    </div>`;
                })
                .join('')}
              ${precontratosMios
                .map((pc) => {
                  const esLlegada = pc.club_destino_id === club.id;
                  return `
                    <div class="p-3 rounded-xl bg-sky-950/25 border border-sky-500/30 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <p class="font-semibold text-white truncate">${esc(pc.nombre_deseado || pc.nombre_jugador)}</p>
                        <p class="text-sky-200 truncate">Pre-contrato $0 · ${esLlegada ? 'Llega' : 'Parte'} Temp. ${pc.temporada_llegada}</p>
                      </div>
                      <span class="font-mono font-bold text-sky-300 tabular-nums shrink-0">${pc.media} MED</span>
                    </div>`;
                })
                .join('')}
            </div>
          </section>`;
      })()}
      ${(() => {
        const prestamosMios = obtenerPrestamosActivosSala().filter(
          (p) => p.club_receptor_id === club.id || p.club_cedente_id === club.id
        );
        const copropMias = Object.values(obtenerCopropiedadesSala()).filter(
          (cp) => cp && (cp.club_federativo_id === club.id || cp.socio_id === club.id)
        );
        if (prestamosMios.length === 0 && copropMias.length === 0) return '';
        return `
          <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="font-display text-xl font-bold text-white">Préstamos Activos y Copropiedades</h3>
              <span class="text-xs text-slate-400 tabular-nums">${prestamosMios.length} préstamo(s) · ${copropMias.length} copropiedad(es)</span>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              ${prestamosMios
                .map((pr) => {
                  const soyRec = pr.club_receptor_id === club.id;
                  const otroNom = soyRec
                    ? pr.es_catalogo
                      ? catalogoClubPorCodigo(pr.cat_club_codigo)?.nombre || 'Exterior'
                      : clubPorId.get(pr.club_cedente_id)?.nombre || 'Cedente'
                    : clubPorId.get(pr.club_receptor_id)?.nombre || 'Receptor';
                  return `
                    <div class="p-3.5 rounded-xl bg-sky-950/25 border border-sky-500/30 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <p class="font-semibold text-white truncate">${esc(pr.jugador_nombre)}</p>
                        <p class="text-slate-300 truncate">${soyRec ? `Recibido de ${esc(otroNom)}` : `Cedido a ${esc(otroNom)}`} · ${pr.pct_sueldo_receptor}% sueldo</p>
                        <p class="text-[11px] text-emerald-300 tabular-nums">${pr.opcion_compra_monto > 0 ? `Opción: ${formatoDinero(pr.opcion_compra_monto)}` : 'Sin opción de compra'}</p>
                      </div>
                      ${
                        soyRec && pr.opcion_compra_monto > 0
                          ? `<button type="button" data-opcion-prest-id="${esc(pr.id)}" class="btn-ejecutar-opcion-mkt min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0">
                              Comprar
                            </button>`
                          : ''
                      }
                    </div>`;
                })
                .join('')}
              ${copropMias
                .map((cp) => {
                  const soyFed = cp.club_federativo_id === club.id;
                  const otroNom = clubPorId.get(soyFed ? cp.socio_id : cp.club_federativo_id)?.nombre || 'Club';
                  return `
                    <div class="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/30 flex items-center justify-between gap-2 text-xs">
                      <div class="min-w-0">
                        <p class="font-semibold text-white truncate">${esc(cp.jugador_nombre)}</p>
                        <p class="text-amber-200 truncate">Tuyo: ${soyFed ? cp.pct_federativo : cp.pct_socio}% · ${esc(otroNom)}: ${soyFed ? cp.pct_socio : cp.pct_federativo}%</p>
                      </div>
                      <button type="button" data-cop-jug-id="${esc(cp.jugador_id)}" class="btn-negociar-cop-mkt min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
                        ${soyFed ? 'Recomprar %' : 'Comprar Resto'}
                      </button>
                    </div>`;
                })
                .join('')}
            </div>
          </section>`;
      })()}
    `;
  }

  const ventanaBanner = obtenerEstadoVentanaMercado();
  root.innerHTML = `
    <div class="space-y-4">
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-display text-2xl font-bold text-white">Mercado Global, Préstamos y Copropiedad</h2>
          <p class="text-xs text-slate-400">
            Negocia todo el año · <strong class="${ventanaBanner.abierta ? 'text-emerald-400' : 'text-amber-300'}">${esc(ventanaBanner.nombreVentana)}</strong>${ventanaBanner.abierta ? ' (ejecución inmediata)' : ` · Acuerdos efectivos en ${esc(ventanaBanner.proximaVentana)}`}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2.5">
          <p class="font-mono text-xs sm:text-sm font-bold text-slate-300 tabular-nums">
            Rep ${repMiClub} · <span class="${club.presupuesto < 0 ? 'text-rose-400' : 'text-white'}">Caja: ${formatoDinero(club.presupuesto)}</span> · <span class="${disponibleClub < 0 ? 'text-rose-400' : 'text-emerald-400'}">Disp: ${formatoDinero(disponibleClub)}</span>
          </p>
          <button id="btn-mkt-chat" type="button" class="min-h-[40px] px-3.5 rounded-xl bg-panel hover:bg-slate-700 border border-amber-500/35 text-amber-300 text-xs font-semibold">
            Chat de Liga
          </button>
        </div>
      </div>

      ${
        alertasCarpeta.length > 0 && state.mercadoSubtab !== 'deseados'
          ? `<div class="p-3.5 rounded-2xl bg-amber-950/30 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div class="min-w-0">
                <p class="text-xs font-bold text-amber-300">Alertas en tu Carpeta de Seguimiento (${alertasCarpeta.length})</p>
                <p class="text-xs text-slate-200 truncate">${esc(alertasCarpeta[0].titulo)}: ${esc(alertasCarpeta[0].detalle)}</p>
              </div>
              <button id="btn-ir-carpeta-alerta" type="button" class="min-h-[40px] px-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
                Abrir Carpeta
              </button>
            </div>`
          : ''
      }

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
        <button data-subtab="deseados" class="btn-mkt-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          state.mercadoSubtab === 'deseados' ? 'bg-amber-500 text-slate-950 font-bold' : alertasCarpeta.length > 0 ? 'bg-amber-950/35 border border-amber-500/45 text-amber-200' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Carpeta (${carpetaDeseados.length})${alertasCarpeta.length > 0 ? ` · ${alertasCarpeta.length}!` : ''}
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

  const btnIrCarpetaAl = document.getElementById('btn-ir-carpeta-alerta');
  if (btnIrCarpetaAl) {
    btnIrCarpetaAl.onclick = () => {
      state.mercadoSubtab = 'deseados';
      renderMercado();
    };
  }

  const btnMktChat = document.getElementById('btn-mkt-chat');
  if (btnMktChat) {
    btnMktChat.onclick = () => {
      state.chatTipo = 'NEGOCIACION';
      abrirModalChatLiga(true);
    };
  }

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
      if (b.dataset.pos !== 'TODOS' && state.mercadoFiltroRol !== 'TODOS') {
        const rolesPos = ROLES_TACTICOS[b.dataset.pos] || [];
        if (!rolesPos.some((r) => r.clave === state.mercadoFiltroRol)) {
          state.mercadoFiltroRol = 'TODOS';
        }
      }
      renderMercado();
    };
  });

  document.querySelectorAll('.btn-mkt-oportunidad').forEach((b) => {
    b.onclick = () => {
      state.mercadoOportunidad = b.dataset.op;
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

  const selRol = document.getElementById('sel-mkt-rol');
  if (selRol) selRol.onchange = (e) => { state.mercadoFiltroRol = e.target.value; renderMercado(); };

  const selPresupuesto = document.getElementById('sel-mkt-presupuesto');
  if (selPresupuesto) selPresupuesto.onchange = (e) => { state.mercadoFiltroPresupuestoMax = e.target.value; renderMercado(); };

  const selVel = document.getElementById('sel-mkt-vel');
  if (selVel) selVel.onchange = (e) => { state.mercadoFiltroVelMin = Number(e.target.value); renderMercado(); };

  const selAlt = document.getElementById('sel-mkt-alt');
  if (selAlt) selAlt.onchange = (e) => { state.mercadoFiltroAltMin = Number(e.target.value); renderMercado(); };

  const selTec = document.getElementById('sel-mkt-tec');
  if (selTec) selTec.onchange = (e) => { state.mercadoFiltroTecMin = Number(e.target.value); renderMercado(); };

  const btnLimpiarFiltros = document.getElementById('btn-mkt-limpiar-filtros');
  if (btnLimpiarFiltros) {
    btnLimpiarFiltros.onclick = () => {
      state.mercadoFiltroOrigen = 'TODOS';
      state.mercadoFiltroPais = 'TODOS';
      state.mercadoFiltroPos = 'TODOS';
      state.mercadoFiltroDisponibilidad = 'TODOS';
      state.mercadoFiltroEdad = 'TODAS';
      state.mercadoFiltroMediaMin = 0;
      state.mercadoFiltroRol = 'TODOS';
      state.mercadoFiltroVelMin = 0;
      state.mercadoFiltroAltMin = 0;
      state.mercadoFiltroTecMin = 0;
      state.mercadoFiltroPresupuestoMax = 'TODOS';
      state.mercadoOportunidad = 'TODAS';
      state.mercadoBusqueda = '';
      renderMercado();
    };
  }

  document.querySelectorAll('.btn-visor-club').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      if (b.dataset.visorClub) abrirModalVisorClub(b.dataset.visorClub, 'info');
    };
  });

  document.querySelectorAll('.btn-visor-club-mkt').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      if (b.dataset.visorClub) abrirModalVisorClub(b.dataset.visorClub, 'plantel');
    };
  });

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

  document.querySelectorAll('.btn-toggle-carpeta').forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      const item = state._visiblesMercadoMap?.get(b.dataset.carpKey);
      if (!item) return;
      b.disabled = true;
      await toggleDeseadoCarpeta({
        tipo: item._esCatalogo ? 'CATALOGO' : 'JUGADOR',
        id: item.id,
        clubCodigo: item._catClub?.codigo || null,
        nombre: item.nombre,
        clubNombre: item._clubNombre || '',
        posicion: item.posicion,
        media: item.media,
        valor: item._esLibre ? 0 : item.valor,
        pais: item._pais || 'Argentina',
      });
    };
  });

  document.querySelectorAll('.btn-toggle-carpeta-dt').forEach((b) => {
    b.onclick = async (e) => {
      e.stopPropagation();
      const dt = state._visiblesDtMap?.get(b.dataset.carpDtId);
      if (!dt) return;
      b.disabled = true;
      await toggleDeseadoCarpeta({
        tipo: 'DT',
        id: dt.id,
        nombre: dt.nombre,
        clubNombre: dt._clubOrigen || '',
        estrellas: dt.estrellas || 3,
        valor: dt.costo_fichaje || 0,
        pais: dt._pais || 'Argentina',
      });
    };
  });

  document.querySelectorAll('.btn-quitar-carpeta').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      await toggleDeseadoCarpeta({
        tipo: b.dataset.carpTipo || 'JUGADOR',
        id: b.dataset.carpId,
        nombre: b.dataset.carpNom || 'Objetivo',
      });
    };
  });

  document.querySelectorAll('.btn-ficha-carpeta-item').forEach((b) => {
    b.onclick = () => {
      const entry = state._carpetaMercadoMap?.get(b.dataset.carpFicha);
      if (!entry) return;
      abrirModalFichaJugador(entry.item, { catClub: entry.catClub || null, esCatalogo: Boolean(entry.esCatalogo) });
    };
  });

  document.querySelectorAll('.btn-fichar').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      abrirModalCompraJugador(b.dataset.ficharId);
    };
  });

  document.querySelectorAll('.btn-precontrato-mkt').forEach((b) => {
    b.onclick = (e) => {
      e.stopPropagation();
      abrirModalPrecontrato(b.dataset.preJug);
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
  const btnMktDtAceptar = document.getElementById('btn-mkt-dt-aceptar');
  if (btnMktDtAceptar) btnMktDtAceptar.onclick = () => responderOfertaDt(true);
  const btnMktDtRechazar = document.getElementById('btn-mkt-dt-rechazar');
  if (btnMktDtRechazar) btnMktDtRechazar.onclick = () => responderOfertaDt(false);

  document.querySelectorAll('.btn-resp-oferta').forEach((b) => {
    b.onclick = () => responderOfertaRecibida(b.dataset.respId, b.dataset.accion);
  });

  document.querySelectorAll('.btn-contraofertar-oferta').forEach((b) => {
    b.onclick = () => abrirModalContraoferta(b.dataset.contraId);
  });

  document.querySelectorAll('.btn-retirar-oferta').forEach((b) => {
    b.onclick = () => retirarOfertaMercado(b.dataset.retirarId);
  });

  document.querySelectorAll('.btn-editar-cola').forEach((b) => {
    b.onclick = () => {
      const tipo = b.dataset.colaTipo;
      if (tipo === 'CATALOGO') {
        abrirModalNegociarCatalogoJugador(b.dataset.colaJug, b.dataset.colaClub);
      } else if (tipo === 'LIBRE') {
        abrirModalCompraJugador(b.dataset.colaJug);
      } else {
        abrirModalOfertarJugador(b.dataset.colaJug);
      }
    };
  });

  document.querySelectorAll('.btn-concretar-puja').forEach((b) => {
    b.onclick = () => concretarCompraOfertaAceptada(b.dataset.concretarId);
  });

  document.querySelectorAll('.btn-ejecutar-opcion-mkt').forEach((b) => {
    b.onclick = async () => {
      b.disabled = true;
      await ejecutarOpcionCompraPrestamo(b.dataset.opcionPrestId);
    };
  });

  document.querySelectorAll('.btn-negociar-cop-mkt').forEach((b) => {
    b.onclick = () => abrirModalCopropiedadJugador(b.dataset.copJugId, { modo: 'COMPRAR_PCT' });
  });
}

// ============================================================================
// VISTA UNIFICADA DE CLUB (FINANZAS + ESTADIO + EDITOR)
// ============================================================================
function renderClub() {
  const root = document.getElementById('view-club');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!root || !club) return;

  const subtab = ['finanzas', 'estadio', 'editor'].includes(state.clubSubtab) ? state.clubSubtab : 'finanzas';
  state.clubSubtab = subtab;
  const disponible = calcularPresupuestoDisponible(club);
  const capEst = capacidadEstadioClub(club);

  root.innerHTML = `
    <div class="space-y-4">
      <div class="p-4 sm:p-5 rounded-2xl bg-surface border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div class="flex items-center gap-3 min-w-0">
          ${renderEscudoHTML(club, 'w-11 h-11 shrink-0')}
          <div class="min-w-0">
            <h2 class="font-display text-2xl font-bold text-white truncate">${esc(club.nombre)}</h2>
            <p class="text-xs text-slate-400 truncate tabular-nums">
              Pres. ${esc(club.manager_nombre || 'Presidente')} · ${esc(club.estadio)} (${capEst.toLocaleString('es-AR')} esp.)
            </p>
          </div>
        </div>
        <div class="text-left sm:text-right font-mono tabular-nums shrink-0">
          <p class="text-xs ${club.presupuesto < 0 ? 'text-rose-400' : 'text-white'}">Caja: <strong>${formatoDinero(club.presupuesto)}</strong></p>
          <p class="text-xs ${disponible < 0 ? 'text-rose-400' : 'text-emerald-400'}">Disponible: <strong>${formatoDinero(disponible)}</strong></p>
        </div>
      </div>

      <div class="flex gap-2 overflow-x-auto no-scrollbar">
        <button data-club-subtab="finanzas" class="btn-club-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          subtab === 'finanzas' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Finanzas y Sponsors
        </button>
        <button data-club-subtab="estadio" class="btn-club-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          subtab === 'estadio' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Estadio e Incentivos
        </button>
        <button data-club-subtab="editor" class="btn-club-subtab min-h-[44px] px-4 rounded-xl text-xs font-semibold shrink-0 ${
          subtab === 'editor' ? 'bg-emerald-600 text-white' : 'bg-surface border border-white/10 text-slate-300'
        }">
          Editor, DT e Hitos
        </button>
      </div>

      <div id="club-tab-host"></div>
    </div>
  `;

  document.querySelectorAll('.btn-club-subtab').forEach((b) => {
    b.onclick = () => {
      state.clubSubtab = b.dataset.clubSubtab;
      renderClub();
    };
  });

  if (subtab === 'finanzas') {
    renderFinanzas('#club-tab-host', 'FINANZAS');
  } else if (subtab === 'estadio') {
    renderFinanzas('#club-tab-host', 'ESTADIO');
  } else {
    renderEditorClub('#club-tab-host');
  }
}

// ============================================================================
// VISTA DE FINANZAS, ESTADIO Y PATROCINIOS
// ============================================================================
function renderFinanzas(targetSelector = '#club-tab-host', modoVista = 'FINANZAS') {
  const root = document.querySelector(targetSelector) || document.getElementById('club-tab-host') || document.getElementById('view-club');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!root || !club) return;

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

  const dirClub = obtenerDirectivaPresidente(club);
  const incentivos = obtenerIncentivosClub(club);
  const filialAct = estCfg.filial || null;
  const cedidosFilial = dirClub.cedidos_a_filial
    .map((id) => state.jugadores.find((j) => j.id === id))
    .filter(Boolean);
  const prestamosRecibidos = (filialAct?.prestamos_recibidos_ids || [])
    .map((id) => state.jugadores.find((j) => j.id === id && j.club_id === club.id && !j.retirado))
    .filter(Boolean);

  const disponibleFin = calcularPresupuestoDisponible(club);
  const comprometidoFin = Math.max(0, club.presupuesto - disponibleFin);

  const secResumenEconomico = `
      <section class="p-5 rounded-2xl bg-surface border border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <p class="text-xs text-slate-400">Caja / Disponible</p>
          <p class="font-mono text-2xl font-bold ${club.presupuesto < 0 ? 'text-rose-400' : 'text-emerald-400'} tabular-nums mt-0.5">${formatoDinero(club.presupuesto)}</p>
          <p class="text-[11px] font-mono ${disponibleFin < 0 ? 'text-rose-300' : 'text-slate-300'} tabular-nums mt-0.5">
            Disp: <strong>${formatoDinero(disponibleFin)}</strong>${comprometidoFin > 0 ? ` (-${formatoDinero(comprometidoFin)} pujas)` : ''}
          </p>
          ${
            dirClub.crisis_financiera
              ? `<p class="text-[11px] text-rose-300 mt-0.5">Crisis activa (${dirClub.fechas_negativo}f en rojo)</p>`
              : dirClub.fechas_negativo > 0
              ? `<p class="text-[11px] text-amber-300 mt-0.5">${dirClub.fechas_negativo}/3 fechas negativas</p>`
              : ''
          }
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
  `;

  const secPatrociniosYFiliales = `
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

      <!-- Convenios de Clubes Filiales -->
      <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="font-display text-2xl font-bold text-white">Convenios de Clubes Filiales</h2>
            <p class="text-xs text-slate-400">
              Asóciate como filial de un club grande (ingreso anual + cesiones gratis) o crea un filial menor para foguear juveniles Sub-22.
            </p>
          </div>
          ${
            filialAct
              ? `<button id="btn-rescindir-filial" class="min-h-[40px] px-3.5 rounded-xl bg-rose-950/50 hover:bg-rose-900/60 border border-rose-500/35 text-rose-200 text-xs font-semibold">
                  Finalizar Convenio
                </button>`
              : ''
          }
        </div>

        ${
          filialAct
            ? `<div class="p-4 rounded-2xl bg-panel/70 border border-emerald-500/35 space-y-3">
                <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p class="text-xs font-semibold text-emerald-400">${filialAct.tipo === 'FILIAL_DE' ? 'Filial de Club Grande' : 'Club Filial Menor Propio'} · ${esc(filialAct.partner_pais)}</p>
                    <h3 class="font-display text-xl font-bold text-white">${esc(filialAct.partner_nombre)}</h3>
                    <p class="text-xs text-slate-300 tabular-nums mt-0.5">
                      ${
                        filialAct.tipo === 'FILIAL_DE'
                          ? `Canon anual recibido: <strong class="text-emerald-400">+${formatoDinero(filialAct.canon_anual)}</strong> · Cesiones activas: ${prestamosRecibidos.length}/2`
                          : `Costo anual mantenimiento: <strong class="text-rose-300">-${formatoDinero(filialAct.canon_anual)}</strong> · Juveniles fogueándose: ${cedidosFilial.length}/4`
                      }
                    </p>
                  </div>
                  ${
                    filialAct.tipo === 'FILIAL_DE'
                      ? `<button id="btn-pedir-cesion-filial" ${prestamosRecibidos.length >= 2 ? 'disabled' : ''} class="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold shrink-0">
                          ${prestamosRecibidos.length >= 2 ? 'Cupo 2/2 Completo' : 'Pedir Juvenil Cedido Gratis'}
                        </button>`
                      : `<button id="btn-ir-plantilla-filial" class="min-h-[44px] px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-semibold shrink-0">
                          Enviar Juveniles en Plantilla →
                        </button>`
                  }
                </div>
              </div>`
            : `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div class="p-4 rounded-2xl bg-panel/60 border border-white/10 space-y-2.5">
                  <p class="text-xs font-semibold text-emerald-400">Ser Filial de un Club Grande (+Canon anual + 2 cesiones gratis)</p>
                  <div class="space-y-2">
                    ${FILIAL_PARTNERS_GRANDES.map(
                      (p) => `
                      <div class="p-3 rounded-xl bg-canvas/80 border border-white/5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p class="font-semibold text-white">${esc(p.nombre)}</p>
                          <p class="text-[11px] text-slate-400">${esc(p.pais)} · ${esc(p.nivel)}</p>
                        </div>
                        <button data-filial-tipo="FILIAL_DE" data-filial-cod="${esc(p.codigo)}" class="btn-firmar-filial min-h-[40px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold tabular-nums shrink-0">
                          +${formatoDinero(p.canon)}/año
                        </button>
                      </div>`
                    ).join('')}
                  </div>
                </div>
                <div class="p-4 rounded-2xl bg-panel/60 border border-white/10 space-y-2.5">
                  <p class="text-xs font-semibold text-amber-300">Crear Club Filial Menor (Envía hasta 4 Sub-22 · +1500' virt./año)</p>
                  <div class="space-y-2">
                    ${FILIAL_PARTNERS_MENORES.map(
                      (p) => `
                      <div class="p-3 rounded-xl bg-canvas/80 border border-white/5 flex items-center justify-between gap-2 text-xs">
                        <div>
                          <p class="font-semibold text-white">${esc(p.nombre)}</p>
                          <p class="text-[11px] text-slate-400">${esc(p.pais)} · ${esc(p.nivel)}</p>
                        </div>
                        <button data-filial-tipo="TIENE_FILIAL" data-filial-cod="${esc(p.codigo)}" ${club.presupuesto < p.costoAnual ? 'disabled' : ''} class="btn-firmar-filial min-h-[40px] px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 font-bold tabular-nums shrink-0">
                          -${formatoDinero(p.costoAnual)}/año
                        </button>
                      </div>`
                    ).join('')}
                  </div>
                </div>
              </div>`
        }
      </section>
  `;

  const secEstadioEIncentivos = `
      <!-- Incentivos por Objetivos del Presidente -->
      <section class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
        <div>
          <h2 class="font-display text-2xl font-bold text-white">Premios e Incentivos por Objetivos</h2>
          <p class="text-xs text-slate-400">
            Cumplir el objetivo y pagar el premio eleva ánimo, moral de la hinchada y reputación. Fallar o no tener fondos para pagar genera malestar en el vestuario.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label for="inc-ascenso" class="block text-xs font-semibold text-slate-300 mb-1">Premio Ascenso ($)</label>
            <input id="inc-ascenso" type="number" step="50000" min="0" value="${incentivos.ascenso}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
          </div>
          <div>
            <label for="inc-copas" class="block text-xs font-semibold text-slate-300 mb-1">Playoffs / Copas Int. ($)</label>
            <input id="inc-copas" type="number" step="50000" min="0" value="${incentivos.copas}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
          </div>
          <div>
            <label for="inc-titulo" class="block text-xs font-semibold text-slate-300 mb-1">Premio Título Campeón ($)</label>
            <input id="inc-titulo" type="number" step="100000" min="0" value="${incentivos.titulo}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
          </div>
          <div>
            <label for="inc-clasicos" class="block text-xs font-semibold text-slate-300 mb-1">Premio Clásicos Ganados ($)</label>
            <input id="inc-clasicos" type="number" step="50000" min="0" value="${incentivos.clasicos}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 font-mono text-sm text-white" />
          </div>
        </div>
        <div class="flex justify-end">
          <button id="btn-guardar-incentivos" class="min-h-[44px] px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
            Guardar Premios al Plantel
          </button>
        </div>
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
  `;

  const secPremiosYMovs = `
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
  `;

  root.innerHTML =
    modoVista === 'ESTADIO'
      ? `<div class="space-y-5">${secEstadioEIncentivos}</div>`
      : `<div class="space-y-5">${secResumenEconomico}${secPatrociniosYFiliales}${secPremiosYMovs}</div>`;

  document.querySelectorAll('.btn-firmar-sponsor').forEach((btn) => {
    btn.onclick = () => firmarPatrocinio(btn.dataset.sponsorId);
  });

  document.querySelectorAll('.btn-mejorar-estadio').forEach((btn) => {
    btn.onclick = () => iniciarObraEstadio(btn.dataset.obraArea);
  });

  document.querySelectorAll('.btn-firmar-filial').forEach((btn) => {
    btn.onclick = async () => {
      btn.disabled = true;
      await negociarConvenioFilial(btn.dataset.filialTipo, btn.dataset.filialCod);
    };
  });

  const btnPedirCesion = document.getElementById('btn-pedir-cesion-filial');
  if (btnPedirCesion) {
    btnPedirCesion.onclick = async () => {
      btnPedirCesion.disabled = true;
      await pedirCesionGratuitaFilial();
    };
  }

  const btnIrPlFilial = document.getElementById('btn-ir-plantilla-filial');
  if (btnIrPlFilial) {
    btnIrPlFilial.onclick = () => {
      state.tab = 'plantilla';
      state.plantillaSubtab = 'equipo';
      renderizarTodo();
    };
  }

  const btnRescindirFilial = document.getElementById('btn-rescindir-filial');
  if (btnRescindirFilial) {
    btnRescindirFilial.onclick = async () => {
      btnRescindirFilial.disabled = true;
      await rescindirConvenioFilial();
    };
  }

  const btnGuardarInc = document.getElementById('btn-guardar-incentivos');
  if (btnGuardarInc) {
    btnGuardarInc.onclick = async () => {
      btnGuardarInc.disabled = true;
      await guardarIncentivosClub({
        ascenso: document.getElementById('inc-ascenso')?.value,
        copas: document.getElementById('inc-copas')?.value,
        titulo: document.getElementById('inc-titulo')?.value,
        clasicos: document.getElementById('inc-clasicos')?.value,
      });
    };
  }
}

// ============================================================================
// EDITOR TOTAL DEL CLUB (DATOS + DT + ESCUDO 100x100 BASE64 + EQUIPACIÓN SVG)
// ============================================================================
function renderEditorClub(targetSelector = '#club-tab-host') {
  const root = document.querySelector(targetSelector) || document.getElementById('club-tab-host') || document.getElementById('view-club');
  const club = state.clubes.find((c) => c.id === state.miClubId);
  if (!root || !club) return;

  const dtActual = normalizarEntrenadorClub(club);
  if (!state.editorDraft || state.editorDraft.id !== club.id) {
    state.editorDraft = JSON.parse(
      JSON.stringify({
        id: club.id,
        nombre: club.nombre,
        manager_nombre: club.manager_nombre || 'Presidente',
        dt_nombre: dtActual.nombre,
        dt_personalidad: dtActual.personalidad || 'PROFESIONAL',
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
  const hitosEd = obtenerDirectivaPresidente(club).hitos_presidente;
  const tamanoKB = d.escudo_base64 ? (Math.round((d.escudo_base64.length * 0.75) / 102.4) / 10).toFixed(1) : null;
  const ordenPosEd = { POR: 1, DEF: 2, MED: 3, DEL: 4 };
  const jugadoresEd = state.jugadores
    .filter((j) => j.club_id === club.id && !j.retirado)
    .map(normalizarAtributosJugador)
    .sort((a, b) => Number(b.titular) - Number(a.titular) || (ordenPosEd[a.posicion] || 9) - (ordenPosEd[b.posicion] || 9) || b.media - a.media);

  root.innerHTML = `
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <section class="lg:col-span-5 space-y-5">
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-4">
          <div class="flex items-center gap-3 border-b border-white/10 pb-3">
            <div id="preview-escudo-box" class="w-12 h-12 rounded-xl bg-panel border border-white/10 flex items-center justify-center p-1 overflow-hidden">
              ${renderEscudoHTML(d, 'w-full h-full')}
            </div>
            <div class="min-w-0">
              <h2 id="preview-nombre" class="font-display text-2xl font-bold text-white truncate">${esc(d.nombre)}</h2>
              <p id="preview-sub" class="text-xs text-slate-400 truncate">Pres. ${esc(d.manager_nombre)} · DT ${esc(d.dt_nombre || dtActual.nombre)} (${dtActual.estrellas}★) · ${esc(d.estadio)}</p>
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
        </div>

        <!-- Registro Permanente de Hitos del Presidente -->
        <div class="p-5 rounded-2xl bg-surface border border-white/10 space-y-3">
          <div class="flex items-center justify-between gap-2">
            <h3 class="font-display text-xl font-bold text-white">Hitos del Presidente</h3>
            <span class="font-mono text-xs text-amber-300 tabular-nums">${hitosEd.titulos.length} Tít. · ${hitosEd.ascensos.length} Asc.</span>
          </div>
          <div class="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
            <div class="p-3 rounded-xl bg-panel/60 border border-white/5">
              <p class="text-[11px] text-slate-400">Venta Récord</p>
              <p class="font-semibold text-emerald-400 truncate mt-0.5">
                ${hitosEd.venta_record ? `${esc(hitosEd.venta_record.jugador)} (${formatoDinero(hitosEd.venta_record.monto)})` : 'Sin registros'}
              </p>
            </div>
            <div class="p-3 rounded-xl bg-panel/60 border border-white/5">
              <p class="text-[11px] text-slate-400">Compra Récord</p>
              <p class="font-semibold text-amber-300 truncate mt-0.5">
                ${hitosEd.compra_record ? `${esc(hitosEd.compra_record.jugador)} (${formatoDinero(hitosEd.compra_record.monto)})` : 'Sin registros'}
              </p>
            </div>
          </div>
          ${
            hitosEd.titulos.length > 0 || hitosEd.ascensos.length > 0
              ? `<div class="space-y-1.5 text-xs">
                  ${hitosEd.titulos
                    .slice(0, 4)
                    .map((t) => `<p class="text-amber-200">🏆 ${esc(t.competicion)} (Temp. ${t.temporada} · ${esc(t.club)})</p>`)
                    .join('')}
                  ${hitosEd.ascensos
                    .slice(0, 4)
                    .map((a) => `<p class="text-emerald-300">⬆ Ascenso a ${esc(a.categoria)} (Temp. ${a.temporada} · ${esc(a.club)})</p>`)
                    .join('')}
                </div>`
              : `<p class="text-xs text-slate-400">Tu vitrina presidencial acumulará aquí títulos, ascensos y logros permanentes.</p>`
          }
          ${
            hitosEd.logros.length > 0
              ? `<div class="pt-2 border-t border-white/5 space-y-1">
                  ${hitosEd.logros
                    .slice(0, 6)
                    .map((l) => `<p class="text-[11px] text-slate-300">• <strong class="text-white">${esc(l.titulo)}</strong>${l.detalle ? ` (${esc(l.detalle)})` : ''}</p>`)
                    .join('')}
                </div>`
              : ''
          }
        </div>
      </section>

      <section class="lg:col-span-7 p-5 rounded-2xl bg-surface border border-white/10 space-y-5">
        <h3 class="font-display text-2xl font-bold text-white">Editor Total del Club</h3>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Nombre del Club</label>
            <input id="ed-nombre" type="text" value="${esc(d.nombre)}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Nombre del Presidente</label>
            <input id="ed-manager" type="text" value="${esc(d.manager_nombre)}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Director Técnico (${dtActual.estrellas}★)</label>
            <input id="ed-dt-nombre" type="text" maxlength="42" value="${esc(d.dt_nombre || dtActual.nombre)}" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">Personalidad del DT</label>
            <select id="ed-dt-personalidad" class="w-full min-h-[44px] px-3 rounded-xl bg-canvas border border-white/15 text-sm text-white">
              ${renderOptionsPersonalidad(d.dt_personalidad || dtActual.personalidad)}
            </select>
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

        <div class="pt-4 border-t border-white/10 space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h4 class="font-display text-lg font-bold text-white">Renombrar Jugadores del Plantel (${jugadoresEd.length})</h4>
              <p class="text-[11px] text-slate-400">Edición siempre habilitada para personalizar nombres en cualquier momento.</p>
            </div>
            <button id="btn-guardar-nombres-jug" type="button" class="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0">
              Guardar Nombres de Jugadores
            </button>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
            ${jugadoresEd
              .map(
                (j) => `
                <div class="flex items-center gap-2 p-2 rounded-xl bg-canvas border border-white/10">
                  <span class="font-mono text-[11px] font-bold w-8 text-center ${j.titular ? 'text-emerald-400' : 'text-slate-400'} shrink-0">${esc(j.posicion)}</span>
                  <input
                    type="text"
                    maxlength="42"
                    data-jug-id="${esc(j.id)}"
                    data-orig-nombre="${esc(j.nombre)}"
                    value="${esc(j.nombre)}"
                    class="inp-ed-jug-nombre flex-1 min-w-0 min-h-[40px] px-2.5 rounded-lg bg-panel/70 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                  <span class="font-mono text-[11px] text-slate-400 w-6 text-right tabular-nums shrink-0">${j.media}</span>
                </div>`
              )
              .join('')}
          </div>
        </div>
      </section>
    </div>
  `;

  const refrescarPreviewSVG = () => {
    document.getElementById('preview-nombre').textContent = d.nombre;
    document.getElementById('preview-sub').textContent = `Pres. ${d.manager_nombre} · DT ${d.dt_nombre || dtActual.nombre} (${dtActual.estrellas}★) · ${d.estadio}`;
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
  document.getElementById('ed-manager').oninput = (e) => {
    d.manager_nombre = e.target.value;
    refrescarPreviewSVG();
  };
  document.getElementById('ed-dt-nombre').oninput = (e) => {
    d.dt_nombre = e.target.value;
    refrescarPreviewSVG();
  };
  document.getElementById('ed-dt-personalidad').onchange = (e) => {
    d.dt_personalidad = e.target.value;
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
    const dtNombreLimpio = (d.dt_nombre || '').trim().slice(0, 42) || dtActual.nombre;
    const dtPersLimpia = PERSONALIDADES[d.dt_personalidad] ? d.dt_personalidad : dtActual.personalidad;
    await db.actualizarPorId('clubes', club.id, {
      nombre: d.nombre.trim() || club.nombre,
      manager_nombre: d.manager_nombre.trim() || club.manager_nombre || 'Presidente',
      dt_nombre: dtNombreLimpio,
      dt_personalidad: dtPersLimpia,
      entrenador: { ...dtActual, nombre: dtNombreLimpio, personalidad: dtPersLimpia },
      estadio: d.estadio.trim() || club.estadio,
      apodo_hinchada: d.apodo_hinchada.trim() || club.apodo_hinchada,
      escudo_base64: d.escudo_base64,
      colores: d.colores,
    });
    state.editorDraft = null;
    await abrirSala(state.sala.id);
    toast('Identidad, DT y equipaciones del club guardadas');
  };

  const btnGuardarNombresJug = document.getElementById('btn-guardar-nombres-jug');
  if (btnGuardarNombresJug) {
    btnGuardarNombresJug.onclick = async () => {
      const cambios = [];
      document.querySelectorAll('.inp-ed-jug-nombre').forEach((inp) => {
        const jugId = inp.dataset.jugId;
        const orig = inp.dataset.origNombre || '';
        const limpio = String(inp.value || '').trim().slice(0, 42);
        if (jugId && limpio && limpio !== orig) {
          cambios.push({ id: jugId, nombre: limpio });
        }
      });
      if (cambios.length === 0) {
        toast('No hay cambios en los nombres de los jugadores.');
        return;
      }
      btnGuardarNombresJug.disabled = true;
      await db.actualizarLote('jugadores', cambios);
      await abrirSala(state.sala.id);
      toast(`Actualizados ${cambios.length} nombre${cambios.length === 1 ? '' : 's'} del plantel`);
    };
  }
}

// ============================================================================
// MODAL DE CHAT DE LA LIGA EN TIEMPO REAL (chat_liga)
// ============================================================================
function actualizarBotonChatHeader() {
  const btn = document.getElementById('btn-chat-liga');
  const badge = document.getElementById('chat-unread-badge');
  const drawer = document.getElementById('chat-drawer');
  if (drawer) drawer.classList.add('hidden');
  if (!btn || !badge) return;

  if (!state.sala) {
    btn.classList.add('hidden');
    badge.classList.add('hidden');
    state.chatAbierto = false;
    state.chatNoLeidos = 0;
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

function abrirModalChatLiga(enfocarInput = true) {
  if (!state.sala) return;
  state.chatAbierto = true;
  state.chatNoLeidos = 0;
  actualizarBotonChatHeader();
  renderChatModalSiAbierto(enfocarInput);
}

function toggleChatDrawer(forzarEstado = null) {
  if (forzarEstado === false) {
    if (state.chatAbierto) cerrarModal();
    return;
  }
  abrirModalChatLiga(true);
}

function renderListaMensajesChatHTML() {
  if (!state.chatMensajes || state.chatMensajes.length === 0) {
    return `
      <div class="py-10 text-center text-xs text-slate-400 px-3">
        Aún no hay mensajes en esta liga. Saluda a los demás presidentes o propón un fichaje.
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
          <div class="max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs border ${
            esMio
              ? 'bg-emerald-950/70 border-emerald-500/35 text-slate-100'
              : esNeg
              ? 'bg-amber-950/45 border-amber-500/35 text-slate-100'
              : 'bg-panel/90 border-white/10 text-slate-100'
          }">
            <div class="flex items-center flex-wrap gap-1.5 mb-0.5 text-[10px]">
              <span class="font-semibold ${esMio ? 'text-emerald-300' : 'text-white'}">${esc(m.autor_nombre || 'Presidente')}</span>
              ${
                clubValido
                  ? `<button type="button" data-chat-club="${esc(m.club_id)}" class="btn-chat-club text-slate-400 hover:text-emerald-300 underline decoration-white/20 underline-offset-2">${esc(m.club_nombre)}</button>`
                  : `<span class="text-slate-400">${esc(m.club_nombre || 'Sin club')}</span>`
              }
              ${esNeg ? `<span class="text-amber-300 font-semibold">· Fichaje</span>` : ''}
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

function renderChatModalSiAbierto(enfocarInput = false) {
  if (!state.sala || !state.chatAbierto) return;

  const humanos = state.clubes.filter((c) => c.es_humano).length;
  const miClub = state.clubes.find((c) => c.id === state.miClubId);

  const html = `
    <div class="space-y-3">
      <div class="flex items-center justify-between gap-2 border-b border-white/10 pb-3">
        <div class="min-w-0">
          <h3 class="font-display text-2xl font-bold text-white truncate">Chat de la Liga · ${esc(state.sala.codigo)}</h3>
          <p class="text-xs text-slate-400 truncate">
            ${humanos} presidente(s) humano(s)${miClub ? ` · ${esc(miClub.nombre)}` : ''}
          </p>
        </div>
        <button id="btn-cerrar-chat" type="button" class="min-h-[44px] min-w-[44px] rounded-xl bg-panel hover:bg-slate-700 text-slate-300 text-sm shrink-0">✕</button>
      </div>

      <div class="flex items-center gap-2">
        <button type="button" data-chat-tipo="MENSAJE" class="btn-chat-tipo flex-1 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
          state.chatTipo === 'MENSAJE' ? 'bg-emerald-600 text-white' : 'bg-panel text-slate-300 hover:text-white'
        }">
          Charla General
        </button>
        <button type="button" data-chat-tipo="NEGOCIACION" class="btn-chat-tipo flex-1 min-h-[40px] rounded-xl text-xs font-semibold transition-colors ${
          state.chatTipo === 'NEGOCIACION' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-panel text-slate-300 hover:text-white'
        }">
          Negociar Fichaje
        </button>
      </div>

      <div id="chat-messages-list" class="p-3 rounded-xl border border-white/10 space-y-2.5 h-[46vh] overflow-y-auto bg-canvas/60">
        ${renderListaMensajesChatHTML()}
      </div>

      <form id="form-chat-liga" class="flex items-center gap-2">
        <input
          id="chat-input-msg"
          type="text"
          maxlength="400"
          autocomplete="off"
          value="${esc(state.chatDraft || '')}"
          placeholder="${state.chatTipo === 'NEGOCIACION' ? 'Propón un fichaje, contraoferta o intercambio...' : 'Escribe un mensaje a los presidentes de la liga...'}"
          class="flex-1 min-h-[44px] px-3.5 rounded-xl bg-canvas border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
        />
        <button type="submit" class="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shrink-0">
          Enviar
        </button>
      </form>
    </div>
  `;

  abrirModal(html, { ancho: 'wide', esChat: true });

  const listEl = document.getElementById('chat-messages-list');
  if (listEl) listEl.scrollTop = listEl.scrollHeight;
  enlazarEventosListaChat();

  document.getElementById('btn-cerrar-chat').onclick = cerrarModal;
  document.querySelectorAll('.btn-chat-tipo').forEach((btn) => {
    btn.onclick = () => {
      state.chatTipo = btn.dataset.chatTipo;
      renderChatModalSiAbierto(true);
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
    autor_nombre: miClub?.manager_nombre || 'Presidente',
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
    if (state.chatAbierto) renderChatModalSiAbierto(true);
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
      renderChatModalSiAbierto(false);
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
    btnChat.onclick = () => abrirModalChatLiga(true);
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

  await hidratarLocalDB();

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
