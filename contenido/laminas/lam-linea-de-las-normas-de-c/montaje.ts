/**
 * Las normas de C en la misma cinta de años que las de C++. Delante están los borradores y lo que se publicó aparte. El último
 * par de años no cabe a esa escala, así que el viaje de `_Countof` va más cerca y diez veces más grande, con sus propios años.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import {
  carril,
  cinta,
  DELANTE_DEL_MONTON,
  ENTRE_RENGLONES,
  ficha,
  hilo,
  luzDe,
  monton,
  SUBE,
  TABLA,
  tomo,
  xDe,
} from '../lam-linea-de-las-normas-de-cpp/cinta.ts';
import type { Momento } from '../lam-linea-de-las-normas-de-cpp/cinta.ts';

/** El último borrador es de octubre de 2026. */
const HOY = 2026.9;
export type Estado = Momento;
export const REPOSO: Estado = { hasta: HOY };
export const estadoDelPaso = pasosDe<Estado>({
  'de-una-edicion-a-otra': [
    { hasta: 1979, mira: 'normas/kr' },
    { hasta: 1990, mira: 'normas/c89' },
    { hasta: 2000, mira: 'normas/c99' },
    { hasta: 2012, mira: 'normas/c11' },
    { hasta: 2019, mira: 'normas/c17' },
    { hasta: 2024.9, mira: 'normas/c23' },
  ],
  'un-operador': [
    { hasta: 2024.8, mira: 'countof/n3369' },
    { hasta: 2025.2, mira: 'countof/n3469' },
    { hasta: HOY, mira: 'borradores/n3998' },
    { hasta: HOY, mira: 'countof/clang21' },
    { hasta: HOY, mira: 'countof/gcc16' },
  ],
  'por-fuera': [
    { hasta: 2008, mira: 'aparte/tr24731' },
    { hasta: 2012, mira: 'normas/c11' },
    { hasta: 2017, mira: 'aparte/ts18661' },
    { hasta: 2024.9, mira: 'normas/c23' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** De las que solo se sabe el año, a mitad de él. */
const NORMAS = [
  { id: 'normas/kr', ano: 1978.5, nombre: 'K&R', ancho: 3.3, esNorma: false },
  { id: 'normas/c89', ano: 1989.9, nombre: 'C89', ancho: 3.3 },
  { id: 'normas/c95', ano: 1995.5, nombre: 'C95', ancho: 3.3, grueso: 0.1 },
  { id: 'normas/c99', ano: 1999.9, nombre: 'C99', ancho: 3.3 },
  { id: 'normas/c11', ano: 2011.9, nombre: 'C11', ancho: 3 },
  { id: 'normas/c17', ano: 2018.5, nombre: 'C17', ancho: 3 },
  { id: 'normas/c23', ano: 2024.8, nombre: 'C23', ancho: 3 },
] as const;

const Z = { borradores: -1.4, aparte: 1.9, laUltima: 4.4, deCerca: 6.5 } as const;

const BORRADORES = [
  { id: 'borradores/n1256', ano: 2007.7, nombre: 'N1256', paginas: 552 },
  { id: 'borradores/n1570', ano: 2011.3, nombre: 'N1570', paginas: 701 },
  { id: 'borradores/n2310', ano: 2018.85, nombre: 'N2310', paginas: 535 },
  { id: 'borradores/n3220', ano: 2024.15, nombre: 'N3220', paginas: 759 },
  { id: 'borradores/n3998', ano: 2026.8, nombre: 'N3998', paginas: 793 },
] as const;

const APARTE = [
  { id: 'aparte/tr24731', ano: 2007.5, nombre: 'TR 24731-1', ancho: 8, z: Z.aparte },
  { id: 'aparte/ts6010', ano: 2025.4, nombre: 'TS 6010', ancho: 5.8, z: Z.laUltima },
  { id: 'aparte/ts25755', ano: 2026.5, nombre: 'TS 25755', ancho: 6.2, z: Z.aparte, x: 22.1 },
] as const;

/** Por dónde va cada hilo, para no pasar por encima de ningún nombre. `alAno` es el de la norma a la que llega. */
const AL_MONTON = Z.borradores + DELANTE_DEL_MONTON;
const HILOS = [
  { id: 'aparte/tr24731', ano: 2007.5, alAno: 2011.9, de: [-9.6, 0.6, 1.6], a: [-7.8, 0.5, AL_MONTON] },
  { id: 'aparte/ts18661', ano: 2016.5, alAno: 2024.8, de: [6.8, 0.8, 1.9], a: [16.6, 0.5, AL_MONTON] },
  { id: 'aparte/ts6010', ano: 2025.4, alAno: 2018.5, de: [17.6, 0.6, 4.2], a: [9.6, 0.5, AL_MONTON] },
  { id: 'aparte/ts25755', ano: 2026.5, alAno: 2024.8, de: [20, 0.6, 1], a: [19.4, 0.5, AL_MONTON] },
] as const;

/** Las cinco partes de la coma flotante, cada una en su año. La última lleva el nombre. */
const PARTES = [2014.5, 2015.3, 2015.5, 2015.7, 2016.5] as const;
const FLOTANTE = { id: 'aparte/ts18661', ancho: 6.5, grueso: 0.16 } as const;
function lasCincoPartes({ hasta, mira }: Momento): readonly Solido[] {
  const luz = luzDe(mira, FLOTANTE.id);
  const ultima = PARTES.findLastIndex((ano) => ano <= hasta);
  return PARTES.map((ano, i) => {
    const esta = i <= ultima;
    return caja(
      `ts18661/${String(i)}`,
      FLOTANTE.id,
      [xDe(ano), TABLA.alto + i * (esta ? FLOTANTE.grueso : 0.01), Z.aparte],
      [FLOTANTE.ancho, esta ? FLOTANTE.grueso : 0.01, 1.9],
      'papel',
      {
        ...SUBE,
        tono: i % 2 === 0 ? 0 : -0.14,
        luz: esta ? luz : 0,
        impresos: i === ultima ? [letra('TS 18661', 1.2)] : [],
      },
    );
  });
}

/** Los dos años del operador, diez veces más grandes que en la cinta. */
const DE_CERCA = { izquierda: -24.4, ancho: 38.8, fondo: 5.4 } as const;
const CENTRO_DE_CERCA = DE_CERCA.izquierda + DE_CERCA.ancho / 2;
const deCerca = (ano: number): number => -22 + (ano - 2024.6) * 19;
const PARADAS = [
  { id: 'countof/n3369', ano: 2024.77, ancho: 7.2, dice: ['N3369', '_Lengthof'], compila: false },
  { id: 'countof/n3469', ano: 2025.15, ancho: 6.5, dice: ['N3469', '_Countof'], compila: false },
  { id: 'countof/clang21', ano: 2025.65, ancho: 6.5, dice: ['Clang 21'], compila: true },
  { id: 'countof/gcc16', ano: 2026.33, ancho: 5.2, dice: ['GCC 16'], compila: true },
] as const;
const bordeDe = (cual: 1 | 2 | 3, lado: -1 | 1): number =>
  deCerca(PARADAS[cual].ano) + (lado * PARADAS[cual].ancho) / 2;

/** De C99 a N1256 hay ocho años. El hilo va por el canal que queda entre los dos renglones. */
function elHiloDeN1256({ hasta, mira }: Momento): readonly Solido[] {
  const id = 'borradores/n1256';
  const [x, luz, tendida] = [xDe(2007.7), luzDe(mira, id), hasta >= 2007.7];
  const mas = { radio: 0.12, arco: 0.02, tendida };
  return [
    ...flecha(`${id}/sale`, id, [x, 0.5, Z.borradores - 1.45], [x, 0.5, ENTRE_RENGLONES], mas, {
      ...SUBE,
      luz,
    }),
    ...flecha(`${id}/llega`, id, [x, 0.5, ENTRE_RENGLONES], [xDe(1999.9), 0.5, ENTRE_RENGLONES], mas, {
      ...SUBE,
      luz,
    }),
  ];
}

function elOperador({ hasta, mira }: Momento): readonly Solido[] {
  const lleva = Math.min(Math.max(deCerca(hasta) - DE_CERCA.izquierda, 0.01), DE_CERCA.ancho);
  const [, , enClang, enGcc] = PARADAS;
  const alFrente = Z.deCerca + 2.45;
  return [
    caja(
      'de-cerca',
      'countof',
      [CENTRO_DE_CERCA, 0, Z.deCerca],
      [DE_CERCA.ancho, TABLA.alto, DE_CERCA.fondo],
      'carton',
      {
        ...SUBE,
        impresos: [
          ...[2025, 2026].map((ano) => letra(String(ano), 1.3, [deCerca(ano) - CENTRO_DE_CERCA, -1.85])),
          letra('2025 y 2026 de cerca', 1.2, [-4.9 - CENTRO_DE_CERCA, -1.85], { letra: 'interfaz' }),
        ],
      },
    ),
    caja(
      'de-cerca-pasado',
      'countof',
      [DE_CERCA.izquierda + lleva / 2, TABLA.alto, Z.deCerca - 0.93],
      [lleva, 0.08, 0.2],
      'oro',
      SUBE,
    ),
    // El trozo de la cinta que se ve aquí lleva el mismo color que el borde de este.
    caja(
      'de-cerca-borde',
      'countof',
      [CENTRO_DE_CERCA, TABLA.alto, Z.deCerca - 2.62],
      [DE_CERCA.ancho, 0.1, 0.16],
      'laca',
      SUBE,
    ),
    caja(
      'de-cerca-donde',
      'countof',
      [xDe(2025.6), TABLA.alto + 0.08, -6.02],
      [3.8, 0.1, 0.24],
      'laca',
      SUBE,
    ),
    ...PARADAS.map(({ id, ano, ancho, dice, compila }) => {
      const esta = ano <= hasta;
      return caja(
        `${id}/ficha`,
        id,
        [deCerca(ano), TABLA.alto, Z.deCerca + 0.75],
        [ancho, esta ? 0.6 : 0.02, 3.1],
        esta && compila ? 'aluminio' : 'papel',
        {
          ...SUBE,
          luz: esta ? luzDe(mira, id) : 0,
          impresos: esta
            ? dice.map((uno, i) => letra(uno, 1.2, [0, (i - (dice.length - 1) / 2) * 1.45]))
            : [],
        },
      );
    }),
    ...flecha(
      'clang-usa-el-nombre',
      enClang.id,
      [bordeDe(2, -1), 0.55, Z.deCerca + 0.75],
      [bordeDe(1, 1), 0.55, Z.deCerca + 0.75],
      { radio: 0.12, arco: 0.2, tendida: hasta >= enClang.ano },
      { ...SUBE, luz: luzDe(mira, enClang.id) },
    ),
    ...flecha(
      'gcc-usa-el-nombre',
      enGcc.id,
      [bordeDe(3, -1), 0.4, alFrente],
      [bordeDe(1, 1), 0.4, alFrente],
      { radio: 0.12, arco: 0.05, tendida: hasta >= enGcc.ano },
      { ...SUBE, luz: luzDe(mira, enGcc.id) },
    ),
    ...flecha(
      'al-borrador',
      'countof/n3469',
      [bordeDe(1, 1) - 0.4, 0.6, Z.deCerca - 0.7],
      [xDe(2026.8) - 1.8, 0.4, AL_MONTON + 0.1],
      { radio: 0.12, arco: 0.3, tendida: hasta >= HOY },
      { ...SUBE, luz: mira === 'borradores/n3998' ? 1 : 0 },
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...cinta('normas', estado),
  ...NORMAS.flatMap((una) => tomo(una, estado)),
  carril('borradores', { z: Z.borradores, fondo: 3.4, rotulo: 'borradores', en: 0.8 }),
  ...BORRADORES.flatMap((uno) => monton({ ...uno, z: Z.borradores }, estado)),
  carril('aparte', { z: Z.aparte, fondo: 2.6, rotulo: 'aparte', en: -6.4 }),
  caja('carril-la-ultima', 'aparte', [21.55, 0, Z.laUltima + 0.05], [7.5, TABLA.alto, 2.3], 'carton', {
    tono: -0.1,
  }),
  ...APARTE.map((uno) => ficha(uno, estado)),
  ...lasCincoPartes(estado),
  ...elOperador(estado),
  ...elHiloDeN1256(estado),
  ...HILOS.flatMap(({ ano, alAno, ...cual }) =>
    hilo(cual, Math.max(ano, alAno) <= estado.hasta, luzDe(estado.mira, cual.id)),
  ),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
