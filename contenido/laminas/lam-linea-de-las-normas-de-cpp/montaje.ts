/**
 * Las ediciones de C++ en una cinta con los años. Delante de cada una está el borrador en el que se lee, y más cerca, lo que se
 * publicó aparte y las versiones de GCC y de Clang, cada una en su año. De ahí sale un hilo hasta el texto de su edición. Lo
 * que se estira hacia la izquierda es lo que hubo que esperar.
 *
 * Entre los compiladores hay un programa. En los casos se pone al lado de una edición y lleva escrito lo que pasa con él ahí.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { conCamara, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import {
  anchoDelPrograma,
  carril,
  cinta,
  DELANTE_DEL_MONTON,
  ficha,
  hilo,
  luzDe,
  monton,
  programa,
  TABLA,
  tomo,
  xDe,
} from './cinta.ts';
import type { Escrito, Momento, Programa } from './cinta.ts';

/** Se vota en junio de 2026, y el borrador siguiente es de julio. */
const HOY = 2026.9;
/** C++26 y N5050 ya están, y N5054 todavía no. */
const JUNIO = 2026.46;
export interface Estado extends Momento {
  /** Si no se dice, está en su sitio, entre los compiladores. */
  readonly programa?: Programa;
}
export const REPOSO: Estado = { hasta: HOY };

/** Detrás de la mesa, al lado de un tomo del renglón de atrás. Está lejos, y para que se lea en un teléfono lleva la letra grande. */
const detrasDe = (ano: number, escrito: Escrito): Programa => ({
  cuerpo: 1.7,
  ...escrito,
  en: [xDe(ano), 0, -12.9],
});

/**
 * A la derecha de lo último que ha salido, donde la mesa está todavía vacía. Lo de 2026 está en el borde, y ahí la ficha va al
 * suelo. `z` es hasta dónde llega por delante. Sin decir nada, hasta donde acaban los tomos.
 */
const MEDIO_TOMO = 2.5;
const ACABA_LA_MESA = TABLA.x + TABLA.ancho / 2;
const alLadoDe = (ano: number, dicho: Escrito, z = -3.2): Programa => {
  const escrito = { cuerpo: 1.25, ...dicho };
  const cabe = ano < 2026;
  const izquierda = cabe ? xDe(ano) + MEDIO_TOMO : ACABA_LA_MESA + 0.4;
  return { ...escrito, en: [izquierda + anchoDelPrograma(escrito) / 2, cabe ? TABLA.alto : 0, z] };
};
/** Con tres renglones o con cuatro, la ficha entra en el carril de los borradores para no tapar los años. */
const DE_TRES = -1.9;
const DE_CUATRO = -0.4;
/** A la altura de un borrador, y a la del que va delante. */
const EN_LOS_BORRADORES = 0.2;
const EN_EL_ULTIMO = 3.2;

const DOS_PRINT = ['print(int)', 'print(char*)'] as const;
const PLANTILLA = ['template<class T>'] as const;
const PROMESA = ['throw(int)'] as const;
const DE_1998 = ['cout << 4;'] as const;
const DE_2011 = ['for (auto n', '     : v)'] as const;
const DOS_ANGULOS = ['set<set<int>>'] as const;
const CIFRAS = ["1'234'567"] as const;
const CERROJO = ['Cerrojo mio =', '  cerrar(3);'] as const;
const APUNTAR = ['apuntar(', '  u8"año")'] as const;
const CANDADO = ['for (int n :', 'notas(', 'Candado(p)))'] as const;
const DOS_VECES = ['nota()', 'nota() const'] as const;
const CON_NOMBRE = ['nota(this', ' auto& self)'] as const;
const DOS_ARRAYS = ['a == b'] as const;
const EL_PRIMERO = ['cosas...[0]'] as const;
const EL_DE_DETRAS = ['turno++'] as const;
const COMPRUEBA = ['static_assert'] as const;
const PLIEGA = ['(n + ...)'] as const;
const QUE_EDICION = ['__cplusplus'] as const;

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
  'una-clase-en-c': [
    {
      hasta: 1980,
      mira: 'ediciones/con-clases',
      programa: detrasDe(1979.8, { codigo: ['c.sumar(3)'], dice: 'lo que escribes' }),
    },
    {
      hasta: 1980,
      mira: 'ediciones/con-clases',
      programa: detrasDe(1979.8, { codigo: ['sumar(&c, 3)'], dice: 'lo que ve C' }),
    },
  ],
  'dos-con-el-mismo-nombre': [
    {
      hasta: 1980,
      mira: 'ediciones/con-clases',
      programa: detrasDe(1979.8, { codigo: DOS_PRINT, dice: 'solo cabe una' }),
    },
    {
      hasta: 1986,
      mira: 'ediciones/cfront',
      programa: detrasDe(1985.8, { codigo: ['overload print;'], dice: 'caben las dos' }),
    },
    {
      hasta: 1989.6,
      mira: 'ediciones/cfront',
      programa: detrasDe(1985.8, { codigo: DOS_PRINT, dice: 'sin avisar antes' }),
    },
  ],
  'solo-en-el-manual': [
    {
      hasta: 1991,
      mira: 'ediciones/arm',
      programa: detrasDe(1990.5, { codigo: PLANTILLA, dice: 'solo en el manual' }),
    },
    {
      hasta: 1991.8,
      mira: 'ediciones/cfront',
      programa: detrasDe(1985.8, { codigo: PLANTILLA, dice: 'en Cfront 3.0' }),
    },
  ],
  'lo-retirado': [
    {
      hasta: 1991,
      mira: 'ediciones/arm',
      programa: detrasDe(1990.5, { codigo: PROMESA, dice: 'en el manual' }),
    },
    {
      hasta: 1999,
      mira: 'ediciones/cpp98',
      programa: detrasDe(1998.5, { codigo: PROMESA, dice: 'en la norma' }),
    },
    {
      hasta: 2012,
      mira: 'ediciones/cpp11',
      programa: alLadoDe(2011.5, { codigo: PROMESA, dice: 'con un aviso' }),
    },
    {
      hasta: 2018,
      mira: 'ediciones/cpp17',
      programa: alLadoDe(2017.5, { codigo: PROMESA, dice: 'no compila' }),
    },
  ],
  'adelante-y-atras': [
    {
      hasta: 1999,
      mira: 'ediciones/cpp98',
      programa: detrasDe(1998.5, { codigo: DE_1998, dice: 'compila' }),
    },
    {
      hasta: HOY,
      mira: 'ediciones/cpp26',
      programa: alLadoDe(2026.45, { codigo: DE_1998, dice: 'compila' }),
    },
    {
      hasta: 2012,
      mira: 'ediciones/cpp11',
      programa: alLadoDe(2011.5, { codigo: DE_2011, dice: 'compila' }, DE_TRES),
    },
    {
      hasta: 1999,
      mira: 'ediciones/cpp98',
      programa: detrasDe(1998.5, { codigo: DE_2011, dice: 'no compila' }),
    },
  ],
  'dos-angulos': [
    {
      hasta: 1999,
      mira: 'ediciones/cpp98',
      programa: detrasDe(1998.5, { codigo: DOS_ANGULOS, dice: 'no compila' }),
    },
    {
      hasta: 2004,
      mira: 'ediciones/cpp03',
      programa: alLadoDe(2003.5, { codigo: DOS_ANGULOS, dice: 'tampoco' }),
    },
    {
      hasta: 2012.1,
      mira: 'ediciones/cpp11',
      programa: alLadoDe(2011.5, { codigo: DOS_ANGULOS, dice: 'compila' }),
    },
  ],
  'un-apostrofo': [
    {
      hasta: 2012.1,
      mira: 'ediciones/cpp11',
      programa: alLadoDe(2011.5, { codigo: CIFRAS, dice: 'no compila' }),
    },
    {
      hasta: 2015,
      mira: 'ediciones/cpp14',
      programa: alLadoDe(2014.5, { codigo: CIFRAS, dice: 'es 1234567' }),
    },
  ],
  'sin-copiar': [
    {
      hasta: 2015,
      mira: 'ediciones/cpp14',
      programa: alLadoDe(2014.5, { codigo: CERROJO, dice: 'dos errores' }, DE_TRES),
    },
    {
      hasta: 2018,
      mira: 'ediciones/cpp17',
      programa: alLadoDe(2017.5, { codigo: CERROJO, dice: 'compila' }, DE_TRES),
    },
  ],
  'cambio-callado': [
    {
      hasta: 2018,
      mira: 'ediciones/cpp17',
      programa: alLadoDe(2017.5, { codigo: APUNTAR, dice: 'es un texto' }, DE_TRES),
    },
    {
      hasta: 2021,
      mira: 'ediciones/cpp20',
      programa: alLadoDe(2020.5, { codigo: APUNTAR, dice: 'es un bool' }, DE_TRES),
    },
  ],
  'un-bucle-que-no-acaba': [
    {
      hasta: 2021,
      mira: 'ediciones/cpp20',
      programa: alLadoDe(2020.5, { codigo: CANDADO, dice: '7 4 9' }, DE_CUATRO),
    },
    {
      hasta: 2024,
      mira: 'ediciones/cpp23',
      programa: alLadoDe(2023.5, { codigo: CANDADO, dice: 'no acaba' }, DE_CUATRO),
    },
  ],
  'nombrar-el-objeto': [
    {
      hasta: 2021,
      mira: 'ediciones/cpp20',
      programa: alLadoDe(2020.5, { codigo: DOS_VECES, dice: 'hacen falta' }, DE_TRES),
    },
    {
      hasta: 2024,
      mira: 'ediciones/cpp23',
      programa: alLadoDe(2023.5, { codigo: CON_NOMBRE, dice: 'basta una' }, DE_TRES),
    },
  ],
  'dos-arrays': [
    {
      hasta: 2024,
      mira: 'ediciones/cpp23',
      programa: alLadoDe(2023.5, { codigo: DOS_ARRAYS, dice: 'es falso' }),
    },
    {
      hasta: HOY,
      mira: 'ediciones/cpp26',
      programa: alLadoDe(2026.45, { codigo: DOS_ARRAYS, dice: 'no compila' }),
    },
  ],
  'que-documento-abro': [
    {
      hasta: 2024,
      mira: 'borradores/n4950',
      programa: alLadoDe(2023.4, { codigo: EL_PRIMERO, dice: 'no está' }, EN_LOS_BORRADORES),
    },
    {
      hasta: JUNIO,
      mira: 'borradores/n5050',
      programa: alLadoDe(2026.4, { codigo: EL_PRIMERO, dice: '§7.5.5.4' }, EN_LOS_BORRADORES),
    },
    {
      hasta: JUNIO,
      mira: 'borradores/n5050',
      programa: alLadoDe(2026.4, { codigo: EL_DE_DETRAS, dice: 'no está' }, EN_LOS_BORRADORES),
    },
    {
      hasta: HOY,
      mira: 'borradores/n5054',
      programa: alLadoDe(2026.5, { codigo: EL_DE_DETRAS, dice: '§12.4.7.2' }, EN_EL_ULTIMO),
    },
  ],
  'lo-que-trae-de-mas': [
    {
      hasta: 2006,
      mira: 'borradores/n1905',
      programa: alLadoDe(2003.9, { codigo: COMPRUEBA, dice: 'ya está', cuerpo: 1.3 }),
    },
    {
      hasta: 2012.1,
      mira: 'ediciones/cpp11',
      programa: alLadoDe(2011.5, { codigo: COMPRUEBA, dice: 'era de aquí' }),
    },
    {
      hasta: 2015,
      mira: 'borradores/n4296',
      programa: alLadoDe(2014.5, { codigo: PLIEGA, dice: 'ya está', cuerpo: 1.3 }),
    },
    {
      hasta: 2018,
      mira: 'ediciones/cpp17',
      programa: alLadoDe(2017.5, { codigo: PLIEGA, dice: 'era de aquí' }),
    },
  ],
  'que-numero-contesta': [
    {
      hasta: 1999,
      mira: 'ediciones/cpp98',
      programa: detrasDe(1998.5, { codigo: QUE_EDICION, dice: '199711' }),
    },
    {
      hasta: 2004,
      mira: 'ediciones/cpp03',
      programa: alLadoDe(2003.5, { codigo: QUE_EDICION, dice: '199711' }),
    },
    {
      hasta: 2012.1,
      mira: 'ediciones/cpp11',
      programa: alLadoDe(2011.5, { codigo: QUE_EDICION, dice: '201103' }),
    },
    {
      hasta: 2015,
      mira: 'ediciones/cpp14',
      programa: alLadoDe(2014.5, { codigo: QUE_EDICION, dice: '201402' }),
    },
    {
      hasta: 2018,
      mira: 'ediciones/cpp17',
      programa: alLadoDe(2017.5, { codigo: QUE_EDICION, dice: '201703' }),
    },
    {
      hasta: 2021,
      mira: 'ediciones/cpp20',
      programa: alLadoDe(2020.5, { codigo: QUE_EDICION, dice: '202002' }),
    },
    {
      hasta: 2024,
      mira: 'ediciones/cpp23',
      programa: alLadoDe(2023.5, { codigo: QUE_EDICION, dice: '202302' }),
    },
    {
      hasta: HOY,
      mira: 'ediciones/cpp26',
      programa: alLadoDe(2026.45, { codigo: QUE_EDICION, dice: '202603' }),
    },
  ],
  'probar-antes': [
    {
      hasta: 2005,
      mira: 'aparte/tr1',
      // En el sitio de N1905, que todavía no existe.
      programa: { codigo: ['<tr1/', '  memory>'], en: [-20, TABLA.alto, 0.3] },
    },
    {
      hasta: 2012.1,
      mira: 'ediciones/cpp11',
      programa: alLadoDe(2011.5, { codigo: ['<memory>'], dice: 'ya dentro' }),
    },
    {
      hasta: 2019,
      mira: 'aparte/corutinas',
      // Delante, en el sitio de los compiladores, que ahí todavía no hay ninguno.
      programa: { codigo: ['<experimental/', '  coroutine>'], cuerpo: 1.25, en: [9.8, TABLA.alto, 6.15] },
    },
    {
      hasta: 2021,
      mira: 'ediciones/cpp20',
      programa: alLadoDe(2020.5, { codigo: ['<coroutine>'], dice: 'ya dentro' }),
    },
  ],
  'cuanto-se-espera': [
    { hasta: 2011.7, mira: 'ediciones/cpp11' },
    { hasta: 2013.5, mira: 'compiladores/gcc481' },
    { hasta: 2015, mira: 'compiladores/clang34' },
    { hasta: 2017.8, mira: 'compiladores/clang5' },
    { hasta: 2020.7, mira: 'ediciones/cpp20' },
    { hasta: 2026.35, mira: 'compiladores/gcc16' },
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

/** Lo que enseñan a escribir las dos entradas del blog con el que empieza el capítulo. */
const EN_SU_SITIO: Programa = { codigo: [...EL_PRIMERO, ...EL_DE_DETRAS], en: [13.9, TABLA.alto, 8.3] };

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
  programa('programa', estado.programa ?? EN_SU_SITIO),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
