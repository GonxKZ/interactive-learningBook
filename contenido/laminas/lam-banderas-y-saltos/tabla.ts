/**
 * Las banderas y los saltos, como una tabla. Cada bandera encabeza una columna, con un hilo desde el sitio de la resta del
 * que sale, y cada salto es una fila que pone, debajo de cada una, lo que le pide.
 */
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  abajo,
  ALTO_DE_ALU,
  conLetra,
  DE_BANDERA,
  DE_CODIGO,
  hilo,
  papel,
  PEANA,
  POR_LETRA,
  TACO,
  TITULO,
  X_DE,
  xDeColumna,
  Z,
} from './escena.ts';
import type { Escena } from './escena.ts';
import type { Programa } from './programas.ts';
import { BANDERAS, COLUMNAS, cumple, PIDE, salta } from './saltos.ts';
import type { Bandera, NombreDeSalto, Pide } from './saltos.ts';

const NOMBRES = {
  'x86-64': { registro: 'rflags', cf: 'CF', of: 'OF', sf: 'SF', zf: 'ZF' },
  aarch64: { registro: 'NZCV', cf: 'C', of: 'V', sf: 'N', zf: 'Z' },
} as const;
const nombresEn = (isa: Programa['isa']) => (isa === 'aarch64' ? NOMBRES.aarch64 : NOMBRES['x86-64']);

/** El mástil se echa hacia atrás para que la tela se vea desde arriba. */
const ECHADO = 28;
const [ALTURA, ATRAS] = [Math.cos((ECHADO * Math.PI) / 180), Math.sin((ECHADO * Math.PI) / 180)];
const ZOCALO = 0.3;
const MASTIL = { alto: 1.9, grueso: 0.16, desde: 0.95, z: Z.banderas - 0.5 } as const;
const TELA = { ancho: 1.75, alto: 0.85, izada: 0.98, arriada: 0.06 } as const;
/** Una barra que toca los ocho bits del resultado: de ella sale ZF. */
const BARRA = { z: Z.resultado + 0.68, alto: 0.12 } as const;
/** De dónde sale cada una: de lo que se debe, del primer bit del resultado o de los ocho. */
const DE_DONDE = {
  cf: [-4.8, ALTO_DE_ALU, Z.alu + 0.9],
  of: [-4, ALTO_DE_ALU, Z.alu + 0.9],
  sf: [xDeColumna(COLUMNAS - 1), PEANA + TACO.cero, Z.resultado + TACO.fondo / 2],
  zf: [X_DE.zf - MASTIL.desde, PEANA + BARRA.alto, BARRA.z],
} as const satisfies Readonly<Record<Bandera, V3>>;

function unaBandera(cual: Bandera, nombre: string, vale: 0 | 1 | null): readonly Solido[] {
  const suya = abajo(cual);
  const mastil = X_DE[cual] - MASTIL.desde;
  const luz = vale ?? 0;
  const sube = luz === 1 ? TELA.izada : TELA.arriada;
  return [
    {
      id: `${cual}-mastil`,
      ...suya,
      forma: 'cilindro',
      en: [mastil, ZOCALO + (MASTIL.grueso / 2) * ATRAS, MASTIL.z],
      mide: [MASTIL.grueso, MASTIL.alto, MASTIL.grueso],
      giro: [-ECHADO, 0, 0],
      material: 'aluminio',
    },
    {
      id: `${cual}-tela`,
      ...suya,
      forma: 'caja',
      en: [mastil + 0.1 + TELA.ancho / 2, ZOCALO + sube * ALTURA, MASTIL.z - sube * ATRAS],
      mide: [TELA.ancho, TELA.alto, 0.08],
      giro: [-ECHADO, 0, 0],
      material: 'laca',
      luz,
    },
    papel(
      `${cual}-placa`,
      suya,
      [X_DE[cual], ZOCALO, Z.banderas + 0.45],
      [DE_BANDERA.ancho, 0.96],
      [conLetra(vale === null ? nombre : `${nombre} ${vale}`, 0, 0, 0.88, DE_CODIGO)],
    ),
    hilo(
      `hilo-a-${cual}`,
      suya,
      DE_DONDE[cual],
      [mastil, ZOCALO, Z.banderas - 0.9],
      luz,
      cual === 'zf' ? 0.15 : 0.5,
    ),
  ];
}

export function lasBanderas({ estado, programa, valores }: Escena): readonly Solido[] {
  const nombres = nombresEn(programa.isa);
  const [desde, hasta] = [X_DE.cf - 1.3, X_DE.zf + 1.3];
  const deCeros = estado.sabidas.includes('zf') ? valores.zf : 0;
  return [
    {
      id: 'zocalo-de-banderas',
      ...abajo('banderas'),
      forma: 'caja',
      en: [(desde + hasta) / 2, 0, Z.banderas],
      mide: [hasta - desde, ZOCALO, 2.1],
      material: 'ceramica',
    },
    papel(
      'letrero-de-banderas',
      abajo('banderas'),
      [TITULO.x, 0, Z.banderas + 0.35],
      [TITULO.ancho, 1.2],
      [conLetra(nombres.registro, 0, 0, 0.9, DE_CODIGO)],
    ),
    {
      id: 'barra-de-zf',
      ...abajo('zf'),
      forma: 'caja',
      en: [0, PEANA, BARRA.z],
      mide: [COLUMNAS, BARRA.alto, 0.12],
      material: 'cobre',
      luz: deCeros,
    },
    ...BANDERAS.flatMap((cual) =>
      unaBandera(cual, nombres[cual], estado.sabidas.includes(cual) ? valores[cual] : null),
    ),
  ];
}

/* ---- Los saltos ---- */

/** Un tablero para todos, y encima, un listón por cada salto. */
const TABLERO = 0.1;
const LISTON = 0.24;
const ENCIMA = TABLERO + LISTON;
const VEREDICTO = { x: 4.6, ancho: 3.1 } as const;
const PAPEL = 1.2;
const loQuePide = (pide: Pide): string =>
  'iguales' in pide ? (pide.iguales ? 'iguales' : 'distintas') : `a ${pide.vale}`;
/** Debajo de qué banderas va cada cosa que pide un salto. */
const sitioDe = (pide: Pide): { readonly x: number; readonly ancho: number } =>
  'iguales' in pide
    ? { x: (X_DE.of + X_DE.sf) / 2, ancho: DE_BANDERA.paso + DE_BANDERA.ancho }
    : { x: X_DE[pide.bandera], ancho: DE_BANDERA.ancho };
/** De qué pieza se habla al tocar cada uno. Los que no son ni «mayor» ni «menor» los cuenta la de todos. */
const PIEZA_DE = {
  jg: 'jg',
  jge: 'jg',
  jl: 'jg',
  'b.gt': 'jg',
  ja: 'ja',
  jae: 'ja',
  'b.hi': 'ja',
  js: 'saltos',
  jne: 'saltos',
} as const satisfies Readonly<Record<NombreDeSalto, string>>;

export function losSaltos({ estado, programa, valores }: Escena): readonly Solido[] {
  const [desde, hasta] = [TITULO.x - TITULO.ancho / 2 - 0.1, VEREDICTO.x + VEREDICTO.ancho / 2 + 0.1];
  const [primera, ultima] = [Z.saltos[0], Z.saltos[programa.saltos.length - 1] ?? Z.saltos[0]];
  const tablero: Solido = {
    id: 'tablero-de-saltos',
    ...abajo('saltos'),
    forma: 'caja',
    en: [(desde + hasta) / 2, 0, (primera + ultima) / 2],
    mide: [hasta - desde + 0.3, TABLERO, ultima - primera + 1.8],
    material: 'aluminio',
  };
  const filas = programa.saltos.flatMap((cual, fila): readonly Solido[] => {
    const suyo = abajo(PIEZA_DE[cual]);
    const z = Z.saltos[fila] ?? 0;
    const decidido = estado.deciden.includes(cual);
    const haSaltado = decidido && salta(cual, valores);
    return [
      {
        id: `liston-${fila}`,
        ...suyo,
        forma: 'caja',
        en: [(desde + hasta) / 2, TABLERO, z],
        mide: [hasta - desde, LISTON, 1.5],
        material: 'tungsteno',
      },
      papel(
        `salto-${fila}`,
        suyo,
        [TITULO.x, ENCIMA, z],
        [TITULO.ancho, PAPEL],
        [
          conLetra(
            cual,
            0.15 - TITULO.ancho / 2 + (cual.length * 0.84 * POR_LETRA.codigo) / 2,
            0,
            0.84,
            DE_CODIGO,
          ),
          conLetra('pide', 0.98, 0.02, 0.74),
        ],
      ),
      ...PIDE[cual].map((pide: Pide, lugar): Solido => {
        const { x, ancho } = sitioDe(pide);
        return papel(
          `pide-${fila}-${lugar}`,
          suyo,
          [x, ENCIMA, z],
          [ancho, PAPEL],
          [conLetra(loQuePide(pide), 0, 0, 0.84)],
          { luz: decidido && cumple(pide, valores) ? 1 : 0 },
        );
      }),
      papel(
        `veredicto-${fila}`,
        suyo,
        [VEREDICTO.x, ENCIMA, z],
        [VEREDICTO.ancho, PAPEL],
        decidido ? [conLetra(haSaltado ? 'salta' : 'no salta', 0, 0, 0.88)] : [],
        { luz: haSaltado ? 1 : 0 },
      ),
    ];
  });
  return [tablero, ...filas];
}
