/**
 * Cien mebibytes que van y vuelven, en tres territorios: tu programa, la biblioteca y el núcleo.
 *
 * Las 25 láminas de silicio son la memoria física, a 4 MiB cada una. Esperan apiladas en el núcleo. Al pedir, sale
 * del núcleo una tira de papel, que son direcciones sin nada debajo, y las láminas no se mueven. Bajan a la tira
 * cuando el programa escribe, y vuelven al núcleo cuando libera. Es lo que mide `paginas.c`: 1 MiB, 1, 101 y 1.
 * Aparte, un trozo pequeño va y viene entre el programa y la bandeja de la biblioteca sin pasar por el núcleo.
 *
 * Quien está trabajando se adelanta: un renglón del programa o una función de la biblioteca.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { suma } from '#dominio/montaje/algebra.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const ETAPAS = [
  'sin-pedir',
  'con-direcciones',
  'apuntado',
  'entregado',
  'empezado',
  'escrito',
  'en-uso',
  'liberado',
  'devuelto',
] as const;
export type Etapa = (typeof ETAPAS)[number];

export interface Estado {
  readonly etapa: Etapa;
  /**
   * Dónde está el trozo pequeño. `mirado` es que `malloc` lo ha sacado de la bandeja para ver si sirve, y `devuelto`,
   * que `free` lo tiene en el mostrador.
   */
  readonly pequeno: 'en-la-bandeja' | 'mirado' | 'entregado' | 'en-uso' | 'devuelto';
  /** El renglón o la función que está trabajando. */
  readonly trabaja: Renglon | Funcion | null;
}

export const REPOSO: Estado = { etapa: 'entregado', pequeno: 'en-la-bandeja', trabaja: null };

export const LAMINAS = 25;
export const MIB_POR_LAMINA = 4;

/** Cuántas láminas hay ya debajo de la tira. Al escribir los primeros valores bajan las primeras. */
function puestas(etapa: Etapa): number {
  if (etapa === 'empezado') return 3;
  return entre(etapa, 'escrito', 'liberado') ? LAMINAS : 0;
}

/** Mebibytes de memoria física que tiene el trozo grande en cada etapa. */
export const fisicos = (etapa: Etapa): number => puestas(etapa) * MIB_POR_LAMINA;

/** Si ya se ha llegado a una etapa y todavía no se ha deshecho. */
const entre = (etapa: Etapa, desde: Etapa, hasta: Etapa): boolean =>
  ETAPAS.indexOf(etapa) >= ETAPAS.indexOf(desde) && ETAPAS.indexOf(etapa) <= ETAPAS.indexOf(hasta);

/* ---- Medidas. Una unidad, un centímetro de papel ---- */

const CELDA = 0.52;
const TIRA = { x: -2.2, z: -1.4, ancho: LAMINAS * CELDA, fondo: 2.2 } as const;
const PROGRAMA: V3 = [-9.2, 0, 1.4];
const BIBLIOTECA: V3 = [2.4, 0, 4.6];
const NUCLEO: V3 = [4.4, 0, -5.6];
const BANDEJA: V3 = [BIBLIOTECA[0] + 5.4, 0, BIBLIOTECA[2]];
const GROSOR = 0.12;
/** Lo que asoma la memoria por delante de las direcciones, para que se vea cuándo la hay. */
const ASOMA = 0.9;
const TURNOS = {
  pequeno: 0,
  datos: 0.1,
  cabecera: 0.2,
  trozo: 0.3,
  papeles: 0.45,
  laminas: 0.6,
  tira: 0.8,
} as const;

const codigo = (
  texto: string,
  cuerpo: number,
  en: readonly [number, number] = [0, 0],
): readonly Impreso[] => [{ texto, en, cuerpo, letra: 'codigo' }];

const RENGLONES = [
  { id: 'cuenta', texto: '100 * MIB', z: -3 },
  { id: 'comprobar', texto: 'if (p == nullptr)', z: -1.7 },
  { id: 'primeros-valores', texto: 'memset(p, 1, …)', z: -0.4 },
  { id: 'soltar', texto: 'antes de free…', z: 0.9 },
] as const;
type Renglon = (typeof RENGLONES)[number]['id'];

const FUNCIONES = [
  { id: 'malloc', x: -3.2 },
  { id: 'realloc', x: 0 },
  { id: 'free', x: 3.2 },
] as const;
type Funcion = (typeof FUNCIONES)[number]['id'];

/** Lo que se sale de su sitio quien está trabajando. */
const SE_ADELANTA = { renglon: [0.8, 0.2, 0], funcion: [0, 0.8, 0.5] } as const satisfies Record<string, V3>;

const FIJOS: readonly Solido[] = [
  {
    id: 'hoja-del-programa',
    pieza: 'programa',
    forma: 'caja',
    en: PROGRAMA,
    mide: [6.2, 0.06, 9.2],
    material: 'papel',
    impresos: [{ texto: 'Tu programa', en: [0, -4.1], cuerpo: 0.5 }],
  },
  {
    id: 'mostrador',
    pieza: 'biblioteca',
    forma: 'caja',
    en: BIBLIOTECA,
    mide: [15, 0.3, 3],
    material: 'carton',
    impresos: [{ texto: 'La biblioteca de C', en: [-5.2, 1.15], cuerpo: 0.45 }],
  },
  {
    id: 'bandeja',
    pieza: 'biblioteca/libres',
    forma: 'vaso',
    en: [BANDEJA[0], 0.3, BANDEJA[2]],
    mide: [3, 0.5, 2.2],
    pared: 0.1,
    material: 'carton',
    tono: -0.3,
  },
  {
    id: 'suelo-del-nucleo',
    pieza: 'nucleo',
    forma: 'caja',
    en: NUCLEO,
    mide: [11, 0.3, 4],
    material: 'carton',
    tono: -0.4,
    impresos: [{ texto: 'El núcleo', en: [-3.8, 1.5], cuerpo: 0.45 }],
  },
];

const conSuAdelanto = (en: V3, cuanto: V3, trabaja: boolean): V3 => (trabaja ? suma(en, cuanto) : en);

/** Los renglones del programa y las funciones de la biblioteca. */
const quienTrabaja = ({ trabaja }: Estado): readonly Solido[] => [
  ...RENGLONES.map(({ id, texto, z }): Solido => ({
    id: `renglon-${id}`,
    pieza: `programa/${id}`,
    forma: 'caja',
    en: conSuAdelanto([PROGRAMA[0], 0.06, PROGRAMA[2] + z], SE_ADELANTA.renglon, trabaja === id),
    mide: [5.4, 0.08, 1],
    material: 'papel',
    tono: 0.3,
    aparte: [-0.8, 1, 0],
    turno: TURNOS.papeles,
    impresos: codigo(texto, 0.42),
  })),
  ...FUNCIONES.map(({ id, x }): Solido => ({
    id: `funcion-${id}`,
    pieza: `biblioteca/${id}`,
    forma: 'caja',
    en: conSuAdelanto(
      [BIBLIOTECA[0] - 2.2 + x, 0.85, BIBLIOTECA[2] - 0.3],
      SE_ADELANTA.funcion,
      trabaja === id,
    ),
    mide: [2.9, 0.05, 1.1],
    giro: [58, 0, 0],
    material: 'papel',
    tono: 0.3,
    aparte: [0, 1.2, 0.4],
    turno: TURNOS.papeles,
    impresos: codigo(id, 0.5),
  })),
];

/** Dónde cae cada celda de la tira. */
const xDeCelda = (i: number): number => TIRA.x + (i + 0.5) * CELDA;

/** Una lámina de memoria física, apilada en el núcleo o debajo de su celda de la tira. */
function lamina(i: number, { etapa }: Estado): Solido {
  const puesta = i < puestas(etapa);
  const [monton, piso] = [i % 5, Math.floor(i / 5)];
  const seLee = puesta || piso === LAMINAS / 5 - 1;
  return {
    id: `lamina-${i}`,
    pieza: 'nucleo/paginas',
    forma: 'caja',
    en: puesta
      ? [xDeCelda(i), 0, TIRA.z + ASOMA / 2]
      : [NUCLEO[0] + 0.6 + monton * 0.9, 0.3 + piso * (GROSOR + 0.02), NUCLEO[2] - 0.3],
    mide: [CELDA - 0.06, GROSOR, TIRA.fondo + ASOMA],
    material: 'silicio',
    tono: (i % 2) * 0.2,
    aparte: [0, 0, puesta ? 1.9 : 0],
    turno: TURNOS.laminas,
    impresos: seLee
      ? [{ texto: String(MIB_POR_LAMINA), en: [0, 1.1], cuerpo: 0.53, letra: 'codigo', tinta: 'claro' }]
      : [],
  };
}

/** Las direcciones: papel marcado con sus celdas, plegado en el núcleo hasta que alguien pide. */
function tira({ etapa }: Estado): Solido {
  const fuera = entre(etapa, 'con-direcciones', 'liberado');
  return {
    id: 'tira',
    pieza: 'nucleo/direcciones',
    forma: 'caja',
    en: fuera ? [TIRA.x + TIRA.ancho / 2, GROSOR, TIRA.z] : [NUCLEO[0] - 3.8, 0.3, NUCLEO[2] - 0.4],
    mide: [fuera ? TIRA.ancho : 1.2, 0.03, TIRA.fondo],
    material: 'papel',
    tono: -0.2,
    aparte: [0, 0.5, fuera ? 1.6 : 0],
    turno: TURNOS.tira,
    impresos: fuera ? codigo('direcciones', 0.36, [0, 0.82]) : [],
  };
}

/** Donde esperan las tres partes del trozo, dentro del mostrador, hasta que `malloc` las saca. */
const EN_LA_BIBLIOTECA: V3 = [BIBLIOTECA[0] - 5.4, 0.1, BIBLIOTECA[2] - 0.3];
const PLEGADO = 0.5;

/** Lo que `malloc` entrega: la faja que lo junta todo, los apuntes de delante y los bytes del programa. */
function trozo({ etapa }: Estado): readonly Solido[] {
  const apuntado = entre(etapa, 'apuntado', 'en-uso');
  const escrito = entre(etapa, 'escrito', 'en-uso');
  const empezado = etapa === 'empezado';
  const y = GROSOR + 0.03;
  const centro = TIRA.x + TIRA.ancho / 2;
  const puesto = (x: number, alto: number): V3 => (apuntado ? [x, alto, TIRA.z - 0.2] : EN_LA_BIBLIOTECA);
  const ancho = (suyo: number): number => (apuntado ? suyo : PLEGADO);
  return [
    {
      id: 'faja',
      pieza: 'trozo',
      forma: 'caja',
      en: puesto(centro - 0.4, y),
      mide: [ancho(TIRA.ancho + 0.8), 0.03, 1.4],
      material: 'papel',
      tono: 0.1,
      aparte: apuntado ? [0, 0.3, -1.2] : [0, 0, 0],
      turno: TURNOS.trozo,
    },
    {
      id: 'apuntes',
      pieza: 'trozo/cabecera',
      forma: 'caja',
      en: puesto(TIRA.x - 0.4, y + 0.03),
      mide: [ancho(0.7), 0.1, 1.2],
      material: 'carton',
      aparte: apuntado ? [-0.9, 0.6, 0] : [0, 0, 0],
      turno: TURNOS.cabecera,
      impresos: apuntado ? codigo('100M', 0.24) : [],
    },
    {
      id: 'bytes',
      pieza: 'trozo/datos',
      forma: 'caja',
      en: puesto(centro, y + 0.03),
      mide: [ancho(TIRA.ancho - 0.1), 0.1, 1.2],
      material: 'papel',
      tono: 0.3,
      // Antes de escribir no hay ningún dato que enseñar, y cuando más se ven es mientras se usan.
      luz: etapa === 'en-uso' ? 1 : escrito ? 0.6 : empezado ? 0.3 : 0,
      // No se aparta. El hilo de `p` acaba aquí, y lo demás se abre a su alrededor.
      turno: TURNOS.datos,
      impresos: apuntado
        ? codigo(escrito ? '1 1 1 1 1 1' : empezado ? '1 ? ? ? ? ?' : '? ? ? ? ? ?', 0.5)
        : [],
    },
  ];
}

/** `p`, que está en el programa desde el principio y guarda la dirección hasta el final, valga o no valga. */
function puntero({ etapa }: Estado): readonly Solido[] {
  const caja: V3 = [PROGRAMA[0] + 1.4, 0.06, PROGRAMA[2] + 2.9];
  const guarda = entre(etapa, 'entregado', 'devuelto');
  const vale = entre(etapa, 'entregado', 'en-uso');
  const mano: V3 = [caja[0] + 0.9, 0.3, caja[2] - 0.3];
  return [
    {
      id: 'caja-de-p',
      pieza: 'programa/puntero',
      forma: 'caja',
      en: caja,
      mide: [2.4, 0.25, 1.2],
      material: 'carton',
      impresos: codigo('p', 0.6),
    },
    {
      id: 'hilo-de-p',
      pieza: 'programa/puntero',
      forma: 'hilo',
      en: mano,
      hasta: guarda ? [TIRA.x + 0.1, 0.3, TIRA.z + 0.3] : [mano[0], mano[1] + 0.01, mano[2]],
      radio: guarda ? 0.04 : 0.001,
      arco: guarda ? 0.8 : 0,
      material: 'papel',
      // Después de `free` el hilo sigue puesto, pero ya no lleva a nada.
      luz: vale ? 1 : 0,
      turno: TURNOS.papeles,
    },
  ];
}

/**
 * El trozo de 24 bytes. Mientras se usa son bytes del programa, y en la bandeja es un trozo libre, que son dos piezas
 * de la lámina. En la bandeja hay una funda que lo envuelve, y cuando se lo llevan se mete en el cartón.
 */
function trozoPequeno({ pequeno }: Estado): readonly Solido[] {
  const delPrograma = pequeno === 'entregado' || pequeno === 'en-uso';
  // La funda solo está en la bandeja.
  const libre = pequeno === 'en-la-bandeja' || pequeno === 'mirado';
  const sube = pequeno === 'mirado' ? 1.1 : 0;
  const sitio: V3 = delPrograma
    ? [PROGRAMA[0] - 1.6, 0.06, PROGRAMA[2] + 2.9]
    : pequeno === 'devuelto'
      ? [BIBLIOTECA[0] + 1, 0.3, BIBLIOTECA[2] + 0.95]
      : [BANDEJA[0], 0.42 + sube, BANDEJA[2]];
  return [
    {
      id: 'trozo-pequeno',
      pieza: 'trozo/datos',
      forma: 'caja',
      en: sitio,
      mide: [1.2, 0.2, 0.9],
      material: 'papel',
      // Lo entregan con lo que tuviera de antes, y quien lo llena es el programa.
      luz: pequeno === 'en-uso' ? 1 : 0.15,
      aparte: [0, libre ? 1.2 : 0.8, 0],
      turno: TURNOS.pequeno,
      impresos: codigo('24', 0.4),
    },
    {
      id: 'trozo-libre',
      pieza: 'biblioteca/libres',
      forma: 'caja',
      en: [BANDEJA[0], libre ? 0.41 + sube : 0.1, BANDEJA[2]],
      mide: libre ? [1.26, 0.23, 0.96] : [0.1, 0.02, 0.1],
      material: 'papel',
      luz: libre ? 0.15 : 0,
      aparte: [0, libre ? 1.2 : 0, 0],
      turno: TURNOS.pequeno,
      impresos: libre ? codigo('24', 0.4) : [],
    },
  ];
}

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: { mira: [-1, 0.4, 2], distancia: 40.5, grados: -12, altura: 48 },
  solidos: [
    ...FIJOS,
    ...quienTrabaja(estado),
    tira(estado),
    ...Array.from({ length: LAMINAS }, (_, i) => lamina(i, estado)),
    ...trozo(estado),
    ...puntero(estado),
    ...trozoPequeno(estado),
  ],
});

const con = (
  etapa: Etapa,
  trabaja: Estado['trabaja'],
  pequeno: Estado['pequeno'] = 'en-la-bandeja',
): Estado => ({
  etapa,
  trabaja,
  pequeno,
});

const PASOS = {
  'una-vida-entera': [
    con('sin-pedir', 'cuenta'),
    // En la bandeja hay un trozo libre, y es de 24 bytes.
    con('sin-pedir', 'malloc', 'mirado'),
    con('con-direcciones', 'malloc'),
    con('apuntado', 'malloc'),
    con('entregado', null),
    con('entregado', 'comprobar'),
    con('empezado', 'primeros-valores'),
    con('escrito', 'primeros-valores'),
    con('en-uso', null),
    con('en-uso', 'soltar'),
    con('liberado', 'free'),
    con('devuelto', 'free'),
  ],
  // El núcleo no aparece en ninguno.
  'uno-pequeno': [
    con('sin-pedir', 'malloc', 'entregado'),
    con('sin-pedir', null, 'en-uso'),
    con('sin-pedir', 'free', 'devuelto'),
    con('sin-pedir', null, 'en-la-bandeja'),
    con('sin-pedir', 'malloc', 'entregado'),
  ],
} satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
