/**
 * Lo que apunta el núcleo, encima del oro: una ficha por hilo y, delante, lo que hay una sola vez para todo el proceso.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  codigo,
  EN_EL_TABLERO,
  EN_LA_TARJETA,
  ENCIMA,
  GRUESO,
  JUNTO,
  ORO,
  papelito,
  paraQueQuepa,
  rotulo,
  siEsta,
} from '../lam-anatomia-de-un-proceso/solidos.ts';
import type { Estado, Quien } from './casos.ts';
import {
  ANCHO,
  BANDEJA,
  COLUMNAS,
  COMUN,
  COMUNES,
  DE_LA_FICHA,
  DE_LO_COMUN,
  DE_UN_VALOR,
  enLoComun,
  FICHA,
  GUARDADOS,
  NUCLEO,
  QUIENES,
  REGISTROS,
  TARJETAS,
  xDelRegistro,
  zDeLaFila,
} from './planos.ts';
import type { Comun } from './planos.ts';

const PEGADO = { aparte: JUNTO, turno: 0.5 } as const;

const elSuelo = (): Solido =>
  caja('nucleo', null, [0, 0, NUCLEO.z], [30.6, ORO, NUCLEO.fondo], 'oro', {
    canto: 0.03,
    impresos: [rotulo('núcleo', 1.2, [-13.1, NUCLEO.fondo / 2 - 0.75])],
  });

/** Las tres fichas van en la misma bandeja, que sube con ellas para que no le tapen el nombre. */
const laBandeja = (): Solido =>
  caja('bandeja', 'fichas', [0, ORO, BANDEJA.z], [30.1, 0.12, BANDEJA.fondo], 'carton', {
    ...PEGADO,
    tono: 0.15,
    impresos: [rotulo('lo de cada hilo', 1.2, [0, BANDEJA.fondo / 2 - 0.7])],
  });

/** Un nombre de interfaz, o un valor, que tiene que caber en su tarjeta. */
const palabra = (texto: string, ancho: number, mayor: number, z: number): Impreso =>
  rotulo(texto, Math.min(mayor, ancho / (texto.length * 0.42)), [0, z]);
const valor = (texto: string, ancho: number, mayor: number, z: number): Impreso =>
  codigo(texto, paraQueQuepa(texto, ancho, mayor), [0, z]);

/** Un letrero que empieza en el borde de la izquierda. */
const aLaIzquierda = (texto: string, cuerpo: number, borde: number, z: number): Impreso =>
  rotulo(texto, cuerpo, [borde + (texto.length * 0.36 * cuerpo) / 2, z]);

/* ---- Las fichas ---- */

/** Una señal es del mismo color mientras espera a que alguien la recoja y cuando ya la tiene un hilo. */
const unaSenal = (
  id: string,
  pieza: string,
  en: V3,
  [ancho, fondo]: readonly [ancho: number, fondo: number],
  texto: Impreso,
): Solido =>
  caja(id, pieza, en, [ancho, 0.28, fondo], 'laca', {
    tono: 0.2,
    aparte: ENCIMA,
    turno: 0.3,
    impresos: [texto],
  });
const PIEZA_DE = { a: 'fichas/a', b: 'fichas/b', main: 'fichas/main' } as const;

function unaFicha(estado: Estado, quien: Quien): readonly Solido[] {
  const { x } = COLUMNAS[quien];
  const { nombre, numero, estado: comoEsta, bloquea, senal, tiene } = estado[quien];
  const pieza = PIEZA_DE[quien];
  const deLosRegistros = quien === 'main' ? 'fichas/main/registros' : pieza;
  const esta = tiene.ficha;
  const LLEVA = {
    numero: ['número', (ancho) => valor(numero, ancho, 2.2, -0.65)],
    estado: ['estado', (ancho) => palabra(comoEsta, ancho, 1.4, -0.65)],
    senales: [
      'bloquea',
      (ancho) => (bloquea === '' ? palabra('nada', ancho, 1.3, -0.65) : valor(bloquea, ancho, 2.2, -0.65)),
    ],
  } as const satisfies Readonly<
    Record<keyof typeof TARJETAS, readonly [nombre: string, lleva: (ancho: number) => Impreso]>
  >;
  return [
    // Donde no hay ficha se queda su sitio.
    caja(
      `sitio-de-la-ficha-${quien}`,
      null,
      [x, ORO, FICHA.z],
      [ANCHO - 0.2, 0.2, FICHA.fondo - 0.2],
      'carton',
      {
        ...PEGADO,
        tono: -0.3,
        impresos: esta ? [] : [rotulo('sin ficha', 1.4, [0, 0])],
      },
    ),
    siEsta(
      esta,
      caja(`ficha-${quien}`, pieza, [x, ORO, FICHA.z], [ANCHO, GRUESO, FICHA.fondo], 'carton', {
        ...PEGADO,
        tono: 0.15,
        impresos: [aLaIzquierda(`ficha de ${nombre}`, 1.2, -4.4, 4.25)],
      }),
    ),
    siEsta(
      esta,
      caja(
        `guardados-${quien}`,
        deLosRegistros,
        [x, EN_EL_TABLERO, GUARDADOS.z],
        [ANCHO - 0.1, GRUESO, GUARDADOS.fondo],
        'papel',
        {
          ...PEGADO,
          tono: 0.1,
          impresos: REGISTROS.map(({ nombre: cual, en: [dx] }) => codigo(cual, 1.05, [dx, 0.95])),
        },
      ),
    ),
    ...REGISTROS.map(({ nombre: cual, en: [, ancho] }, fila) =>
      siEsta(
        esta,
        caja(
          `hueco-de-${cual}-${quien}`,
          deLosRegistros,
          [xDelRegistro(quien, fila), EN_LA_TARJETA, DE_UN_VALOR.enLaFicha],
          [ancho - 0.1, 0.05, DE_UN_VALOR.fondo],
          'electrodo',
          PEGADO,
        ),
      ),
    ),
    ...(['numero', 'estado', 'senales'] as const).map((cual) => {
      const [dx, ancho] = TARJETAS[cual];
      const [rotulada, lleva] = LLEVA[cual];
      return siEsta(
        esta,
        caja(
          `${cual}-${quien}`,
          pieza,
          [x + dx, EN_EL_TABLERO, DE_LA_FICHA.z],
          [ancho, GRUESO, DE_LA_FICHA.fondo],
          'papel',
          { ...PEGADO, tono: 0.1, impresos: [lleva(ancho - 0.4), palabra(rotulada, ancho - 0.3, 1, 1.35)] },
        ),
      );
    }),
    siEsta(
      esta && senal !== '',
      unaSenal(
        `senal-${quien}`,
        pieza,
        [x + 3, EN_EL_TABLERO, DE_LA_FICHA.z + DE_LA_FICHA.fondo / 2 + 0.55],
        [3.3, 1],
        rotulo(`señal ${senal}`, 1, [0, 0], 'claro'),
      ),
    ),
  ];
}

/* ---- Lo común ---- */

const NOMBRES: Readonly<Record<Comun, string>> = {
  numero: 'número',
  tablas: 'tablas',
  descriptores: 'descriptores',
  manejadores: 'señales',
  carpeta: 'carpeta',
};
const LAS_COMUNES = [
  'numero',
  'tablas',
  'descriptores',
  'manejadores',
  'carpeta',
] as const satisfies readonly Comun[];
/** El nombre de cada una, en el borde de delante. */
const NOMBRE_EN = 1.95;

function escrito({ numero, carpeta, manejador }: Estado, cual: Comun, ancho: number): readonly Impreso[] {
  const cabe = ancho - 0.5;
  const POR_TARJETA = {
    numero: [valor(numero, cabe, 2.8, -0.6)],
    tablas: [],
    descriptores: [],
    manejadores: [valor(manejador ? '10 → avisa' : '10 → fin', cabe, 1.2, 0.35)],
    carpeta: [valor(carpeta, cabe, 1.9, -1.1)],
  } as const satisfies Readonly<Record<Comun, readonly Impreso[]>>;
  return POR_TARJETA[cual];
}

const lasComunes = (estado: Estado): readonly Solido[] =>
  LAS_COMUNES.map((cual) => {
    const [x, ancho] = COMUNES[cual];
    return caja(
      `comun-${cual}`,
      `comun/${cual}`,
      [x, EN_EL_TABLERO, DE_LO_COMUN.z],
      [ancho, GRUESO, DE_LO_COMUN.fondo],
      'papel',
      {
        ...PEGADO,
        tono: 0.1,
        impresos: [...escrito(estado, cual, ancho), rotulo(NOMBRES[cual], 1, [0, NOMBRE_EN])],
      },
    );
  });

/** Un cuadro por cada trozo de la memoria, en el mismo sitio en que está en ella. */
const TROZOS = [
  { trozo: 'suma', en: [-2.15, 0], material: 'papel', tono: 0.3, de: null },
  { trozo: 'global', en: [0, 0], material: 'dato', tono: 0, de: null },
  { trozo: 'main', en: [2.15, 0], material: 'papel', tono: 0.3, de: null },
  { trozo: 'pila-b', en: [-2.15, 1], material: 'carton', tono: 0.4, de: 'b' },
  { trozo: 'pila-a', en: [0, 1], material: 'carton', tono: 0.4, de: 'a' },
  { trozo: 'pila-main', en: [2.15, 1], material: 'carton', tono: 0.4, de: 'main' },
] as const satisfies readonly {
  readonly trozo: string;
  readonly en: readonly [dx: number, hilera: number];
  readonly material: Material;
  readonly tono: number;
  readonly de: Quien | null;
}[];
const lasTablas = (estado: Estado): readonly Solido[] =>
  TROZOS.map(({ trozo, en: [dx, hilera], material, tono, de }) =>
    siEsta(
      estado.memoria && (de === null || estado[de].tiene.pila),
      caja(
        `tablas-${trozo}`,
        'comun/tablas',
        enLoComun('tablas', dx, -1.45 + hilera * 1.7),
        [2, 0.3, 1.5],
        material,
        { ...PEGADO, tono, aparte: ENCIMA },
      ),
    ),
  );

const losDescriptores = ({ filas }: Estado): readonly Solido[] => {
  const [x, ancho] = COMUNES.descriptores;
  return filas.map((que, fila) =>
    caja(
      `fila-${String(fila)}`,
      'comun/descriptores',
      [x, EN_LA_TARJETA, zDeLaFila(fila)],
      [ancho - 0.4, 0.15, 0.9],
      'papel',
      {
        ...PEGADO,
        tono: que === '' ? -0.3 : 0.35,
        impresos: [
          codigo(String(fila), 0.95, [-ancho / 2 + 1.15, 0]),
          ...(que === '' ? [] : [codigo(que, 0.95, [0.6, 0])]),
        ],
      },
    ),
  );
};

const loQueLlega = ({ pendiente, busca }: Estado): readonly Solido[] => [
  siEsta(
    pendiente !== '',
    unaSenal(
      'pendiente',
      'comun/manejadores',
      enLoComun('manejadores', 0, -1.6),
      [2.7, 1.5],
      codigo(pendiente, 1.4, [0, 0], 'claro'),
    ),
  ),
  siEsta(
    busca !== '',
    papelito(
      'busca',
      'comun/carpeta',
      enLoComun('carpeta', 0, 0.6),
      [4.3, 1.2],
      [codigo(busca, paraQueQuepa(busca, 4, 1.1))],
    ),
  ),
];

/* ---- El conjunto ---- */

export const elNucleo = (estado: Estado): readonly Solido[] => [
  elSuelo(),
  laBandeja(),
  ...QUIENES.flatMap((quien) => unaFicha(estado, quien)),
  caja('comun', 'comun', [0, ORO, COMUN.z], [30.1, GRUESO, COMUN.fondo], 'carton', {
    ...PEGADO,
    tono: 0.15,
    impresos: [rotulo('lo de todo el proceso', 1.2, [0, COMUN.fondo / 2 - 0.75])],
  }),
  ...lasComunes(estado),
  ...lasTablas(estado),
  ...losDescriptores(estado),
  ...loQueLlega(estado),
];
