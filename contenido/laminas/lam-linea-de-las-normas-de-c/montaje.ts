/**
 * Las normas de C en la misma cinta de años que las de C++. Delante están los borradores y lo que se publicó aparte. El último
 * par de años no cabe a esa escala, así que el viaje de `_Countof` va más cerca y diez veces más grande, con sus propios años.
 *
 * En la esquina hay un programa. En los casos va de edición en edición y lleva escrito lo que cada una dice de él.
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
  lengueta,
  luzDe,
  monton,
  programa,
  sitioDelTomo,
  SUBE,
  TABLA,
  tomo,
  xDe,
} from '../lam-linea-de-las-normas-de-cpp/cinta.ts';
import type { Lengueta, Momento, Programa } from '../lam-linea-de-las-normas-de-cpp/cinta.ts';

/** El último borrador es de octubre de 2026. */
const HOY = 2026.9;
export interface Estado extends Momento {
  /** Si no se dice, está en su esquina. */
  readonly programa?: Programa;
  /** De cada edición asoma el número con el que contesta un compilador que la sigue. */
  readonly numeros?: boolean;
  /** Las tres correcciones de C99 ya están dentro de N1256. */
  readonly corregida?: boolean;
}
export const REPOSO: Estado = { hasta: HOY };

/** Detrás de la mesa, y en los huecos entre los tomos, una ficha no tapa ningún año ni ningún nombre. */
const detras = (x: number): Programa['en'] => [x, 0, -12.9];
const entreTomos = (x: number): Programa['en'] => [x, TABLA.alto, -3.35];
const AREA = ['area(3, 4)'] as const;
const GETS = ['gets(v)'] as const;
const DIVIDE = ['a = 12 //*entre*/ 4', '    + 1;'] as const;
const CONSTANTE = ['constexpr'] as const;
const CON_CONTADOR = ['for (int i = 0;'] as const;
export const estadoDelPaso = pasosDe<Estado>({
  'de-una-edicion-a-otra': [
    { hasta: 1979, mira: 'normas/kr' },
    { hasta: 1990, mira: 'normas/c89' },
    { hasta: 2000, mira: 'normas/c99' },
    { hasta: 2012, mira: 'normas/c11' },
    { hasta: 2019, mira: 'normas/c17' },
    { hasta: 2024.9, mira: 'normas/c23' },
  ],
  'dos-argumentos-de-mas': [
    {
      hasta: 1979,
      mira: 'normas/kr',
      programa: { codigo: AREA, dice: 'no compara', cuerpo: 1.65, en: detras(-19.6) },
    },
    {
      hasta: 1990,
      mira: 'normas/c89',
      programa: { codigo: AREA, dice: 'no compara', cuerpo: 1.65, en: detras(0.5) },
    },
    {
      hasta: 2019,
      mira: 'normas/c17',
      programa: { codigo: AREA, dice: 'no compara', cuerpo: 1.25, en: entreTomos(1.08) },
    },
    {
      hasta: 2024.9,
      mira: 'normas/c23',
      programa: { codigo: AREA, dice: 'sobran dos', cuerpo: 1.25, en: entreTomos(13.34) },
    },
  ],
  'una-linea-y-dos-cuentas': [
    {
      hasta: 1990,
      mira: 'normas/c89',
      programa: { codigo: DIVIDE, dice: '12 / 4 + 1 = 4', cuerpo: 1.7, en: detras(0.5) },
    },
    {
      hasta: 2000,
      mira: 'normas/c99',
      programa: { codigo: DIVIDE, dice: '12 + 1 = 13', cuerpo: 1.7, en: detras(17.2) },
    },
  ],
  'el-final-de-gets': [
    {
      hasta: 2000,
      mira: 'normas/c99',
      programa: { codigo: GETS, dice: 'en la biblioteca', cuerpo: 1.6, en: detras(19.5) },
    },
    {
      hasta: 2008,
      corregida: true,
      mira: 'borradores/n1256',
      // En el sitio de N1570, que todavía no existe.
      programa: { codigo: GETS, dice: 'obsoleta', cuerpo: 1.4, en: [-7, TABLA.alto, 0.2] },
    },
    {
      hasta: 2012,
      corregida: true,
      mira: 'normas/c11',
      programa: { codigo: GETS, dice: 'ya no está', cuerpo: 1.3, en: [1.3, TABLA.alto, -2.75] },
    },
  ],
  'con-una-edicion-de-antes': [
    {
      hasta: 2024.9,
      mira: 'normas/c23',
      programa: { codigo: CONSTANTE, dice: 'compila', cuerpo: 1.23, en: entreTomos(13.34) },
    },
    {
      hasta: 2019,
      mira: 'normas/c17',
      programa: { codigo: CONSTANTE, dice: 'falta un ;', cuerpo: 1.23, en: entreTomos(1.08) },
    },
    {
      hasta: 2000,
      mira: 'normas/c99',
      programa: { codigo: CON_CONTADOR, dice: 'compila', cuerpo: 1.6, en: detras(18.2) },
    },
    {
      hasta: 1990,
      mira: 'normas/c89',
      programa: { codigo: CON_CONTADOR, dice: 'desde C99', cuerpo: 1.6, en: detras(0.5) },
    },
  ],
  'que-numero-contesta': [
    { hasta: 1990, numeros: true, mira: 'normas/c89' },
    { hasta: 1996, numeros: true, mira: 'normas/c95' },
    { hasta: 2000, numeros: true, mira: 'normas/c99' },
    { hasta: 2012, numeros: true, mira: 'normas/c11' },
    { hasta: 2019, numeros: true, mira: 'normas/c17' },
    { hasta: 2024.9, numeros: true, mira: 'normas/c23' },
    { hasta: HOY, numeros: true, mira: 'borradores/n3998' },
  ],
  'tres-correcciones': [
    { hasta: 2000, mira: 'normas/c99' },
    { hasta: 2002, mira: 'normas/correcciones' },
    { hasta: 2005, mira: 'normas/correcciones' },
    { hasta: 2007.6, mira: 'normas/correcciones' },
    { hasta: 2008, corregida: true, mira: 'borradores/n1256' },
  ],
  'un-operador': [
    { hasta: 2024.8, mira: 'countof/n3369' },
    { hasta: 2025.2, mira: 'countof/n3469' },
    { hasta: 2025.7, mira: 'countof/clang21' },
    { hasta: 2026.4, mira: 'countof/gcc16' },
    { hasta: HOY, mira: 'borradores/n3998' },
  ],
  'por-fuera': [
    { hasta: 2008, mira: 'aparte/tr24731' },
    { hasta: 2012, mira: 'normas/c11' },
    { hasta: 2017, mira: 'aparte/ts18661' },
    { hasta: 2024.9, mira: 'normas/c23' },
  ],
  'los-que-esperan': [
    { hasta: 2025.5, mira: 'aparte/ts6010' },
    { hasta: 2026.6, mira: 'aparte/ts25755' },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** De las que solo se sabe el año, a mitad de él. `numero` es lo que vale en ella `__STDC_VERSION__`, sin la L. */
const NORMAS = [
  { id: 'normas/kr', ano: 1978.5, nombre: 'K&R', ancho: 3.3, esNorma: false, numero: null },
  { id: 'normas/c89', ano: 1989.9, nombre: 'C89', ancho: 3.3, numero: 'no existe' },
  { id: 'normas/c95', ano: 1995.5, nombre: 'C95', ancho: 3.3, grueso: 0.1, numero: '199409' },
  { id: 'normas/c99', ano: 1999.9, nombre: 'C99', ancho: 3.3, numero: '199901' },
  { id: 'normas/c11', ano: 2011.9, nombre: 'C11', ancho: 3, numero: '201112' },
  { id: 'normas/c17', ano: 2018.5, nombre: 'C17', ancho: 3, numero: '201710' },
  { id: 'normas/c23', ano: 2024.8, nombre: 'C23', ancho: 3, numero: '202311' },
] as const;

const Z = { borradores: -1.4, aparte: 1.9, laUltima: 4.4, deCerca: 6.5 } as const;

const BORRADORES = [
  { id: 'borradores/n1256', ano: 2007.7, nombre: 'N1256', paginas: 552 },
  { id: 'borradores/n1570', ano: 2011.3, nombre: 'N1570', paginas: 701 },
  { id: 'borradores/n2310', ano: 2018.85, nombre: 'N2310', paginas: 535 },
  { id: 'borradores/n3220', ano: 2024.15, nombre: 'N3220', paginas: 759 },
  { id: 'borradores/n3998', ano: 2026.8, nombre: 'N3998', paginas: 793 },
] as const;

/** Los números van dentro de los tomos y del último borrador hasta que se pregunta por ellos. */
function losNumeros({ numeros = false, hasta, mira }: Estado): readonly Solido[] {
  const tira = (de: Omit<Lengueta, 'asoma' | 'luz'>, ano: number, lado: -1 | 1): Solido => {
    const asoma = numeros && ano <= hasta ? lado : 0;
    return lengueta({ ...de, asoma, luz: asoma === 0 ? 0 : luzDe(mira, de.pieza) });
  };
  const c2y = { id: 'borradores/n3998', ano: 2026.8 } as const;
  return [
    ...NORMAS.flatMap(({ id, ano, ancho, numero }) => {
      if (numero === null) return [];
      const [x, y, z] = sitioDelTomo(ano);
      return [tira({ pieza: id, dice: numero, ancho, en: [x, y + (ano <= hasta ? 0.13 : 0), z] }, ano, -1)];
    }),
    tira(
      {
        pieza: c2y.id,
        dice: '202ymm',
        ancho: 4.2,
        en: [xDe(c2y.ano), TABLA.alto + (c2y.ano <= hasta ? 0.25 : 0), Z.borradores],
      },
      c2y.ano,
      1,
    ),
  ];
}

/** Las tres correcciones de C99, cada una en su año. La de 2007 deja pasar el hilo que sale de N1256. */
const CORRECCIONES = [
  { ano: 2001.5, x: 22.55 },
  { ano: 2004.5, x: -19.25 },
  { ano: 2007.5, x: -14.1 },
] as const;
function lasCorrecciones({ corregida = false, hasta, mira }: Estado): readonly Solido[] {
  const id = 'normas/correcciones';
  return CORRECCIONES.map(({ ano, x }, i) => {
    const esta = ano <= hasta;
    const [, , z] = sitioDelTomo(ano);
    const en: Solido['en'] = corregida
      ? [xDe(2007.7), TABLA.alto + 0.1 + i * 0.06, Z.borradores]
      : [x, TABLA.alto, z];
    return caja(`${id}/${String(i)}`, id, en, [1.3, esta ? (corregida ? 0.04 : 0.16) : 0.02, 2.1], 'papel', {
      ...SUBE,
      luz: esta && !corregida ? luzDe(mira, id) : 0,
      impresos: esta && !corregida ? [letra(String(i + 1), 1.9)] : [],
    });
  });
}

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
          // Detrás de «2025». Más a la derecha lo taparía el hilo que va al borrador.
          letra('de cerca', 1.3, [-10.1 - CENTRO_DE_CERCA, -1.85], { letra: 'interfaz' }),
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

/** El programa con el que empieza el capítulo. */
const EN_SU_ESQUINA: Programa = { codigo: ['int area();', ...AREA], en: [20.4, 0, 9.2] };

const solidos = (estado: Estado): readonly Solido[] => [
  ...cinta('normas', estado),
  ...NORMAS.flatMap((una) => tomo(una, estado)),
  ...losNumeros(estado),
  ...lasCorrecciones(estado),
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
  programa('programa', estado.programa ?? EN_SU_ESQUINA),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
