/**
 * Los procesadores y los valores de los registros, que están en uno de ellos mientras el hilo corre y en su ficha mientras
 * espera. A la derecha queda un sitio en el que no hay ninguno: ahí se pone la ficha de `hola` cuando le toca a otro
 * programa.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  codigo,
  EN_EL_TABLERO,
  ENCIMA,
  GRUESO,
  JUNTO,
  ORO,
  paraQueQuepa,
  rotulo,
  siEsta,
} from '../lam-anatomia-de-un-proceso/solidos.ts';
import type { Pieza } from '../lam-anatomia-de-un-proceso/solidos.ts';
import type { Estado, Hilo, Procesador, Quien } from './casos.ts';
import {
  ANCHO,
  COLUMNAS,
  DE_UN_VALOR,
  enElProcesador,
  enLaFicha,
  PROCESADOR,
  QUIENES,
  REGISTROS,
  xDelRegistro,
} from './planos.ts';
import type { Registro } from './planos.ts';

const PEGADO = { aparte: JUNTO, turno: 0.4 } as const;
export const PROCESADORES = ['a', 'b'] as const satisfies readonly Procesador[];

/* ---- Quién tiene cada uno ---- */

/** El hilo que está en un procesador, si es de los tres. */
export const quienEsta = (estado: Estado, procesador: Procesador): Quien | null =>
  QUIENES.find((quien) => estado[quien].registros === procesador) ?? null;

function conQuien(estado: Estado, procesador: Procesador): string {
  const quien = quienEsta(estado, procesador);
  if (quien !== null) return `con ${estado[quien].nombre}`;
  if (procesador === 'a' && estado.hola === 'procesador') return 'con hola';
  return estado.conOtro === procesador ? 'con otro' : 'libre';
}

const DE_QUE_PIEZA: Readonly<Record<Procesador, (cual: Registro) => string>> = {
  a: (cual) => `procesador-1/${cual}`,
  b: (cual) => (cual === 'eax' ? 'procesador-2/eax' : 'procesador-2'),
};
const LA_ENTERA = { a: 'procesador-1', b: 'procesador-2' } as const;

/* ---- Los procesadores ---- */

const hayDe = ({ procesadores }: Estado, procesador: Procesador): boolean =>
  procesador === 'a' || procesadores === 2;

const unProcesador = (estado: Estado, procesador: Procesador): readonly Solido[] => {
  const hay = hayDe(estado, procesador);
  const { x } = COLUMNAS[procesador];
  return [
    siEsta(
      hay,
      caja(
        `procesador-${procesador}`,
        LA_ENTERA[procesador],
        [x, 0, PROCESADOR.z],
        [ANCHO, PROCESADOR.alto, PROCESADOR.fondo],
        'resina',
        {
          ...PEGADO,
          tono: 0.15,
          impresos: [
            ...REGISTROS.map(({ nombre, en: [dx] }) => codigo(nombre, 1.1, [dx, -0.15], 'claro')),
            rotulo(`procesador ${conQuien(estado, procesador)}`, 1.2, [0, 1.6], 'claro'),
          ],
        },
      ),
    ),
    ...REGISTROS.map(({ cual, nombre, en: [, ancho] }, fila) =>
      siEsta(
        hay,
        caja(
          `sitio-de-${nombre}-${procesador}`,
          DE_QUE_PIEZA[procesador](cual),
          [xDelRegistro(procesador, fila), PROCESADOR.alto, DE_UN_VALOR.enElProcesador],
          [ancho, 0.05, DE_UN_VALOR.fondo + 0.1],
          'electrodo',
          PEGADO,
        ),
      ),
    ),
  ];
};

/** Donde no hay procesador: al lado de los otros dos, porque son tres hilos, y en el de B cuando solo hay uno. */
const sinProcesador = (columna: Quien, vacio: boolean): Solido =>
  caja(
    `sin-procesador-${columna}`,
    null,
    [COLUMNAS[columna].x, 0, PROCESADOR.z],
    [ANCHO, 0.3, PROCESADOR.fondo],
    'carton',
    { ...PEGADO, tono: -0.25, impresos: vacio ? [rotulo('sin procesador', 1.2, [0, 0])] : [] },
  );

/* ---- Los valores ---- */

/** Lo que pone en el papel de cada registro. Los dos últimos son direcciones, y se dice de qué. */
const valorDe = ({ siguiente, eax }: Pick<Hilo, 'siguiente' | 'eax'>, cual: Registro): string =>
  ({ siguiente, eax, pila: 'pila', propio: 'suyo' })[cual];

const papel = (id: string, pieza: Pieza, fila: number, en: V3, texto: string, deDato: boolean): Solido => {
  const ancho = (REGISTROS[fila]?.en[1] ?? 1) - 0.15;
  return caja(id, pieza, en, [ancho, 0.3, DE_UN_VALOR.fondo], deDato ? 'dato' : 'papel', {
    tono: deDato ? 0 : 0.35,
    luz: deDato ? 0.5 : 0,
    aparte: ENCIMA,
    turno: 0.3,
    impresos: [codigo(texto, paraQueQuepa(texto, ancho - 0.2, 1.35), [0, 0], deDato ? 'claro' : 'tinta')],
  });
};

/** De qué pieza son los registros de un hilo cuando están guardados. */
const EN_QUE_FICHA = { a: 'fichas/a', b: 'fichas/b', main: 'fichas/main/registros' } as const;
function losValores(estado: Estado, quien: Quien): readonly Solido[] {
  const hilo = estado[quien];
  const { registros } = hilo;
  const enUno = registros === 'a' || registros === 'b' ? registros : null;
  return REGISTROS.map(({ cual, nombre }, fila) =>
    siEsta(
      registros !== 'nada',
      papel(
        `${nombre}-${quien}`,
        enUno === null ? EN_QUE_FICHA[quien] : DE_QUE_PIEZA[enUno](cual),
        fila,
        enUno === null ? enLaFicha(quien, fila) : enElProcesador(enUno, fila),
        valorDe(hilo, cual),
        cual === 'eax' && hilo.delContador,
      ),
    ),
  );
}

/* ---- El otro programa ---- */

/** `hola` es el proceso de la lámina anterior, a punto de llamar a `fork`. */
const DE_HOLA = { siguiente: 'fork', eax: '5' } as const;
const EN_SU_SITIO = COLUMNAS.main.x;
/** Sus tablas, un cuadro por cada trozo de su memoria. */
export const TABLAS_DE_HOLA = { x: EN_SU_SITIO - 2.95, z: 0.35 } as const;
function elOtroPrograma({ hola, tablas }: Estado): readonly Solido[] {
  const esta = hola !== 'fuera';
  return [
    siEsta(
      esta,
      caja(
        'oro-de-hola',
        null,
        [EN_SU_SITIO, 0, PROCESADOR.z],
        [ANCHO + 0.1, ORO + 0.15, PROCESADOR.fondo + 0.1],
        'oro',
        { canto: 0.03 },
      ),
    ),
    siEsta(
      esta,
      caja(
        'ficha-de-hola',
        null,
        [EN_SU_SITIO, ORO + 0.15, PROCESADOR.z],
        [ANCHO - 0.3, GRUESO, PROCESADOR.fondo - 0.3],
        'carton',
        {
          ...PEGADO,
          tono: 0.15,
          impresos: [
            ...REGISTROS.map(({ nombre, en: [dx] }) => codigo(nombre, 1, [dx, -0.2])),
            rotulo('ficha de hola', 1.15, [1.9, 1.5]),
          ],
        },
      ),
    ),
    siEsta(esta, {
      ...caja(
        'tablas-de-hola',
        tablas === 'de-hola' ? 'comun/tablas' : null,
        [TABLAS_DE_HOLA.x - 1.05, EN_EL_TABLERO + 0.15, TABLAS_DE_HOLA.z],
        [0.85, 0.35, 1.4],
        'papel',
        { ...PEGADO, tono: 0.3 },
      ),
      copias: { cuantas: [3, 1, 1], paso: [1.05, 0, 0] },
    }),
    ...REGISTROS.map(({ cual, nombre }, fila) => {
      const corre = hola === 'procesador';
      const [x, , z] = enElProcesador('main', fila);
      return siEsta(
        esta,
        papel(
          `${nombre}-hola`,
          corre ? DE_QUE_PIEZA.a(cual) : null,
          fila,
          corre ? enElProcesador('a', fila) : [x, EN_EL_TABLERO + 0.15, z],
          valorDe(DE_HOLA, cual),
          false,
        ),
      );
    }),
  ];
}

/* ---- El conjunto ---- */

export const losProcesadores = (estado: Estado): readonly Solido[] => [
  sinProcesador('b', estado.procesadores === 1),
  sinProcesador('main', estado.hola === 'fuera'),
  ...PROCESADORES.flatMap((procesador) => unProcesador(estado, procesador)),
  ...elOtroPrograma(estado),
  ...QUIENES.flatMap((quien) => losValores(estado, quien)),
];
