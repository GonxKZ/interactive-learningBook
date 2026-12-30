/**
 * El hash está en medio. H1 lleva hacia atrás, a un grupo de la tabla, y H2 hacia delante, dieciséis veces, una detrás de
 * cada byte de control. Donde los dos son iguales sube un uno, y solo esa caja se destapa. Las demás siguen cerradas: nadie
 * ha leído las claves que hay dentro. Delante del todo, los tres bytes que puede haber, bit a bit.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const CASILLAS = 16;
type Casilla = number | 'vacia' | 'borrada';
type Grupo = readonly Casilla[];
type Tabla = readonly Grupo[];

/** `mezclar`, de `swisstables/suiza.hpp`: de aquí salen los mismos bytes que escribe `swisstables/un-grupo`. */
function mezclar(clave: number): bigint {
  const producto = BigInt.asUintN(64, BigInt(clave) * 0xb7d35a1e9c46f02bn);
  return producto ^ (producto >> 32n);
}
const h2 = (clave: number): number => Number(mezclar(clave) & 127n);
/** El grupo por el que se empieza. Los grupos son una potencia de dos, y bastan los últimos bits de H1. */
const suGrupo = (clave: number, grupos: number): number =>
  Number((mezclar(clave) >> 7n) & BigInt(grupos - 1));

const vacia = (grupos: number): Tabla =>
  Array.from({ length: grupos }, () => Array.from({ length: CASILLAS }, () => 'vacia'));
const escribir = (tabla: Tabla, grupo: number, casilla: number, que: Casilla): Tabla =>
  tabla.map((uno, g) => (g === grupo ? uno.with(casilla, que) : uno));

/** Lo que hace `colocar`: se queda la primera casilla sin clave de su camino, que salta un grupo, luego dos, luego tres. */
function colocar(tabla: Tabla, clave: number): Tabla {
  let grupo = suGrupo(clave, tabla.length);
  for (let salto = 1; salto <= tabla.length; salto += 1) {
    const libre = tabla[grupo]?.findIndex((una) => typeof una !== 'number') ?? -1;
    if (libre !== -1) return escribir(tabla, grupo, libre, clave);
    grupo = (grupo + salto) % tabla.length;
  }
  throw new RangeError(`La ${String(clave)} no cabe en la tabla`);
}
const conLasPrimeras = (cuantas: number, grupos: number): Tabla =>
  Array.from({ length: cuantas }, (_, i) => i + 1).reduce(colocar, vacia(grupos));

/** La del capítulo, de un solo grupo. */
const ONCE = conLasPrimeras(11, 1);
/** Con catorce llega a los siete octavos, y la decimoquinta la hace crecer. */
const CATORCE = conLasPrimeras(14, 1);
const AL_DOBLE = conLasPrimeras(14, 2);
/** Aquí se llena el grupo 1, y la 59, que lo quiere, acaba en el 2. */
const CUATRO = conLasPrimeras(53, 4);
const CON_LA_59 = colocar(CUATRO, 59);
const LA_9 = { grupo: 1, casilla: 2 } as const;
const SIN_LA_9 = escribir(CON_LA_59, LA_9.grupo, LA_9.casilla, 'borrada');
const MAL_VACIADA = escribir(CON_LA_59, LA_9.grupo, LA_9.casilla, 'vacia');

type Encendido =
  'h1' | 'h2' | 'grupos' | 'buscado' | 'mascara' | 'byte' | 'candidata' | 'vacias' | 'borrada' | 'claves';
export interface Estado {
  /** La clave que se busca, se mete o se quita. */
  readonly clave: number;
  readonly tabla: Tabla;
  /** El grupo que se mira y, si se acaba de saltar, desde cuál. */
  readonly en: number;
  readonly viene: number | null;
  /** Qué se les pregunta a los dieciséis bytes. Para saber cuáles no tienen clave no se compara nada. */
  readonly pregunta: 'h2' | 'vacia' | 'sin-clave';
  /** Hasta dónde se ha llegado. Antes de copiar no hay nada delante de los bytes, y antes de comparar no hay máscara. */
  readonly va: 'hash' | 'copiado' | 'comparado';
  /** Los unos de la máscara que ya se han borrado, empezando por la izquierda. */
  readonly borrados: number;
  /** Las casillas que se han leído o escrito, con su caja destapada. */
  readonly abiertas: readonly number[];
  /** La casilla de la que se habla. */
  readonly mira: number | null;
  /** Con una función hash mala, que deja a cero los siete bits de abajo. */
  readonly sinBits: boolean;
  readonly enciende: Encendido | null;
}

const LA_7: Estado = {
  clave: 7,
  tabla: ONCE,
  en: 0,
  viene: null,
  pregunta: 'h2',
  va: 'hash',
  borrados: 0,
  abiertas: [],
  mira: null,
  sinBits: false,
  enciende: null,
};
const comparado = (estado: Estado, pregunta: Estado['pregunta'] = 'h2'): Estado => ({
  ...estado,
  pregunta,
  va: 'comparado',
});
const conLaClave = (clave: number, tabla: Tabla = ONCE): Estado => ({
  ...LA_7,
  clave,
  tabla,
  en: suGrupo(clave, tabla.length),
});
const LA_59 = conLaClave(59, CUATRO);
const YA_ESTA: Estado = { ...LA_59, tabla: CON_LA_59 };
const DEL_REVES: Estado = { ...LA_7, clave: 11, sinBits: true };

export const REPOSO: Estado = { ...comparado(LA_7), abiertas: [6], mira: 6 };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  acierto: [
    { ...LA_7, enciende: 'h1' },
    { ...LA_7, va: 'copiado', enciende: 'buscado' },
    { ...comparado(LA_7), enciende: 'mascara' },
    { ...REPOSO, enciende: 'candidata' },
  ],
  fallo: [
    { ...conLaClave(13), enciende: 'h2' },
    { ...comparado(conLaClave(13)), enciende: 'mascara' },
    { ...comparado(conLaClave(13), 'vacia'), enciende: 'vacias' },
  ],
  'coincide-y-no-es': [
    { ...conLaClave(12), enciende: 'h2' },
    { ...comparado(conLaClave(12)), enciende: 'mascara' },
    { ...comparado(conLaClave(12)), abiertas: [1], mira: 1, enciende: 'candidata' },
    { ...comparado(conLaClave(12), 'vacia'), abiertas: [1], enciende: 'vacias' },
  ],
  'dos-unos': [
    { ...comparado(conLaClave(6)), enciende: 'mascara' },
    { ...comparado(conLaClave(6)), abiertas: [0], mira: 0, enciende: 'candidata' },
    { ...comparado(conLaClave(6)), abiertas: [0], borrados: 1, enciende: 'mascara' },
    { ...comparado(conLaClave(6)), abiertas: [0, 5], borrados: 1, mira: 5, enciende: 'candidata' },
  ],
  'todos-iguales': [
    { ...DEL_REVES, enciende: 'h2' },
    { ...comparado(DEL_REVES), enciende: 'mascara' },
    {
      ...comparado(DEL_REVES),
      abiertas: Array.from({ length: 11 }, (_, i) => i),
      mira: 10,
      enciende: 'candidata',
    },
  ],
  meter: [
    { ...comparado(conLaClave(12), 'sin-clave'), enciende: 'mascara' },
    {
      ...comparado(conLaClave(12, colocar(ONCE, 12)), 'sin-clave'),
      mira: 11,
      enciende: 'byte',
    },
    {
      ...comparado(conLaClave(12, colocar(ONCE, 12)), 'sin-clave'),
      abiertas: [11],
      mira: 11,
      enciende: 'candidata',
    },
  ],
  quitar: [
    { ...REPOSO, enciende: 'candidata' },
    { ...comparado(LA_7, 'vacia'), abiertas: [6], enciende: 'vacias' },
    { ...LA_7, tabla: escribir(ONCE, 0, 6, 'vacia'), mira: 6, enciende: 'byte' },
  ],
  crecer: [
    { ...conLaClave(15, CATORCE), enciende: 'grupos' },
    { ...conLaClave(15, vacia(2)), enciende: 'grupos' },
    { ...conLaClave(15, AL_DOBLE), enciende: 'claves' },
    { ...conLaClave(15, colocar(AL_DOBLE, 15)), abiertas: [4], mira: 4, enciende: 'candidata' },
  ],
  'grupo-lleno': [
    { ...LA_59, enciende: 'h1' },
    { ...comparado(LA_59), enciende: 'mascara' },
    { ...comparado(LA_59, 'vacia'), enciende: 'mascara' },
    { ...LA_59, en: 2, viene: 1, enciende: 'grupos' },
    { ...YA_ESTA, en: 2, viene: 1, abiertas: [10], mira: 10, enciende: 'candidata' },
  ],
  'paso-de-largo': [
    { ...comparado(YA_ESTA), enciende: 'mascara' },
    { ...comparado(YA_ESTA, 'vacia'), enciende: 'mascara' },
    { ...YA_ESTA, en: 2, viene: 1, va: 'copiado', enciende: 'grupos' },
    { ...comparado(YA_ESTA), en: 2, viene: 1, abiertas: [10], mira: 10, enciende: 'candidata' },
  ],
  'quitar-de-uno-lleno': [
    {
      ...comparado(conLaClave(9, CON_LA_59)),
      abiertas: [LA_9.casilla],
      mira: LA_9.casilla,
      enciende: 'candidata',
    },
    { ...comparado(conLaClave(9, CON_LA_59), 'vacia'), abiertas: [LA_9.casilla], enciende: 'mascara' },
    { ...conLaClave(9, SIN_LA_9), mira: LA_9.casilla, enciende: 'byte' },
    { ...comparado(conLaClave(59, SIN_LA_9), 'vacia'), enciende: 'borrada' },
    {
      ...comparado(conLaClave(59, SIN_LA_9)),
      en: 2,
      viene: 1,
      abiertas: [10],
      mira: 10,
      enciende: 'candidata',
    },
  ],
  'vaciar-sin-mirar': [
    { ...conLaClave(9, MAL_VACIADA), mira: LA_9.casilla, enciende: 'byte' },
    { ...comparado(conLaClave(59, MAL_VACIADA)), enciende: 'mascara' },
    { ...comparado(conLaClave(59, MAL_VACIADA), 'vacia'), enciende: 'vacias' },
  ],
  'ocupar-una-borrada': [
    { ...comparado(conLaClave(66, SIN_LA_9), 'vacia'), en: 2, viene: 1, enciende: 'vacias' },
    { ...comparado(conLaClave(66, SIN_LA_9), 'sin-clave'), enciende: 'borrada' },
    {
      ...conLaClave(66, colocar(SIN_LA_9, 66)),
      abiertas: [LA_9.casilla],
      mira: LA_9.casilla,
      enciende: 'byte',
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const hex = (byte: number): string => byte.toString(16).padStart(2, '0');
const SIN_CLAVE = { vacia: '80', borrada: 'fe' } as const;
const grupoDe = ({ tabla, en }: Estado): Grupo => tabla[en] ?? [];
const suH2 = ({ clave, sinBits }: Estado, cual = clave): string => (sinBits ? '00' : hex(h2(cual)));
const byteDe = (estado: Estado, casilla: Casilla): string =>
  typeof casilla === 'number' ? suH2(estado, casilla) : SIN_CLAVE[casilla];
/** El byte que se reparte delante de los dieciséis. */
const elBuscado = (estado: Estado): string => (estado.pregunta === 'vacia' ? SIN_CLAVE.vacia : suH2(estado));

/** La máscara: un uno por cada casilla que contesta que sí, menos los que ya se han borrado. */
function mascaraDe(estado: Estado): readonly boolean[] {
  const { pregunta, va, borrados } = estado;
  if (va !== 'comparado') return grupoDe(estado).map(() => false);
  let salen = 0;
  return grupoDe(estado).map((casilla) => {
    const si =
      pregunta === 'sin-clave' ? typeof casilla !== 'number' : byteDe(estado, casilla) === elBuscado(estado);
    if (si) salen += 1;
    return si && salen > borrados;
  });
}

const SUELO = 0.4;
const PASO = 2.2;
const enX = (i: number): number => (i - (CASILLAS - 1) / 2) * PASO;
const ANCHO = CASILLAS * PASO;
/** Los nombres de las filas van en una columna, a la izquierda. */
const NOMBRES = { x: -ANCHO / 2 - 4, ancho: 7.2 } as const;
const Z = {
  grupos: -9.6,
  hash: -6,
  buscado: -2.4,
  control: 0.5,
  mascara: 3.5,
  casillas: 7.8,
  bytes: 12.7,
} as const;
const FICHA = 2.06;
/** Los 64 bits del hash, a escala: 57 son H1 y 7 son H2. */
const HASH = { bit: ANCHO / 64, fondo: 3.2 } as const;
const X_H2 = ANCHO / 2 - 3.5 * HASH.bit;
const TAPADA = { alto: 1.6, fondo: 4.4 } as const;
/** Los grupos de la tabla, en pequeño y al lado de su nombre. Caben cuatro. */
const GRUPO = { paso: ANCHO / 4, ancho: ANCHO / 4 - 0.4, fondo: 2.1, letra: 1.9 } as const;
const enXGrupo = (g: number): number => (g - 1.5) * GRUPO.paso;

/** No son de ninguna pieza: en un teléfono no cabrían con la fila entera, y la letra de las dieciséis no se leería. */
const nombre = (id: string, renglones: readonly string[], z: number, mas: Mas = {}) =>
  caja(
    `nombre-${id}`,
    null,
    [NOMBRES.x, 0, z],
    [NOMBRES.ancho, 0.3, renglones.length * 1.55 + 0.35],
    'papel',
    {
      impresos: renglones.map((texto, i) =>
        letra(texto, 1.4, [0, (i - (renglones.length - 1) / 2) * 1.55], { letra: 'interfaz' }),
      ),
      ...mas,
    },
  );

function hash(estado: Estado): readonly Solido[] {
  const { clave, tabla, enciende } = estado;
  const comun = { aparte: [0, 1.7, -1.3], turno: 0.1 } as const;
  const [luz1, luz2] = [enciende === 'h1' ? 1 : 0, enciende === 'h2' ? 1 : 0];
  const bits = Math.log2(tabla.length);
  const suyo = suGrupo(clave, tabla.length);
  const x = enXGrupo(suyo);
  return [
    nombre('clave', [`clave ${String(clave)}`], Z.hash, { luz: Math.max(luz1, luz2) * 0.4 }),
    caja('los-64-bits', 'hash', [0, 0, Z.hash], [ANCHO + 0.2, 0.25, HASH.fondo + 0.5], 'carton', {
      tono: -0.3,
    }),
    caja('h1', 'hash/h1', [-3.5 * HASH.bit, 0.25, Z.hash], [57 * HASH.bit - 0.1, 1, HASH.fondo], 'cobre', {
      ...comun,
      luz: luz1,
      impresos: [
        letra('H1, 57 bits', 1.6, [bits > 0 ? -8 : 0, 0], { letra: 'interfaz' }),
        ...(bits > 0
          ? [
              letra(`acaba en ${suyo.toString(2).padStart(bits, '0')}`, 1.6, [8, 0], {
                letra: 'interfaz',
              }),
            ]
          : []),
      ],
    }),
    caja('h2', 'hash/h2', [X_H2, 0.25, Z.hash], [7 * HASH.bit - 0.1, 1, HASH.fondo], 'oro', {
      ...comun,
      luz: luz2,
      impresos: [letra('H2', 1.5, [0, -0.72], { letra: 'interfaz' }), letra(suH2(estado), 1.5, [0, 0.72])],
    }),
    // Cualquier sitio de la barra vale para salir de ella: el más corto es el que está delante del grupo.
    ...flecha(
      'elige-el-grupo',
      'hash/h1',
      [x, 0.9, Z.hash - HASH.fondo / 2],
      [x, SUELO + 0.05, Z.grupos + GRUPO.fondo / 2 - 0.4],
      { arco: 0.9, radio: 0.13 },
      { ...comun, luz: Math.max(0.1, luz1) },
    ),
  ];
}

/** Toda la tabla, con un cuadrito por casilla: con clave, vacía o borrada. El grupo que se mira está encendido. */
function grupos({ tabla, en, viene, enciende }: Estado): readonly Solido[] {
  const luz = enciende === 'grupos' ? 1 : 0.3;
  const mas = { aparte: [0, 2.4, -2.2], turno: 0 } as const;
  const cuadro = (GRUPO.ancho - GRUPO.letra - 0.3) / CASILLAS;
  const enXCuadro = (g: number, i: number): number =>
    enXGrupo(g) - GRUPO.ancho / 2 + GRUPO.letra + (i + 0.5) * cuadro;
  return [
    nombre('grupos', ['grupos'], Z.grupos),
    ...tabla.flatMap((grupo, g): readonly Solido[] => [
      caja(
        `grupo-${String(g)}`,
        'grupos',
        [enXGrupo(g), 0, Z.grupos],
        [GRUPO.ancho, SUELO, GRUPO.fondo],
        'carton',
        {
          ...mas,
          luz: g === en ? luz : 0,
          impresos: [letra(String(g), 1.6, [(GRUPO.letra - GRUPO.ancho) / 2, 0])],
        },
      ),
      ...grupo.map((casilla, i) =>
        caja(
          `cuadro-${String(g)}-${String(i)}`,
          'grupos',
          [enXCuadro(g, i), SUELO, Z.grupos],
          [cuadro - 0.08, 0.16, 1.3],
          casilla === 'vacia' ? 'estaño' : casilla === 'borrada' ? 'laca' : 'papel',
          { ...mas, tono: casilla === 'vacia' ? -0.3 : 0 },
        ),
      ),
    ]),
    ...(viene === null
      ? []
      : flecha(
          'salto',
          'grupos',
          [enXGrupo(viene) + 0.3 * GRUPO.ancho, SUELO + 0.2, Z.grupos],
          [enXGrupo(en) - 0.15 * GRUPO.ancho, SUELO + 0.2, Z.grupos],
          { arco: 1.4, radio: 0.16 },
          { ...mas, luz },
        )),
  ];
}

/** Las dieciséis copias del byte que se busca. Antes de copiarlo están todas debajo de H2. */
function buscado(estado: Estado): readonly Solido[] {
  const { va, pregunta, enciende } = estado;
  const copiado = va !== 'hash' && pregunta !== 'sin-clave';
  const unos = mascaraDe(estado);
  const [byte, deVacia] = [elBuscado(estado), pregunta === 'vacia'];
  return [
    nombre('buscado', [copiado ? `${deVacia ? '80' : 'H2'} × 16` : '16 copias'], Z.buscado),
    ...grupoDe(estado).map((_, i) =>
      caja(
        `buscado-${String(i)}`,
        'buscado',
        copiado ? [enX(i), SUELO, Z.buscado] : [X_H2, 0.3, Z.hash],
        copiado ? [FICHA, 0.5, FICHA] : [1.6, 0.3, 1.6],
        copiado && deVacia ? 'estaño' : 'oro',
        {
          tono: 0.15,
          luz: enciende === 'buscado' || (unos[i] === true && enciende === 'mascara') ? 1 : 0,
          impresos: copiado ? [letra(byte, 1.5)] : [],
          aparte: copiado ? [0, 1.3, -0.6] : [0, 0, 0],
          turno: 0.2,
        },
      ),
    ),
  ];
}

const DE_QUE = { 'con-clave': 'papel', vacia: 'estaño', borrada: 'laca' } as const;
const claseDe = (casilla: Casilla): keyof typeof DE_QUE =>
  typeof casilla === 'number' ? 'con-clave' : casilla;

function control(estado: Estado): readonly Solido[] {
  const { en, mira, enciende } = estado;
  const unos = mascaraDe(estado);
  const bytes = grupoDe(estado).map((casilla, i) => {
    const clase = claseDe(casilla);
    const luce =
      (enciende === 'vacias' && clase === 'vacia') ||
      (enciende === 'borrada' && clase === 'borrada') ||
      (enciende === 'claves' && clase === 'con-clave') ||
      (enciende === 'byte' && mira === i) ||
      (enciende === 'mascara' && unos[i] === true);
    return caja(
      `control-${String(i)}`,
      `control/${clase}`,
      [enX(i), SUELO, Z.control],
      [FICHA, 0.5, FICHA],
      DE_QUE[clase],
      {
        luz: luce ? 1 : 0,
        impresos: [letra(byteDe(estado, casilla), 1.6)],
        aparte: [0, 0.8, 0],
        turno: 0.4,
      },
    );
  });
  return [
    bandeja('suelo-del-control', 'control', bytes, { margen: 0.25, grosor: SUELO }, { tono: -0.3 }),
    ...bytes,
    nombre('control', ['control', `grupo ${String(en)}`], Z.control),
  ];
}

/** Un bit por casilla. El uno sube, y de él sale el hilo que va a su caja. Antes de comparar, cada bit está bajo su byte. */
function mascara(estado: Estado): readonly Solido[] {
  const { va, pregunta, abiertas, mira, enciende } = estado;
  const hay = va === 'comparado';
  const unos = mascaraDe(estado);
  const suyas = grupoDe(estado);
  const mas = { aparte: [0, 0.5, 0.3], turno: 0.6 } as const;
  return [
    nombre('mascara', ['máscara'], Z.mascara + 0.3),
    ...unos.flatMap((uno, i): readonly Solido[] => {
      const luz = enciende === 'mascara' ? (uno ? 1 : 0.35) : uno && abiertas.includes(i) ? 0.4 : 0;
      // Para saber si hay vacías basta con que la máscara no sea cero: no se va a ninguna casilla.
      const lleva = uno && (pregunta === 'h2' || (pregunta === 'sin-clave' && i === unos.indexOf(true)));
      return [
        caja(
          `bit-${String(i)}`,
          'mascara',
          hay ? [enX(i), 0, Z.mascara] : [enX(i), 0.05, Z.control],
          hay ? [FICHA, uno ? 1.5 : 0.5, 1.9] : [1.6, 0.3, 1.6],
          'aluminio',
          { ...mas, luz, impresos: hay ? [letra(uno ? '1' : '0', 1.6)] : [] },
        ),
        ...(lleva
          ? flecha(
              `a-su-caja-${String(i)}`,
              'mascara',
              [enX(i), 1.1, Z.mascara + 0.95],
              [
                enX(i),
                SUELO + (typeof suyas[i] === 'number' ? TAPADA.alto : 0.15) + 0.05,
                // En una caja destapada, hasta el borde: más adelante pisaría la clave.
                Z.casillas - TAPADA.fondo / 2 + (abiertas.includes(i) ? 0.2 : 0.35),
              ],
              { arco: 0.6, radio: 0.13 },
              { ...mas, luz: Math.max(0.15, mira === i ? 1 : luz) },
            )
          : []),
      ];
    }),
  ];
}

/** El valor que acompaña a cada clave en el dibujo. De dos cifras, para que no se confunda con ella. */
const valorDe = (clave: number): string => String(10 + ((clave * 37) % 90));

/** Una caja por clave, tapada mientras no se lee. Destapada enseña la clave y el valor. Donde no hay clave no hay caja. */
function casillas(estado: Estado): readonly Solido[] {
  const { abiertas, mira, enciende } = estado;
  const suyas = grupoDe(estado);
  const cajas = suyas.map((casilla, i) => {
    const llena = typeof casilla === 'number';
    const abierta = llena && abiertas.includes(i);
    return caja(
      `caja-${String(i)}`,
      abierta ? 'casillas/candidata' : 'casillas',
      [enX(i), SUELO, Z.casillas],
      [FICHA, !llena ? 0.15 : abierta ? 0.9 : TAPADA.alto, TAPADA.fondo],
      llena ? 'carton' : 'aluminio',
      {
        tono: llena ? (i % 2 === 0 ? 0.1 : -0.05) : -0.4,
        luz: abierta && mira === i && enciende === 'candidata' ? 0.6 : 0,
      },
    );
  });
  /** Una bandeja por línea de caché: cuatro casillas de 16 bytes. */
  const lineas = [0, 1, 2, 3].map((k) =>
    bandeja(
      `linea-${String(k)}`,
      'casillas',
      cajas.slice(4 * k, 4 * k + 4),
      { margen: 0.06, grosor: SUELO },
      { tono: k % 2 === 0 ? -0.45 : -0.1 },
    ),
  );
  return [
    ...lineas,
    ...cajas,
    nombre('casillas', ['casillas'], Z.casillas),
    ...suyas.flatMap((casilla, i): readonly Solido[] => {
      if (typeof casilla !== 'number') return [];
      const abierta = abiertas.includes(i);
      const pieza = abierta ? 'casillas/candidata' : 'casillas';
      const dentro = (id: string, z: number, texto: string, de: 'dato' | 'papel'): Solido =>
        caja(
          `${id}-${String(i)}`,
          pieza,
          [enX(i), SUELO + (abierta ? 0.9 : 0.5), Z.casillas + z],
          [FICHA - 0.2, abierta ? 0.8 : 0.3, 2],
          de,
          {
            luz: abierta && mira === i && enciende === 'candidata' ? 1 : 0,
            aparte: abierta ? [0, 1.2, 0] : [0, 0, 0],
            turno: 0.8,
            impresos: abierta ? [letra(texto, 1.35, [0, 0.25])] : [],
          },
        );
      return [
        dentro('clave', -1.04, String(casilla), 'dato'),
        dentro('valor', 1.04, valorDe(casilla), 'papel'),
      ];
    }),
  ];
}

/** Los tres bytes que puede haber, bit a bit. El primero dice si la casilla tiene clave. */
const BYTES = [
  { pieza: 'con-clave', byte: hex(h2(7)), dice: ['0 1111011', 'H2 de la 7'] },
  { pieza: 'vacia', byte: SIN_CLAVE.vacia, dice: ['1 0000000', 'vacía'] },
  { pieza: 'borrada', byte: SIN_CLAVE.borrada, dice: ['1 1111110', 'borrada'] },
] as const;
const MUESTRA = { paso: ANCHO / 3, ancho: ANCHO / 3 - 0.5, fondo: 3.5 } as const;

function unByte(): readonly Solido[] {
  const tarjeta = MUESTRA.ancho - FICHA - 0.1;
  return [
    nombre('un-byte', ['un byte'], Z.bytes),
    ...BYTES.flatMap(({ pieza, byte, dice }, i): readonly Solido[] => {
      const x = (i - 1) * MUESTRA.paso - MUESTRA.ancho / 2;
      const suya = `control/${pieza}`;
      return [
        caja(`muestra-${pieza}`, suya, [x + FICHA / 2, 0, Z.bytes], [FICHA, 0.5, FICHA], DE_QUE[pieza], {
          impresos: [letra(byte, 1.5)],
        }),
        caja(
          `bits-${pieza}`,
          suya,
          [x + MUESTRA.ancho - tarjeta / 2, 0, Z.bytes],
          [tarjeta, 0.3, MUESTRA.fondo],
          'papel',
          {
            impresos: [letra(dice[0], 1.5, [0, -0.8]), letra(dice[1], 1.5, [0, 0.8], { letra: 'interfaz' })],
          },
        ),
      ];
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...grupos(estado),
  ...hash(estado),
  ...buscado(estado),
  ...control(estado),
  ...mascara(estado),
  ...casillas(estado),
  ...unByte(),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -6, altura: 56 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
