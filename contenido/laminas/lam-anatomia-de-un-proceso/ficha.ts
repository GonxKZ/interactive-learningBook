/**
 * Lo que el núcleo apunta de un proceso: sus tarjetas, la tabla de lo que tiene abierto y los papeles con el valor de cada
 * registro, que están en el procesador mientras corre y en la ficha mientras espera.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import type { Parte } from './casos.ts';
import {
  DE_UN_VALOR,
  enLaTarjeta,
  enSuHueco,
  FILAS_DE_LA_TABLA,
  hileraDe,
  REGISTROS,
  suPieza,
  suyo,
  zDeLaFila,
  zDelHueco,
} from './planos.ts';
import type { Dibujar, Plano, Tarjeta } from './planos.ts';
import {
  anchoDelCodigo,
  codigo,
  EN_EL_TABLERO,
  EN_LA_TARJETA,
  ENCIMA,
  GRUESO,
  JUNTO,
  papelito,
  paraQueQuepa,
  rotulo,
  siEsta,
  TABLERO,
} from './solidos.ts';

const PEGADO = { aparte: JUNTO, turno: 0.5 } as const;

const NOMBRES: Readonly<Record<Tarjeta, string>> = {
  senales: 'señales',
  estado: 'estado',
  'registros-guardados': 'registros',
  tablas: 'tablas',
  numero: 'número',
  padre: 'padre',
  dueno: 'dueño',
  carpeta: 'carpeta',
  limites: 'límites',
};
const TARJETAS = [
  'senales',
  'estado',
  'registros-guardados',
  'tablas',
  'numero',
  'padre',
  'dueno',
  'carpeta',
  'limites',
] as const satisfies readonly Tarjeta[];
/** Con qué parte de la copia llega cada tarjeta. */
const LLEGA_CON: Readonly<Record<Tarjeta, Parte>> = {
  senales: 'tabla',
  estado: 'tabla',
  'registros-guardados': 'registros',
  tablas: 'memoria',
  numero: 'numero',
  padre: 'numero',
  dueno: 'tabla',
  carpeta: 'tabla',
  limites: 'tabla',
};
/** Dónde va el nombre en la cara de cada tarjeta. */
const NOMBRE_EN = 1.95;
const nombreDe = (plano: Plano, cual: Tarjeta): Impreso =>
  // La tarjeta del número es la más estrecha, y su nombre rozaría los bordes.
  rotulo(NOMBRES[cual], Math.min(1.3 * plano.letra, cual === 'numero' ? 1.12 : 2), [0, NOMBRE_EN]);

/* ---- Lo que lleva escrito cada tarjeta ---- */

/** Un valor grande, en el centro de su tarjeta. */
const valor = (texto: string, ancho: number, mayor: number, z = -0.6): Impreso =>
  codigo(texto, paraQueQuepa(texto, ancho - 0.8, mayor), [0, z]);

function escrito({ plano, de }: Dibujar, cual: Tarjeta, ancho: number): readonly Impreso[] {
  const { letra } = plano;
  // La cantidad acaba en el centro de la tarjeta, y su unidad empieza ahí.
  const conUnidad = (cantidad: string, unidad: string, z: number): readonly Impreso[] => [
    codigo(cantidad, 1.1, [-0.05 - anchoDelCodigo(cantidad, 1.1) / 2, z]),
    rotulo(unidad, 1.1, [0.3 + unidad.length * 0.17, z]),
  ];
  const POR_TARJETA: Readonly<Record<Tarjeta, () => readonly Impreso[]>> = {
    senales: () => [],
    'registros-guardados': () =>
      REGISTROS.map(({ nombre }, fila) =>
        codigo(nombre, 1.05, [-ancho / 2 + 0.1 + anchoDelCodigo(nombre, 1.05) / 2, zDelHueco(fila)]),
      ),
    tablas: () => [],
    estado: () => [codigo(de.estado, 2.5 * letra, [0, -1.35]), rotulo(de.como, 1.15 * letra, [0, 0.45])],
    numero: () => [valor(plano.quien, ancho, 2.8 * letra)],
    padre: () => [valor(de.padre, ancho, de.padre.length === 1 ? 2.8 * letra : 1.9)],
    dueno: () => [valor(de.dueno, ancho, 1.9, de.compara === '' ? -0.6 : -0.15)],
    carpeta: () => [valor(de.carpeta, ancho, 1.9, de.busca === '' ? -0.6 : -1.7)],
    limites: () => {
      // Lo que se compara va delante de los topes, sin taparlos.
      const [filas, pila] = de.noCabe === '' ? [-1.5, 0.1] : [-0.75, 0.6];
      return [...conUnidad(de.topeDeFilas, 'filas', filas), ...conUnidad('8 MiB', 'pila', pila)];
    },
  };
  return POR_TARJETA[cual]();
}

function tarjetas(dibujar: Dibujar): readonly Solido[] {
  const { plano } = dibujar;
  return TARJETAS.flatMap((cual) => {
    const tramo = plano.tarjetas[cual];
    if (tramo === undefined) return [];
    const [x, ancho] = tramo;
    const { z, fondo } = hileraDe(cual);
    return [
      suyo(dibujar, LLEGA_CON[cual])(true, (id, pieza) =>
        caja(id(cual), pieza(`ficha/${cual}`), [x, EN_EL_TABLERO, z], [ancho, GRUESO, fondo], 'papel', {
          ...PEGADO,
          tono: 0.1,
          impresos: [...escrito(dibujar, cual, ancho), nombreDe(plano, cual)],
        }),
      ),
    ];
  });
}

/* ---- Lo que va puesto encima ---- */

/** Un cuadro por cada trozo de la memoria, en el mismo orden y del mismo material. */
const TROZOS: readonly { readonly trozo: string; readonly material: Material; readonly tono: number }[] = [
  { trozo: 'instrucciones', material: 'papel', tono: 0.3 },
  { trozo: 'monton', material: 'carton', tono: 0.2 },
  { trozo: 'biblioteca', material: 'resina', tono: 0.1 },
  { trozo: 'pila', material: 'carton', tono: 0.4 },
];
function tablas(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const paso = ((plano.tarjetas.tablas?.[1] ?? 1) - 0.5) / TROZOS.length;
  return TROZOS.map(({ trozo, material, tono }, i) =>
    poner(trozo !== 'monton' || de.monton !== 'vacio', (id, pieza) =>
      caja(
        id(`tablas-${trozo}`),
        pieza('ficha/tablas'),
        enLaTarjeta(plano, 'tablas', (i - (TROZOS.length - 1) / 2) * paso, -0.75),
        [paso - 0.15, 0.3, 2.7],
        material,
        { ...PEGADO, tono, aparte: ENCIMA },
      ),
    ),
  );
}

/** Los bits de las veinte primeras señales, en dos filas. */
const BITS = { porFila: 10, ancho: 0.66, fondo: 0.7 } as const;
const enSuBit = (plano: Plano, numero: number): V3 =>
  enLaTarjeta(
    plano,
    'senales',
    (((numero - 1) % BITS.porFila) - (BITS.porFila - 1) / 2) * BITS.ancho,
    -2.3 + Math.floor((numero - 1) / BITS.porFila) * BITS.fondo,
  );
function senales(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  if (plano.tarjetas.senales === undefined) return [];
  const poner = suyo(dibujar, 'tabla');
  const [numero, nombre] = de.senal ?? [1, ''];
  return [
    poner(true, (id, pieza) => ({
      ...caja(id('bits'), pieza('ficha/senales'), enSuBit(plano, 1), [0.46, 0.12, 0.46], 'ceramica', PEGADO),
      copias: { cuantas: [BITS.porFila, 1, 2], paso: [BITS.ancho, 0, BITS.fondo] },
    })),
    poner(de.senal !== null, (id, pieza) =>
      caja(id('bit-puesto'), pieza('ficha/senales'), enSuBit(plano, numero), [0.56, 0.4, 0.56], 'dato', {
        ...PEGADO,
        luz: 0.9,
      }),
    ),
    poner(de.senal !== null, (id, pieza) =>
      papelito(
        id('senal'),
        pieza('ficha/senales'),
        enLaTarjeta(plano, 'senales', 0, -0.42),
        [6.6, 1.4],
        [codigo(`${String(numero)} ${nombre}`, 1.25)],
      ),
    ),
    poner(de.manejador, (id, pieza) =>
      papelito(
        id('manejador'),
        pieza('ficha/senales'),
        enLaTarjeta(plano, 'senales', 0, 0.85),
        [6.6, 1.05],
        [codigo('10 → una_mas', 1)],
      ),
    ),
  ];
}

/** Lo que se compara con el dueño o con un límite, y el nombre que se busca en la carpeta. */
function loQueSeMira(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'tabla');
  const enSuTarjeta = (cual: Tarjeta, nombre: string, texto: string, dz: number): Solido => {
    const ancho = (plano.tarjetas[cual]?.[1] ?? 4) - 0.3;
    return poner(texto !== '', (id, pieza) =>
      papelito(
        id(nombre),
        pieza(`ficha/${cual}`),
        enLaTarjeta(plano, cual, 0, dz),
        [ancho, 1.4],
        [codigo(texto, paraQueQuepa(texto, ancho - 0.3, 1.15))],
      ),
    );
  };
  return [
    ...(plano.quien === '7'
      ? []
      : [
          enSuTarjeta('dueno', 'compara', de.compara, -2.1),
          enSuTarjeta('limites', 'no-cabe', de.noCabe, -2.15),
        ]),
    enSuTarjeta('carpeta', 'busca', de.busca, 0.1),
  ];
}

/* ---- Los registros ---- */

/** El sitio donde se copian, que se queda vacío mientras el proceso corre. */
const huecosDeLosRegistros = (dibujar: Dibujar): readonly Solido[] =>
  REGISTROS.map(({ nombre }, fila) =>
    suyo(dibujar, 'registros')(true, (id, pieza) => {
      const [x, , z] = enSuHueco(dibujar.plano, fila);
      return caja(
        id(`hueco-${nombre}`),
        pieza('ficha/registros-guardados'),
        [x, EN_LA_TARJETA, z],
        [DE_UN_VALOR.ancho + 0.05, 0.06, DE_UN_VALOR.fondo + 0.05],
        'electrodo',
        PEGADO,
      );
    }),
  );

/** Dónde se pone el valor de cada registro mientras lo tiene el procesador. */
export const enElProcesador = (fila: number): V3 => [17.8, 2.66, -10.9 + fila * 1.95];
function valores({ plano, de, donde }: Dibujar): readonly Solido[] {
  const corre = de.registros === 'procesador';
  const textos = {
    siguiente: de.siguiente,
    cima: de.pila.at(-1) ?? 'main',
    resultado: de.resultado,
  } as const;
  return REGISTROS.map(({ cual, nombre }, fila) => {
    const texto = textos[cual];
    const uno = caja(
      `${nombre}-${plano.quien}`,
      corre ? `registros/${cual}` : suPieza(plano.quien, 'ficha/registros-guardados'),
      corre ? enElProcesador(fila) : enSuHueco(plano, fila),
      [DE_UN_VALOR.ancho, 0.3, DE_UN_VALOR.fondo],
      'papel',
      {
        tono: 0.35,
        aparte: ENCIMA,
        turno: 0.3,
        impresos: [codigo(texto, paraQueQuepa(texto, DE_UN_VALOR.ancho - 0.4, 1.1))],
      },
    );
    return siEsta(de.tiene.registros && de.registros !== 'nada', uno, donde(uno));
  });
}

/* ---- La tabla de lo que tiene abierto ---- */

function tabla(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'tabla');
  const {
    tabla: [x, ancho],
    letra,
  } = plano;
  // Con un tope más bajo, las que no se pueden usar desaparecen.
  const caben = Math.min(FILAS_DE_LA_TABLA.length, Number(de.topeDeFilas));
  return [
    poner(true, (id, pieza) =>
      caja(
        id('descriptores'),
        pieza('ficha/descriptores'),
        [x, EN_EL_TABLERO, -1.45],
        [ancho, GRUESO, 1.55],
        'papel',
        { ...PEGADO, tono: 0.1, impresos: [rotulo('descriptores', (ancho - 0.5) / 4.75, [0, 0])] },
      ),
    ),
    ...FILAS_DE_LA_TABLA.map((fila) => {
      const que = de.filas[fila];
      const numero = String(fila);
      return poner(fila < caben, (id, pieza) =>
        caja(
          id(`fila-${numero}`),
          pieza(fila < 3 ? `ficha/descriptores/${numero}` : 'ficha/descriptores'),
          [x, EN_EL_TABLERO, zDeLaFila(fila)],
          [ancho, GRUESO, 1.85],
          'papel',
          {
            ...PEGADO,
            tono: que === '' ? -0.25 : 0.2,
            impresos: [
              codigo(numero, 1.35 * letra, [-ancho / 2 + 0.65 * letra, 0]),
              ...(que === ''
                ? []
                : [codigo(que, paraQueQuepa(que, ancho - 1.6 * letra, 1.15), [0.55 * letra, 0])]),
            ],
          },
        ),
      );
    }),
    poner(true, (id, pieza) =>
      caja(
        id('hasta-donde'),
        pieza('ficha/descriptores'),
        [x, EN_EL_TABLERO, zDeLaFila(caben) - 0.57],
        [ancho, GRUESO, 0.9],
        'papel',
        {
          ...PEGADO,
          tono: -0.1,
          impresos: [rotulo(`hasta la ${String(Number(de.topeDeFilas) - 1)}`, 0.8, [0, 0])],
        },
      ),
    ),
  ];
}

export const fichaDe = (dibujar: Dibujar): readonly Solido[] => [
  ...tarjetas(dibujar),
  ...tablas(dibujar),
  ...senales(dibujar),
  ...loQueSeMira(dibujar),
  ...huecosDeLosRegistros(dibujar),
  ...valores(dibujar),
  ...tabla(dibujar),
];

/** Una ficha libre: el hueco de cada tarjeta, con su nombre y nada dentro. Al llegar la tarjeta, lo tapa. */
export function huecosDe({ plano, de }: Pick<Dibujar, 'plano' | 'de'>): readonly Solido[] {
  const hueco = (nombre: string, [x, ancho]: readonly [number, number], z: number, fondo: number) =>
    ({
      id: `hueco-${nombre}`,
      pieza: suPieza(plano.quien, `ficha/${nombre}`),
      forma: 'caja',
      en: [x, EN_EL_TABLERO, z],
      mide: [ancho - 0.1, 0.06, fondo - 0.1],
      material: 'electrodo',
      aparte: TABLERO,
      turno: 0.6,
    }) as const satisfies Solido;
  return [
    ...(['tablas', 'registros-guardados', 'estado', 'numero', 'padre', 'carpeta'] as const).map(
      (cual): Solido => {
        const { z, fondo } = hileraDe(cual);
        return {
          ...hueco(cual, plano.tarjetas[cual] ?? [0, 1], z, fondo),
          impresos: de.tiene[LLEGA_CON[cual]] ? [] : [nombreDe(plano, cual)],
        };
      },
    ),
    {
      ...hueco('descriptores', plano.tabla, 5.05, 14.4),
      impresos: de.tiene.tabla ? [] : [rotulo('descriptores', (plano.tabla[1] - 0.5) / 4.75, [0, -4.7])],
    },
  ];
}
