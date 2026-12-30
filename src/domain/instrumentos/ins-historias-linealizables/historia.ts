/**
 * Una historia de lecturas y escrituras, escrita como en el capítulo. Una línea por persona: `x=1` escribe, `x?1` lee y le
 * contestan 1, y los guiones llegan hasta la respuesta.
 */
import { literal } from '#dominio/texto/marcado.ts';

export interface Operacion {
  readonly quien: string;
  /** Cuándo sale la petición, y cuándo tiene la respuesta. */
  readonly pide: number;
  readonly recibe: number;
  readonly que: 'escribe' | 'lee';
  readonly dato: string;
  /** Lo que escribe, o lo que le contestan. */
  readonly valor: number;
}

export const CABEN = { personas: 4, operaciones: 6, datos: 3, largo: 32 } as const;
/** Donde empieza el dibujo de cada línea. Delante va el nombre. */
const MARGEN = 5;

const conMayuscula = (nombre: string): string => `${nombre.charAt(0).toUpperCase()}${nombre.slice(1)}`;

/** Las operaciones de una línea, o por qué no se entiende. */
function deLaLinea(linea: string): readonly Operacion[] | string {
  const [nombre = ''] = linea.trim().split(' ');
  if (linea.startsWith(' '))
    return `Delante de «${literal(nombre)}» sobra sitio. El nombre empieza en la primera letra.`;
  if (!/^\p{L}{1,4}$/u.test(nombre))
    return `Cada línea empieza por un nombre de cuatro letras como mucho, y «${literal(nombre)}» no vale.`;
  if (linea.slice(nombre.length, MARGEN).trim() !== '')
    return `El dibujo de ${conMayuscula(nombre)} tiene que empezar en la sexta letra, para que se vea qué se cruza.`;
  const operaciones: Operacion[] = [];
  let sitio = 0;
  for (const trozo of linea.slice(MARGEN).trimEnd().split(' ')) {
    if (trozo !== '') {
      const [, dato, signo, valor] = /^([a-z])([=?])(\d)-+$/.exec(trozo) ?? [];
      if (dato === undefined || valor === undefined)
        return `«${literal(trozo)}» no se entiende. Se escribe \`x=1--\` o \`x?1--\`: una letra minúscula, una sola cifra y los guiones que tarde, uno por lo menos.`;
      operaciones.push({
        quien: conMayuscula(nombre),
        pide: sitio,
        recibe: sitio + trozo.length - 1,
        que: signo === '=' ? 'escribe' : 'lee',
        dato,
        valor: Number(valor),
      });
    }
    sitio += trozo.length + 1;
  }
  return operaciones;
}

/** Lo que dura la historia entera. */
export const largoDe = (historia: readonly Operacion[]): number =>
  Math.max(...historia.map(({ recibe }) => recibe)) + 1;

/** La historia que hay escrita, o por qué no se puede leer. */
export function leerHistoria(texto: string): readonly Operacion[] | { readonly error: string } {
  const lineas = texto.split('\n').filter((linea) => linea.trim() !== '');
  if (lineas.length > CABEN.personas) return { error: 'Caben cuatro personas como mucho.' };
  const nombres = lineas.map((linea) => linea.trim().split(' ')[0]?.toLocaleLowerCase('es'));
  const repetido = nombres.find((nombre, i) => nombres.indexOf(nombre) !== i);
  if (repetido !== undefined)
    return { error: `Hay dos líneas de ${literal(conMayuscula(repetido))}. Todo lo suyo va en la misma.` };
  const juntas: Operacion[] = [];
  for (const linea of lineas) {
    const suyas = deLaLinea(linea);
    if (typeof suyas === 'string') return { error: suyas };
    juntas.push(...suyas);
  }
  if (juntas.length === 0) return { error: 'No hay ninguna operación. Prueba con `ana  x=1--`.' };
  if (juntas.length > CABEN.operaciones)
    return { error: `Caben ${CABEN.operaciones} operaciones, y aquí hay ${juntas.length}.` };
  if (new Set(juntas.map(({ dato }) => dato)).size > CABEN.datos)
    return { error: 'Caben tres datos distintos como mucho.' };
  const largo = largoDe(juntas);

  return largo > CABEN.largo
    ? { error: `Se sale por la derecha. Caben ${CABEN.largo} letras después del nombre, y hay ${largo}.` }
    : juntas;
}

/** «x=1» o «x?1». */
export const corta = ({ dato, que, valor }: Operacion): string =>
  `${dato}${que === 'escribe' ? '=' : '?'}${valor}`;
/** «x=1 de Ana». */
export const nombreDe = (operacion: Operacion): string => `\`${corta(operacion)}\` de ${operacion.quien}`;

/** Lo que valen los datos que salen en la historia. Al empezar, todos 0. */
export type Datos = Readonly<Record<string, number>>;
export const alEmpezar = (historia: readonly Operacion[]): Datos =>
  Object.fromEntries([...new Set(historia.map(({ dato }) => dato))].toSorted().map((dato) => [dato, 0]));
/** «x = 1, y = 0». */
export const comoEstan = (datos: Datos): string =>
  Object.entries(datos)
    .map(([dato, valor]) => `${dato} = ${valor}`)
    .join(', ');
