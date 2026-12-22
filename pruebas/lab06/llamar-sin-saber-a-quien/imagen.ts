/**
 * Una imagen es la memoria de una franja sin direcciones absolutas: cada palabra dice en qué byte de qué
 * bloque está y qué vale, y si vale una dirección, a qué byte de qué bloque lleva. Dos programas con la
 * misma imagen tienen la misma memoria, aunque el sistema los haya puesto en sitios distintos.
 */
import { createHash } from 'node:crypto';
import { enteroDeOctetos } from '#dominio/laboratorios/lab06/comun/bytes.ts';
import type { TipoDeFigura } from '#dominio/laboratorios/lab06/comun/figuras.ts';
import { crearMundo } from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/mundo/mundo.ts';
import type {
  Bloque,
  Configuracion,
  Modo,
  Mundo,
  Palabra,
} from '#dominio/laboratorios/lab06/llamar-sin-saber-a-quien/tipos.ts';

export interface Caso {
  readonly modo: Modo;
  readonly familia: Configuracion['familia'];
  readonly operaciones: number;
  readonly figuras: Configuracion['figuras'];
}

/** Una palabra del modelo y lo que hay que preguntar para compararla con la de verdad. */
export interface Linea {
  readonly bloque: string;
  readonly desplazamiento: number;
  readonly octetos: number;
  /** Cómo se lee: un número, una dirección, una referencia de Java o el puntero a la clase de una cabecera. */
  readonly lectura: 'numero' | 'direccion' | 'referencia' | 'clase';
  /** Un número o `bloque+byte`. */
  readonly valor: string;
}

export interface Imagen {
  readonly lineas: readonly Linea[];
  /** A qué distancia del primero está cada bloque del montón. */
  readonly sitios: readonly string[];
  /** Cuánto mide cada bloque, para saber dentro de cuál cae una dirección. */
  readonly tamanos: ReadonlyMap<string, number>;
}

const FRANJA = 'f';
const corto = (id: string): string => id.slice(FRANJA.length + 1);
const deFuera = ({ bloques }: Mundo): readonly Bloque[] => bloques.filter(({ padre }) => padre === FRANJA);

/** `tabla-circulo+16`: el bloque en el que cae una dirección y el byte. Las funciones no llevan byte. */
export function situar(
  direccion: number,
  sitios: ReadonlyMap<string, number>,
  tamanos: ReadonlyMap<string, number>,
): string {
  for (const [nombre, principio] of sitios) {
    const tamano = tamanos.get(nombre);
    if (
      tamano === undefined
        ? direccion === principio
        : direccion >= principio && direccion < principio + tamano
    )
      return tamano === undefined ? nombre : `${nombre}+${direccion - principio}`;
  }
  return '¿?';
}

const lecturaDe = (palabra: Palabra): Linea['lectura'] => {
  if (palabra.apunta === null) return palabra.papel === 'heredado' ? 'direccion' : 'numero';
  if (palabra.octetos.length === 8) return 'direccion';
  return palabra.papel === 'clase' ? 'clase' : 'referencia';
};

/** Lo que cambia de una ejecución a otra. Las dos interfaces que se buscan las mira aparte `medir-reparto.ts`. */
const seMide = ({ papel }: Palabra, bloque: Bloque): boolean =>
  bloque.papel !== 'busqueda' && papel !== 'entrada' && !(bloque.papel === 'lista' && papel === 'clase');

const sinSigno = (octetos: readonly number[]): string =>
  octetos.reduceRight((suma, octeto) => (suma << 8n) | BigInt(octeto), 0n).toString();

export function imagenDe({ modo, ...configuracion }: Caso): Imagen {
  const mundo = crearMundo(FRANJA, modo, { ...configuracion, franjas: [modo], ajuste: true });
  const fuera = deFuera(mundo);
  const sitios = new Map([
    ...mundo.funciones.map(({ id, direccion }) => [corto(id), direccion] as const),
    ...fuera.map(({ id, direccion }) => [corto(id), direccion] as const),
  ]);
  const tamanos = new Map(fuera.map(({ id, tamano }) => [corto(id), Math.max(1, tamano)]));
  /** El bloque de fuera del todo en el que está: una base está en su objeto, y a veces el objeto en la lista. */
  const contenedor = (id: string): Bloque | undefined => {
    const bloque = mundo.bloques.find((uno) => uno.id === id);
    return bloque === undefined || bloque.padre === FRANJA ? bloque : contenedor(bloque.padre);
  };
  const valorDe = (palabra: Palabra): string => {
    const numero = enteroDeOctetos(palabra.octetos);
    switch (lecturaDe(palabra)) {
      case 'numero':
        return sinSigno(palabra.octetos);
      case 'direccion':
        return palabra.papel === 'heredado'
          ? `Object.${/`(\w+)`/u.exec(palabra.nombre)?.[1] ?? ''}`
          : situar(numero, sitios, tamanos);
      case 'referencia':
        return situar(numero * 8, sitios, tamanos);
      case 'clase':
        return `${corto(palabra.apunta ?? '')}+0`;
    }
  };
  const lineas = mundo.palabras.flatMap((palabra): readonly Linea[] => {
    const bloque = contenedor(palabra.bloque);
    if (bloque === undefined || !seMide(palabra, bloque)) return [];
    return [
      {
        bloque: corto(bloque.id),
        desplazamiento: palabra.direccion - bloque.direccion,
        octetos: palabra.octetos.length,
        lectura: lecturaDe(palabra),
        valor: valorDe(palabra),
      },
    ];
  });
  return {
    lineas,
    sitios: distancias(fuera.filter(esDelMonton).map((uno) => [corto(uno.id), uno.direccion])),
    tamanos,
  };
}

const esDelMonton = ({ papel }: Bloque): boolean => papel === 'lista' || papel === 'objeto';

export function distancias(sitios: readonly (readonly [string, number])[]): readonly string[] {
  const primero = Math.min(...sitios.map(([, direccion]) => direccion));
  return sitios.map(([nombre, direccion]) => `${nombre}@${direccion - primero}`);
}

export const escribirLinea = ({ bloque, desplazamiento, octetos }: Linea, valor: string): string =>
  `${bloque}+${desplazamiento}:${octetos}=${valor}`;

/**
 * HotSpot ordena los métodos nuevos de una clase por la dirección de su nombre, que cambia de una
 * ejecución a otra. El modelo los pone en el orden en que se escriben, así que esos huecos se comparan
 * como un conjunto: los mismos métodos, en los mismos huecos, sin mirar cuál va en cada uno.
 */
export function sinOrdenDeMetodos(lineas: readonly string[]): readonly string[] {
  const esMetodo = (linea: string): boolean => linea.includes('=metodo-');
  const grupos = new Map<string, { sitios: string[]; valores: string[] }>();
  const deQue = (posicion: number): string => {
    let principio = posicion;
    while (esMetodo(lineas[principio - 1] ?? '')) principio -= 1;
    return String(principio);
  };
  lineas.forEach((linea, posicion) => {
    if (!esMetodo(linea)) return;
    const [sitio = '', valor = ''] = linea.split('=');
    const grupo = grupos.get(deQue(posicion)) ?? { sitios: [], valores: [] };
    grupos.set(deQue(posicion), { sitios: [...grupo.sitios, sitio], valores: [...grupo.valores, valor] });
  });
  return lineas.map((linea, posicion) => {
    const grupo = grupos.get(deQue(posicion));
    if (!esMetodo(linea) || grupo === undefined) return linea;
    const [sitio = ''] = linea.split('=');
    return `${sitio}=${grupo.valores.toSorted()[grupo.sitios.indexOf(sitio)] ?? ''}`;
  });
}

export const NUMERO_DE_TIPO: Readonly<Record<TipoDeFigura, number>> = {
  circulo: 0,
  rectangulo: 1,
  triangulo: 2,
};

/** Todas las líneas de una imagen, con los métodos de Java sin su orden. */
export function escribirImagen(caso: Caso): readonly string[] {
  const { lineas, sitios } = imagenDe(caso);
  return [...sitios.toSorted(), ...lineas.map((linea) => escribirLinea(linea, linea.valor))];
}

/** Dos listas con la misma huella tienen la misma memoria. Sin líneas, da la del modelo. */
export function huellaDe(caso: Caso, lineas: readonly string[] = escribirImagen(caso)): string {
  const comparables = caso.modo.lenguaje === 'java' ? sinOrdenDeMetodos(lineas) : lineas;
  return createHash('sha256').update(comparables.join('\n')).digest('hex').slice(0, 12);
}
