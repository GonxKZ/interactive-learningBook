/**
 * Qué criterio sube, cuál baja y qué pone en su tarjeta en cada paso. Los números salen de los programas de
 * `ejemplos/criterios-de-diseno-de-lenguajes` y de `ejemplos/optimizacion/niveles`, y una prueba los compara con ellos.
 */
import { pasosDe } from '#dominio/montaje/formas.ts';

export type Criterio =
  | `hoare/${'sencillez' | 'traduccion' | 'seguridad' | 'codigo' | 'legibilidad'}`
  | `despues/${'ortogonalidad' | 'por-dentro' | 'crecer' | 'salida' | 'comodidad'}`;

/** Lo que pone en su tarjeta, en uno o dos renglones de trece letras como mucho. */
export type Tarjetas = Readonly<Partial<Record<Criterio, readonly string[]>>>;

/** Los que chocan, cada uno con el nombre de su barra. */
export type Choque =
  | `sencillez-${'ortogonalidad' | 'por-dentro' | 'crecer'}`
  | `seguridad-${'crecer' | 'salida' | 'comodidad' | 'codigo'}`
  | 'legibilidad-comodidad'
  | 'traduccion-codigo';
export type Ayuda = 'sencillez-traduccion' | 'traduccion-seguridad' | 'codigo-seguridad';

export interface Estado {
  /** El criterio del que habla el paso. */
  readonly mira: Criterio | null;
  /** El choque del que se habla. Su barra se enciende. */
  readonly choque?: Choque;
  /** El otro con el que se compara, que también tiene que verse. */
  readonly con?: Criterio;
  readonly sube?: Tarjetas;
  readonly baja?: Tarjetas;
  /** Los que se quedan como estaban y tienen algo que decir. */
  readonly igual?: Tarjetas;
  readonly ayudas?: readonly Ayuda[];
}
export const REPOSO: Estado = { mira: null };

/** Lo que pide cada uno, cuando no se está contando ningún caso. Con diez letras se lee también en el papel. */
export const LO_QUE_PIDE: Readonly<Record<Criterio, readonly string[]>> = {
  'hoare/sencillez': ['saberlo', 'entero'],
  'hoare/traduccion': ['no hacer', 'esperar'],
  'hoare/seguridad': ['ver los', 'errores'],
  'hoare/codigo': ['no perder', 'tiempo'],
  'hoare/legibilidad': ['que lo lea', 'otro'],
  'despues/ortogonalidad': ['combinarlo', 'todo'],
  'despues/por-dentro': ['fácil', 'de hacer'],
  'despues/crecer': ['añadir', 'lo tuyo'],
  'despues/salida': ['saltarse', 'los tipos'],
  'despues/comodidad': ['pocas', 'teclas'],
};

/** Lo que ya ha subido o bajado se queda así en los pasos siguientes. */
function seguidos(...pasos: readonly Estado[]): readonly Estado[] {
  const hechos: Estado[] = [];
  for (const paso of pasos) {
    const antes = hechos.at(-1);
    hechos.push({
      ...paso,
      sube: { ...antes?.sube, ...paso.sube },
      baja: { ...antes?.baja, ...paso.baja },
    });
  }
  return hechos;
}

const [SENCILLEZ, TRADUCCION, SEGURIDAD, CODIGO, LEGIBILIDAD] = [
  'hoare/sencillez',
  'hoare/traduccion',
  'hoare/seguridad',
  'hoare/codigo',
  'hoare/legibilidad',
] as const;
const [ORTOGONALIDAD, POR_DENTRO, CRECER, SALIDA, COMODIDAD] = [
  'despues/ortogonalidad',
  'despues/por-dentro',
  'despues/crecer',
  'despues/salida',
  'despues/comodidad',
] as const;

const DIEZ_NO_ES_VEINTE = ['10 no es 20'];
const UNA_POR_TAMANO = ['una función', 'por tamaño'];
const SIN_MALLOC = ['malloc no se', 'puede hacer'];
const UN_MOLDE = ['(int *) p'];
const CON_UN_IGUAL = ['n = 0'];
const SOLO_EL_TROZO = ['solo el trozo', 'que cambia'];

export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'el-indice-de-mas': [
    {
      mira: SEGURIDAD,
      con: CODIGO,
      choque: 'seguridad-codigo',
      sube: { [SEGURIDAD]: ['se para en', 'la línea 4'] },
      baja: { [CODIGO]: ['7,1 por', 'elemento'] },
    },
    {
      mira: CODIGO,
      con: SEGURIDAD,
      choque: 'seguridad-codigo',
      sube: { [CODIGO]: ['2,5 por', 'elemento'] },
      baja: { [SEGURIDAD]: ['contesta', '1234'] },
    },
    {
      mira: SEGURIDAD,
      con: CODIGO,
      choque: 'seguridad-codigo',
      sube: { [SEGURIDAD]: ['no se puede', 'salir'], [CODIGO]: ['sin comprobar', 'nada'] },
    },
  ],
  'el-tamano-del-array': [
    {
      mira: SEGURIDAD,
      con: CRECER,
      choque: 'seguridad-crecer',
      sube: { [SEGURIDAD]: DIEZ_NO_ES_VEINTE },
      baja: { [CRECER]: UNA_POR_TAMANO },
    },
    {
      mira: CRECER,
      con: SEGURIDAD,
      choque: 'seguridad-crecer',
      sube: { [CRECER]: ['una función', 'para todos'] },
      baja: { [SEGURIDAD]: ['son 20 y', 'cree que 2'] },
    },
    {
      mira: CRECER,
      con: SEGURIDAD,
      choque: 'seguridad-crecer',
      sube: { [CRECER]: ['suma 10', 'y suma 20'], [SEGURIDAD]: ['sabe cuántos', 'le han dado'] },
    },
  ],
  'el-repartidor-de-memoria': [
    {
      mira: SEGURIDAD,
      con: SALIDA,
      choque: 'seguridad-salida',
      sube: { [SEGURIDAD]: ['un entero es', 'un entero'] },
      baja: { [SALIDA]: SIN_MALLOC },
    },
    {
      mira: SALIDA,
      con: SEGURIDAD,
      choque: 'seguridad-salida',
      sube: { [SALIDA]: UN_MOLDE },
      baja: { [SEGURIDAD]: ['se cree lo', 'que le digas'] },
    },
    {
      mira: SALIDA,
      con: SEGURIDAD,
      choque: 'seguridad-salida',
      sube: { [SALIDA]: ['IMPORT', 'SYSTEM'] },
      igual: { [SEGURIDAD]: ['se ve dónde', 'se salta'] },
    },
  ],
  'un-signo-para-asignar': [
    {
      mira: COMODIDAD,
      con: LEGIBILIDAD,
      choque: 'legibilidad-comodidad',
      sube: { [COMODIDAD]: CON_UN_IGUAL },
      baja: { [LEGIBILIDAD]: ['se pierden 7', 'partículas'] },
    },
    {
      mira: LEGIBILIDAD,
      con: COMODIDAD,
      choque: 'legibilidad-comodidad',
      sube: { [LEGIBILIDAD]: ['n := 0'] },
      baja: { [COMODIDAD]: ['una tecla', 'más'] },
    },
    {
      mira: SEGURIDAD,
      con: COMODIDAD,
      choque: 'seguridad-comodidad',
      sube: { [SEGURIDAD]: ['no compila'], [COMODIDAD]: CON_UN_IGUAL },
    },
  ],
  'la-sangria': [
    {
      mira: COMODIDAD,
      con: SEGURIDAD,
      choque: 'seguridad-comodidad',
      sube: { [COMODIDAD]: ['sin llaves'] },
      baja: { [SEGURIDAD]: ['se mueve y es', 'otra cosa'] },
    },
    {
      mira: SEGURIDAD,
      con: COMODIDAD,
      choque: 'seguridad-comodidad',
      sube: { [SEGURIDAD]: ['con llaves'] },
      baja: { [COMODIDAD]: ['más que', 'escribir'] },
    },
  ],
  'la-senal-a-mitad': [
    {
      mira: POR_DENTRO,
      con: SENCILLEZ,
      choque: 'sencillez-por-dentro',
      sube: { [POR_DENTRO]: ['devuelve', 'un error'] },
      baja: { [SENCILLEZ]: ['que lo repita', 'el programa'] },
    },
    {
      mira: SENCILLEZ,
      con: POR_DENTRO,
      choque: 'sencillez-por-dentro',
      sube: { [SENCILLEZ]: ['lee «hola»'] },
      baja: { [POR_DENTRO]: ['lo repite', 'el sistema'] },
    },
  ],
  'los-numeros-grandes': [
    {
      mira: SENCILLEZ,
      con: CRECER,
      choque: 'sencillez-crecer',
      sube: { [SENCILLEZ]: ['el + siempre', 'es el mismo'] },
      baja: { [CRECER]: ['x.multiply(y)'] },
    },
    {
      mira: CRECER,
      con: SENCILLEZ,
      choque: 'sencillez-crecer',
      sube: { [CRECER]: ['x * y + 1'] },
      baja: { [SENCILLEZ]: ['cada tipo', 'tiene su +'] },
    },
  ],
  'los-enteros-complejos': [
    {
      mira: ORTOGONALIDAD,
      con: SENCILLEZ,
      choque: 'sencillez-ortogonalidad',
      baja: { [ORTOGONALIDAD]: ['struct sí,', 'array no'], [SENCILLEZ]: ['una excepción', 'que saberse'] },
    },
    {
      mira: ORTOGONALIDAD,
      con: SENCILLEZ,
      choque: 'sencillez-ortogonalidad',
      sube: { [ORTOGONALIDAD]: ['(2+3i)² es', '-5 + 12i'] },
      baja: { [SENCILLEZ]: ['una pieza más', 'que saberse'] },
    },
  ],
  'el-compilador-que-optimiza': [
    {
      mira: CODIGO,
      con: TRADUCCION,
      choque: 'traduccion-codigo',
      sube: { [CODIGO]: ['con -O2'] },
      baja: { [TRADUCCION]: ['105 pases'] },
    },
    {
      mira: TRADUCCION,
      con: CODIGO,
      choque: 'traduccion-codigo',
      sube: { [TRADUCCION]: ['un compilador', 'que no piensa'], [CODIGO]: ['ya sale', 'decente'] },
    },
  ],
  'compilar-por-trozos': [
    {
      mira: TRADUCCION,
      con: SEGURIDAD,
      sube: { [TRADUCCION]: SOLO_EL_TROZO },
      baja: { [SEGURIDAD]: ['ve un lado', 'de la llamada'] },
    },
    {
      mira: SEGURIDAD,
      con: TRADUCCION,
      sube: { [SEGURIDAD]: ['ve los dos', 'lados'] },
      baja: { [TRADUCCION]: ['otra vez', 'todo'] },
    },
    {
      mira: SEGURIDAD,
      con: TRADUCCION,
      sube: { [SEGURIDAD]: ['lee los tipos', 'del otro'], [TRADUCCION]: SOLO_EL_TROZO },
    },
  ],
  'lo-que-eligio-c': seguidos(
    { mira: CODIGO, sube: { [CODIGO]: ['el índice,', 'sin mirar'] } },
    {
      mira: SEGURIDAD,
      con: CODIGO,
      choque: 'seguridad-codigo',
      baja: { [SEGURIDAD]: ['lee lo que', 'hay al lado'] },
    },
    { mira: SALIDA, con: SEGURIDAD, choque: 'seguridad-salida', sube: { [SALIDA]: UN_MOLDE } },
    {
      mira: COMODIDAD,
      con: LEGIBILIDAD,
      choque: 'legibilidad-comodidad',
      sube: { [COMODIDAD]: CON_UN_IGUAL },
      baja: { [LEGIBILIDAD]: ['¿o quería', 'n == 0?'] },
    },
    { mira: POR_DENTRO, sube: { [POR_DENTRO]: ['se traduce de', 'una pasada'] } },
  ),
  'lo-que-eligio-pascal': seguidos(
    { mira: SEGURIDAD, sube: { [SEGURIDAD]: DIEZ_NO_ES_VEINTE } },
    { mira: CRECER, con: SEGURIDAD, choque: 'seguridad-crecer', baja: { [CRECER]: UNA_POR_TAMANO } },
    { mira: SALIDA, con: SEGURIDAD, choque: 'seguridad-salida', baja: { [SALIDA]: SIN_MALLOC } },
  ),
  'la-familia-de-hoare': seguidos(
    { mira: SENCILLEZ, sube: { [SENCILLEZ]: ['cabe en la', 'cabeza'] } },
    {
      mira: TRADUCCION,
      con: SENCILLEZ,
      sube: { [TRADUCCION]: ['un compilador', 'pequeño'] },
      ayudas: ['sencillez-traduccion'],
    },
    {
      mira: SEGURIDAD,
      con: TRADUCCION,
      sube: { [SEGURIDAD]: ['se compila', 'todo junto'] },
      ayudas: ['sencillez-traduccion', 'traduccion-seguridad'],
    },
    {
      mira: CODIGO,
      con: SEGURIDAD,
      sube: { [CODIGO]: ['sobra para', 'comprobar'] },
      ayudas: ['sencillez-traduccion', 'traduccion-seguridad', 'codigo-seguridad'],
    },
  ),
};
export const estadoDelPaso = pasosDe(PASOS);
