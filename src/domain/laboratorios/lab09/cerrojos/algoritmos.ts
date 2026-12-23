/**
 * Los algoritmos de la mesa, escritos línea a línea. Los hilos se cuentan desde 1, y en las listas el 0
 * quiere decir «nadie».
 */
import {
  escribirLinea,
  type Algoritmo,
  type Condicion,
  type Guarda,
  type Linea,
  type Orden,
} from './programa.ts';

/** Con qué órdenes se escriben las entradas de Dekker y de Peterson. */
export type Fuerza = 'seq_cst' | 'acq_rel';

const alLeer = (fuerza: Fuerza): Orden => (fuerza === 'seq_cst' ? 'seq_cst' : 'acquire');
const alEscribir = (fuerza: Fuerza): Orden => (fuerza === 'seq_cst' ? 'seq_cst' : 'release');

const hilos = (cuantos: number, lineas: (yo: number) => readonly Linea[]): Algoritmo['hilos'] =>
  Array.from({ length: cuantos }, (_, orden) => lineas(orden + 1));

/** Un número de hilo que no sale en ninguna línea por otro motivo, para saber dónde va `yo`. */
const CUALQUIERA = 9;

/** Los hilos de un algoritmo en el que todos hacen lo mismo, y sus líneas escritas una vez para todos. */
const iguales = (
  cuantos: number,
  lineas: (yo: number) => readonly Linea[],
): Required<Pick<Algoritmo, 'hilos' | 'comun'>> => ({
  hilos: hilos(cuantos, lineas),
  comun: lineas(CUALQUIERA).map((linea) => escribirLinea(linea).replace(/\b9\b/gu, 'yo')),
});

const DENTRO: Linea = { tipo: 'dentro' };
const si = (registro: Guarda['registro'], es: Guarda['es'], a: number): Guarda => ({ registro, es, a });

/** Mirar si está libre y, si lo está, cerrarlo: dos pasos, y entre los dos cabe otro hilo. */
export const comprobar: Algoritmo = {
  id: 'comprobar',
  nombre: 'Mirar y después cerrar',
  inicio: { echado: 0 },
  ...iguales(2, () => [
    { tipo: 'girar', hasta: [{ lugar: 'echado', es: '==', a: 0 }], orden: 'seq_cst' },
    { tipo: 'escribir', lugar: 'echado', valor: 1, orden: 'seq_cst' },
    DENTRO,
    { tipo: 'escribir', lugar: 'echado', valor: 0, orden: 'seq_cst' },
  ]),
};

/** El cerrojo giratorio más corto: mirar y cerrar son una sola operación. */
export const giratorio = (cuantos: number): Algoritmo => ({
  id: 'giratorio',
  nombre: 'Giratorio con `exchange`',
  inicio: { echado: 0 },
  ...iguales(cuantos, () => [
    { tipo: 'girar', hasta: [{ lugar: 'echado', es: '==', a: 0 }], dejando: 1, orden: 'acquire' },
    DENTRO,
    { tipo: 'escribir', lugar: 'echado', valor: 0, orden: 'release' },
  ]),
});

/** Cada uno levanta la mano y espera a que el otro la baje. */
export const banderas: Algoritmo = {
  id: 'banderas',
  nombre: 'Dos manos levantadas',
  inicio: { 'quiere[1]': 0, 'quiere[2]': 0 },
  hilos: hilos(2, (yo) => [
    { tipo: 'escribir', lugar: `quiere[${yo}]`, valor: 1, orden: 'seq_cst' },
    { tipo: 'girar', hasta: [{ lugar: `quiere[${3 - yo}]`, es: '==', a: 0 }], orden: 'seq_cst' },
    DENTRO,
    { tipo: 'escribir', lugar: `quiere[${yo}]`, valor: 0, orden: 'seq_cst' },
  ]),
};

export const peterson = (fuerza: Fuerza = 'seq_cst'): Algoritmo => ({
  id: fuerza === 'seq_cst' ? 'peterson' : 'peterson-acq-rel',
  nombre: fuerza === 'seq_cst' ? 'Peterson' : 'Peterson con `release` y `acquire`',
  inicio: { 'quiere[1]': 0, 'quiere[2]': 0, turno: 1 },
  hilos: hilos(2, (yo) => {
    const otro = 3 - yo;
    return [
      { tipo: 'escribir', lugar: `quiere[${yo}]`, valor: 1, orden: alEscribir(fuerza) },
      { tipo: 'escribir', lugar: 'turno', valor: otro, orden: alEscribir(fuerza) },
      {
        tipo: 'girar',
        hasta: [
          { lugar: `quiere[${otro}]`, es: '==', a: 0 },
          { lugar: 'turno', es: '==', a: yo },
        ],
        orden: alLeer(fuerza),
      },
      DENTRO,
      { tipo: 'escribir', lugar: `quiere[${yo}]`, valor: 0, orden: alEscribir(fuerza) },
    ];
  }),
});

export const dekker = (fuerza: Fuerza = 'seq_cst'): Algoritmo => ({
  id: fuerza === 'seq_cst' ? 'dekker' : 'dekker-acq-rel',
  nombre: fuerza === 'seq_cst' ? 'Dekker' : 'Dekker con `release` y `acquire`',
  inicio: { 'quiere[1]': 0, 'quiere[2]': 0, turno: 1 },
  hilos: hilos(2, (yo) => {
    const otro = 3 - yo;
    const choca = si('r1', '==', 1);
    const cede = [choca, si('r2', '==', otro)];
    return [
      { tipo: 'escribir', lugar: `quiere[${yo}]`, valor: 1, orden: alEscribir(fuerza) },
      { tipo: 'leer', lugar: `quiere[${otro}]`, en: 'r1', orden: alLeer(fuerza) },
      { tipo: 'leer', lugar: 'turno', en: 'r2', orden: alLeer(fuerza), cuando: [choca] },
      { tipo: 'escribir', lugar: `quiere[${yo}]`, valor: 0, orden: alEscribir(fuerza), cuando: cede },
      {
        tipo: 'girar',
        hasta: [{ lugar: 'turno', es: '==', a: yo }],
        orden: alLeer(fuerza),
        cuando: cede,
      },
      {
        tipo: 'escribir',
        lugar: `quiere[${yo}]`,
        valor: 1,
        orden: alEscribir(fuerza),
        cuando: cede,
        vuelve: { a: 2, si: cede },
      },
      // Tiene preferencia: insiste hasta que el otro baje la mano, y `turno` no cambia mientras tanto.
      {
        tipo: 'girar',
        hasta: [{ lugar: `quiere[${otro}]`, es: '==', a: 0 }],
        orden: alLeer(fuerza),
        cuando: [choca],
      },
      DENTRO,
      { tipo: 'escribir', lugar: 'turno', valor: otro, orden: alEscribir(fuerza) },
      { tipo: 'escribir', lugar: `quiere[${yo}]`, valor: 0, orden: alEscribir(fuerza) },
    ];
  }),
});

/** La panadería de Lamport: cada uno coge un número mayor que los que ve, y con el mismo entra el menor. */
export const panaderia = (cuantos: number): Algoritmo => ({
  id: 'panaderia',
  nombre: 'La panadería de Lamport',
  inicio: Object.fromEntries(
    Array.from({ length: cuantos }, (_, orden) => orden + 1).flatMap((hilo) => [
      [`eligiendo[${hilo}]`, 0],
      [`numero[${hilo}]`, 0],
    ]),
  ),
  hilos: hilos(cuantos, (yo) => {
    const otros = Array.from({ length: cuantos }, (_, orden) => orden + 1).filter((hilo) => hilo !== yo);
    const leidos = otros.map((_, orden) => `r${orden + 2}` as const);
    const [primero = 'r2', ...resto] = leidos;
    return [
      { tipo: 'escribir', lugar: `eligiendo[${yo}]`, valor: 1, orden: 'seq_cst' },
      ...otros.map((otro, orden): Linea => ({
        tipo: 'leer',
        lugar: `numero[${otro}]`,
        en: `r${orden + 2}`,
        orden: 'seq_cst',
      })),
      {
        tipo: 'escribir',
        lugar: `numero[${yo}]`,
        valor: { mayorDe: [primero, ...resto], mas: 1 },
        orden: 'seq_cst',
      },
      { tipo: 'escribir', lugar: `eligiendo[${yo}]`, valor: 0, orden: 'seq_cst' },
      { tipo: 'leer', lugar: `numero[${yo}]`, en: 'r1', orden: 'relaxed' },
      ...otros.flatMap((otro): readonly Linea[] => {
        const sinNumero: Condicion = { lugar: `numero[${otro}]`, es: '==', a: 0 };
        const detras: Condicion = { lugar: `numero[${otro}]`, es: otro > yo ? '>=' : '>', a: 'r1' };
        return [
          { tipo: 'girar', hasta: [{ lugar: `eligiendo[${otro}]`, es: '==', a: 0 }], orden: 'seq_cst' },
          { tipo: 'girar', hasta: [sinNumero, detras], orden: 'seq_cst' },
        ];
      }),
      DENTRO,
      { tipo: 'escribir', lugar: `numero[${yo}]`, valor: 0, orden: 'seq_cst' },
    ];
  }),
});

/** Con turno: se coge número con `fetch_add` y se espera a que lo llamen. */
export const conTurno = (cuantos: number): Algoritmo => ({
  id: 'con-turno',
  nombre: 'Con turno',
  inicio: { siguiente: 0, atendiendo: 0 },
  ...iguales(cuantos, () => [
    { tipo: 'sumar', lugar: 'siguiente', cuanto: 1, en: 'r1', orden: 'relaxed' },
    { tipo: 'girar', hasta: [{ lugar: 'atendiendo', es: '==', a: 'r1' }], orden: 'acquire' },
    DENTRO,
    { tipo: 'escribir', lugar: 'atendiendo', valor: { mayorDe: ['r1'], mas: 1 }, orden: 'release' },
  ]),
});

/** El cerrojo de Mellor-Crummey y Scott: una cola en la que cada uno espera en su propia variable. */
export const mcs = (cuantos: number): Algoritmo => ({
  id: 'mcs',
  nombre: 'MCS',
  inicio: {
    cola: 0,
    ...Object.fromEntries(
      Array.from({ length: cuantos }, (_, orden) => orden + 1).flatMap((hilo) => [
        [`espera[${hilo}]`, 0],
        [`detras[${hilo}]`, 0],
      ]),
    ),
  },
  ...iguales(cuantos, (yo) => {
    const hayAlguien = [si('r1', '!=', 0)];
    const nadieDetras = si('r2', '==', 0);
    const colaMovida = si('r3', '!=', yo);
    return [
      { tipo: 'escribir', lugar: `detras[${yo}]`, valor: 0, orden: 'relaxed' },
      { tipo: 'cambiar', lugar: 'cola', valor: yo, en: 'r1', orden: 'acq_rel' },
      { tipo: 'escribir', lugar: `espera[${yo}]`, valor: 1, orden: 'relaxed', cuando: hayAlguien },
      {
        tipo: 'escribir',
        lugar: { lista: 'detras', en: 'r1' },
        valor: yo,
        orden: 'release',
        cuando: hayAlguien,
      },
      {
        tipo: 'girar',
        hasta: [{ lugar: `espera[${yo}]`, es: '==', a: 0 }],
        orden: 'acquire',
        cuando: hayAlguien,
      },
      DENTRO,
      { tipo: 'leer', lugar: `detras[${yo}]`, en: 'r2', orden: 'acquire' },
      // Nadie detrás: si la cola sigue acabando en este hilo, la deja vacía.
      {
        tipo: 'comparar',
        lugar: 'cola',
        esperado: yo,
        nuevo: 0,
        en: 'r3',
        orden: 'acq_rel',
        cuando: [nadieDetras],
      },
      // Alguien se ha puesto en la cola y todavía no ha dicho quién es.
      {
        tipo: 'girar',
        hasta: [{ lugar: `detras[${yo}]`, es: '!=', a: 0 }],
        orden: 'acquire',
        en: 'r2',
        cuando: [nadieDetras, colaMovida],
      },
      {
        tipo: 'escribir',
        lugar: { lista: 'espera', en: 'r2' },
        valor: 0,
        orden: 'release',
        cuando: [si('r2', '!=', 0)],
      },
    ];
  }),
});

/**
 * El `mutex` sobre `futex` de Drepper (`mutex3`): 0 libre, 1 cerrado y sin nadie esperando, 2 cerrado y
 * puede que haya alguien dormido.
 */
export const mutexConFutex = (cuantos: number): Algoritmo => {
  const ocupado = [si('r1', '!=', 0)];
  return {
    id: 'mutex-con-futex',
    nombre: '`mutex` sobre `futex`',
    inicio: { val: 0 },
    ...iguales(cuantos, () => [
      { tipo: 'comparar', lugar: 'val', esperado: 0, nuevo: 1, en: 'r1', orden: 'acquire' },
      {
        tipo: 'cambiar',
        lugar: 'val',
        valor: 2,
        en: 'r1',
        orden: 'acquire',
        cuando: [si('r1', '==', 1)],
      },
      { tipo: 'dormir', en: 'val', si: 2, cuando: ocupado },
      {
        tipo: 'cambiar',
        lugar: 'val',
        valor: 2,
        en: 'r1',
        orden: 'acquire',
        cuando: ocupado,
        vuelve: { a: 3, si: ocupado },
      },
      DENTRO,
      { tipo: 'sumar', lugar: 'val', cuanto: -1, en: 'r2', orden: 'release' },
      { tipo: 'escribir', lugar: 'val', valor: 0, orden: 'release', cuando: [si('r2', '!=', 1)] },
      { tipo: 'avisar', en: 'val', cuando: [si('r2', '!=', 1)] },
    ]),
  };
};

/**
 * El hilo 1 espera a que `listo` valga 1 con una variable de condición, y el 2 lo pone y avisa. Si el que
 * avisa no coge el `mutex`, el aviso puede caer entre la mirada y el sueño.
 */
export const esperarAviso = (avisaConCerrojo: boolean): Algoritmo => {
  const cambio: readonly Linea[] = [
    { tipo: 'escribir', lugar: 'listo', valor: 1, orden: 'relaxed' },
    { tipo: 'avisar', en: 'cv' },
  ];
  const vacio = [si('r1', '==', 0)];
  return {
    id: avisaConCerrojo ? 'esperar-aviso' : 'aviso-sin-cerrojo',
    nombre: avisaConCerrojo ? 'Avisar con el `mutex` cogido' : 'Avisar sin coger el `mutex`',
    inicio: { listo: 0 },
    hilos: [
      [
        { tipo: 'tomar', cerrojo: 'm' },
        { tipo: 'leer', lugar: 'listo', en: 'r1', orden: 'relaxed' },
        { tipo: 'dormir', en: 'cv', suelta: 'm', cuando: vacio },
        { tipo: 'tomar', cerrojo: 'm', alDespertar: true, cuando: vacio, vuelve: { a: 2, si: vacio } },
        { tipo: 'soltar', cerrojo: 'm' },
      ],
      avisaConCerrojo
        ? [{ tipo: 'tomar', cerrojo: 'm' }, ...cambio, { tipo: 'soltar', cerrojo: 'm' }]
        : cambio,
    ],
  };
};

/** Cada hilo coge dos cerrojos, usa lo que protegen y los suelta. */
const conDosCerrojos = (primero: string, segundo: string): readonly Linea[] => [
  { tipo: 'tomar', cerrojo: primero },
  { tipo: 'tomar', cerrojo: segundo },
  DENTRO,
  { tipo: 'soltar', cerrojo: segundo },
  { tipo: 'soltar', cerrojo: primero },
];

export const dosCerrojos = (mismoOrden: boolean): Algoritmo => ({
  id: mismoOrden ? 'dos-cerrojos-en-orden' : 'dos-cerrojos',
  nombre: mismoOrden ? 'Los dos cogen primero `a`' : 'Uno coge primero `a` y el otro, `b`',
  inicio: {},
  hilos: [conDosCerrojos('a', 'b'), mismoOrden ? conDosCerrojos('a', 'b') : conDosCerrojos('b', 'a')],
});

/**
 * Unos filósofos en una mesa redonda con un tenedor entre cada dos. Cada uno coge el de su izquierda y
 * luego el de su derecha; con `ultimoAlReves`, el último los coge en el otro orden.
 */
export const filosofos = (cuantos: number, ultimoAlReves: boolean): Algoritmo => ({
  id: ultimoAlReves ? 'filosofos-en-orden' : 'filosofos',
  nombre: ultimoAlReves ? 'El último empieza por la derecha' : 'Todos empiezan por la izquierda',
  inicio: {},
  varios: true,
  hilos: hilos(cuantos, (yo) => {
    const izquierda = `tenedor${yo}`;
    const derecha = `tenedor${(yo % cuantos) + 1}`;
    return ultimoAlReves && yo === cuantos
      ? conDosCerrojos(derecha, izquierda)
      : conDosCerrojos(izquierda, derecha);
  }),
});

/** Lo que se le exige a un algoritmo con cada memoria. Las pruebas lo comprueban recorriéndolo entero. */
export interface Promesa {
  /** Nunca hay dos dentro a la vez, si el algoritmo es de uno en uno. */
  readonly exclusion: boolean;
  /** Mientras quede alguien por acabar, alguien puede avanzar. */
  readonly avance: boolean;
}

const CUMPLE: Promesa = { exclusion: true, avance: true };

const PROMESAS: Readonly<Record<string, Readonly<Record<'en-orden' | 'x86', Promesa>>>> = {
  comprobar: { 'en-orden': { ...CUMPLE, exclusion: false }, x86: { ...CUMPLE, exclusion: false } },
  banderas: { 'en-orden': { ...CUMPLE, avance: false }, x86: { ...CUMPLE, avance: false } },
  'peterson-acq-rel': { 'en-orden': CUMPLE, x86: { ...CUMPLE, exclusion: false } },
  'dekker-acq-rel': { 'en-orden': CUMPLE, x86: { ...CUMPLE, exclusion: false } },
  'aviso-sin-cerrojo': { 'en-orden': { ...CUMPLE, avance: false }, x86: { ...CUMPLE, avance: false } },
  'dos-cerrojos': { 'en-orden': { ...CUMPLE, avance: false }, x86: { ...CUMPLE, avance: false } },
  filosofos: { 'en-orden': { ...CUMPLE, avance: false }, x86: { ...CUMPLE, avance: false } },
};

export const promesaDe = ({ id }: Algoritmo, memoria: 'en-orden' | 'x86'): Promesa =>
  PROMESAS[id]?.[memoria] ?? CUMPLE;

/** Todos los de la mesa, para elegir en `libre` y para las pruebas. */
export const CATALOGO: readonly Algoritmo[] = [
  comprobar,
  giratorio(2),
  banderas,
  dekker(),
  dekker('acq_rel'),
  peterson(),
  peterson('acq_rel'),
  panaderia(2),
  conTurno(3),
  mcs(3),
  mutexConFutex(3),
  esperarAviso(false),
  esperarAviso(true),
  dosCerrojos(false),
  dosCerrojos(true),
  filosofos(4, false),
  filosofos(4, true),
];
