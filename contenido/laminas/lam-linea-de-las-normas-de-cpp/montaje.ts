/**
 * Las ediciones de C++ en una cinta con los años. Delante de cada una está el borrador en el que se lee, y más cerca, lo que se
 * publicó aparte y las versiones de GCC y de Clang, cada una en su año. De ahí sale un hilo hasta el texto de su edición. Lo
 * que se estira hacia la izquierda es lo que hubo que esperar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { conCamara, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { carril, cinta, DELANTE_DEL_MONTON, ficha, hilo, luzDe, monton, tomo, xDe } from './cinta.ts';
import type { Momento } from './cinta.ts';

/** Se vota en junio de 2026, y el borrador siguiente es de julio. */
const HOY = 2026.9;
export type Estado = Momento;
export const REPOSO: Estado = { hasta: HOY };
export const estadoDelPaso = pasosDe<Estado>({
  'de-una-edicion-a-otra': [
    { hasta: 1980, mira: 'ediciones/con-clases' },
    { hasta: 1986, mira: 'ediciones/cfront' },
    { hasta: 1991, mira: 'ediciones/arm' },
    { hasta: 1999, mira: 'ediciones/cpp98' },
    { hasta: 2012, mira: 'ediciones/cpp11' },
    { hasta: 2015, mira: 'ediciones/cpp14' },
    { hasta: HOY, mira: 'ediciones/cpp26' },
  ],
  'que-documento-abro': [
    { hasta: HOY, mira: 'ediciones/cpp23' },
    { hasta: HOY, mira: 'borradores/n4950' },
    { hasta: HOY, mira: 'ediciones/cpp26' },
    { hasta: HOY, mira: 'borradores/n5050' },
    { hasta: HOY, mira: 'borradores/n5054' },
  ],
  'probar-antes': [
    { hasta: 2005, mira: 'aparte/tr1' },
    { hasta: 2012, mira: 'ediciones/cpp11' },
    { hasta: 2019, mira: 'aparte/corutinas' },
    { hasta: 2021, mira: 'ediciones/cpp20' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** De las que solo se sabe el año, a mitad de él. */
const EDICIONES = [
  { id: 'ediciones/con-clases', ano: 1979.8, nombre: 'C con clases', ancho: 10.9, esNorma: false },
  { id: 'ediciones/cfront', ano: 1985.8, nombre: 'Cfront', ancho: 5.8, esNorma: false },
  { id: 'ediciones/arm', ano: 1990.5, nombre: 'ARM', ancho: 3.3, esNorma: false },
  { id: 'ediciones/cpp98', ano: 1998.5, nombre: 'C++98', ancho: 4.9 },
  { id: 'ediciones/cpp03', ano: 2003.5, nombre: 'C++03', ancho: 4.4 },
  { id: 'ediciones/cpp11', ano: 2011.5, nombre: 'C++11', ancho: 4.4 },
  { id: 'ediciones/cpp14', ano: 2014.5, nombre: 'C++14', ancho: 4.4 },
  { id: 'ediciones/cpp17', ano: 2017.5, nombre: 'C++17', ancho: 4.4 },
  { id: 'ediciones/cpp20', ano: 2020.5, nombre: 'C++20', ancho: 4.4 },
  { id: 'ediciones/cpp23', ano: 2023.5, nombre: 'C++23', ancho: 4.4 },
  { id: 'ediciones/cpp26', ano: 2026.45, nombre: 'C++26', ancho: 4.4 },
] as const;

const Z = { borradores: -1.4, elSiguiente: 1.8, aparte: 1.9, gcc: 4.8, clang: 7.3 } as const;

const BORRADORES = [
  { id: 'borradores/n1905', ano: 2005.8, nombre: 'N1905', paginas: 879 },
  { id: 'borradores/n3337', ano: 2012, nombre: 'N3337', paginas: 1324 },
  { id: 'borradores/n4296', ano: 2014.85, nombre: 'N4296', paginas: 1368 },
  { id: 'borradores/n4659', ano: 2017.2, nombre: 'N4659', paginas: 1622 },
  { id: 'borradores/n4861', ano: 2020.3, nombre: 'N4861', paginas: 1834 },
  { id: 'borradores/n4950', ano: 2023.35, nombre: 'N4950', paginas: 2134 },
  { id: 'borradores/n5050', ano: 2026.4, nombre: 'N5050', paginas: 2679 },
  // Salió un mes y medio después. Va delante, que a su lado no cabe.
  { id: 'borradores/n5054', ano: 2026.5, nombre: 'N5054', paginas: 2737, z: Z.elSiguiente },
] as const;

const APARTE = [
  { id: 'aparte/tr1', ano: 2004.5, nombre: 'TR1', ancho: 3.2, z: Z.aparte },
  { id: 'aparte/corutinas', ano: 2018.8, nombre: 'corutinas', ancho: 7.4, z: Z.aparte },
] as const;
const COMPILADORES = [
  { id: 'compiladores/gcc481', ano: 2013.4, nombre: 'GCC 4.8.1', ancho: 7.4, z: Z.gcc },
  { id: 'compiladores/gcc16', ano: 2026.3, nombre: 'GCC 16', ancho: 5.2, z: Z.gcc },
  { id: 'compiladores/clang34', ano: 2014, nombre: 'Clang 3.4', ancho: 7.4, z: Z.clang },
  { id: 'compiladores/clang5', ano: 2017.7, nombre: 'Clang 5', ancho: 5.8, z: Z.clang },
] as const;

/** Por dónde va cada hilo, para no pasar por encima de ningún nombre. `alAno` es el de la edición a la que llega. */
const AL_MONTON = Z.borradores + DELANTE_DEL_MONTON;
const HILOS = [
  {
    id: 'aparte/tr1',
    ano: 2004.5,
    alAno: 2011.5,
    de: [-17.6, 0.5, 2.6],
    a: [-6.8, 0.4, AL_MONTON + 0.2],
    arco: 0.1,
  },
  { id: 'aparte/corutinas', ano: 2018.8, alAno: 2020.5, de: [9.8, 0.6, 1], a: [10.4, 0.6, AL_MONTON] },
  { id: 'compiladores/gcc481', ano: 2013.4, alAno: 2011.5, de: [-3, 0.6, 3.9], a: [-4.4, 0.6, AL_MONTON] },
  { id: 'compiladores/gcc16', ano: 2026.3, alAno: 2020.5, de: [19.6, 0.6, 4.6], a: [12.2, 0.6, AL_MONTON] },
  { id: 'compiladores/clang34', ano: 2014, alAno: 2014.5, de: [2.1, 0.6, 6.4], a: [1.8, 0.6, AL_MONTON] },
  { id: 'compiladores/clang5', ano: 2017.7, alAno: 2017.5, de: [3.5, 0.6, 6.4], a: [3.4, 0.6, AL_MONTON] },
  { id: 'borradores/n1905', ano: 2005.8, alAno: 2003.5, de: [-18.2, 0.6, -2.9], a: [-19.6, 0.8, -3.3] },
] as const;

const solidos = (estado: Estado): readonly Solido[] => [
  ...cinta('ediciones', estado),
  ...EDICIONES.flatMap((una) => tomo(una, estado)),
  carril('borradores', { z: Z.borradores, fondo: 3.4, rotulo: 'borradores', en: -11.1 }),
  ...BORRADORES.flatMap((uno) => monton({ z: Z.borradores, ...uno }, estado)),
  carril('aparte', { z: Z.aparte, fondo: 2.6, rotulo: 'aparte', en: -10.9, x: -2.5, ancho: 43.8 }),
  ...APARTE.map((uno) => ficha(uno, estado)),
  carril('compiladores', { z: (Z.gcc + Z.clang) / 2, fondo: 5, rotulo: 'compiladores', en: -15 }),
  ...COMPILADORES.map((uno) => ficha(uno, estado, 'aluminio')),
  ...HILOS.flatMap(({ ano, alAno, ...cual }) =>
    hilo(cual, Math.max(ano, alAno) <= estado.hasta, luzDe(estado.mira, cual.id)),
  ),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
