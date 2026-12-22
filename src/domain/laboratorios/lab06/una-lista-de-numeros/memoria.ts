/**
 * Dónde está cada número y qué bytes tiene: el arreglo de la lista y, donde los números van aparte, el
 * sitio de cada uno.
 *
 * Todas las listas saben cuántos números van a tener y piden el arreglo una sola vez, antes de crear
 * ningún número. Así se ve lo que cuesta guardarlos y no lo que cuesta crecer.
 */
import { octetosDeEntero, octetosDeReal } from '../comun/bytes.ts';
import { disponerArregloJava, disponerObjetoJava } from '../comun/java.ts';
import type { ClaseJava } from '../comun/java.ts';
import { trozoDeMalloc } from '../comun/monton.ts';
import { disponerValor } from '../comun/opcion.ts';
import type { EscalarDeRust, TipoDeValor } from '../comun/opcion.ts';
import type { Configuracion, Lista, Numero, Octeto } from './tipos.ts';

/** Cómo es cada número que va fuera del arreglo. */
export interface Suelto {
  readonly bytes: number;
  /** En qué byte está el número. */
  readonly dato: number;
}

export interface Memoria {
  /** Lo que ocupa el objeto de la lista, si lo hay. */
  readonly cabecera: { readonly bytes: number; readonly donde: 'montón' | 'pila' } | null;
  readonly arreglo: {
    /** Dónde empieza el primer elemento. */
    readonly direccion: number;
    readonly bytesPorElemento: number;
    /** Lo que se pide al montón, con la cabecera del arreglo y lo que añade `malloc`. */
    readonly reservado: number;
  };
  readonly suelto: Suelto | null;
  /** La dirección que guarda cada elemento; nula si guarda el número. */
  readonly sitios: readonly (number | null)[];
  /** Lo que se ha pedido al montón para los números que van aparte. */
  readonly aparte: number;
}

// La de C++ y la de Rust empiezan las dos al principio de una línea: con los mismos bytes, las mismas líneas.
const LISTA_EN_C = 0x55555555a310;
const LISTA_EN_CPP = 0x55555556b2c0;
const LISTA_EN_RUST = 0x5555555ae1c0;
const LISTA_EN_JAVA = 0x601c1fee8;
const CAJAS_YA_HECHAS = 0x7ffcca2e8;
const CLASE_INTEGER = 0x25fd8;

/** Una referencia de cuatro bytes es la dirección partida por ocho. */
export const ESCALA_DE_REFERENCIA = 8;

const PRIMERA_YA_HECHA = -128;
const ULTIMA_YA_HECHA = 127;

/** Las cajas de los números pequeños existen antes de que empiece el programa, una por número. */
export const yaEstabaHecha = (numero: number): boolean =>
  numero >= PRIMERA_YA_HECHA && numero <= ULTIMA_YA_HECHA;

const INTEGER = disponerObjetoJava(
  [{ nombre: 'Integer', padre: null, campos: [{ nombre: 'value', tipo: 'int' }], metodos: [] }],
  'Integer',
);
const CLASES_DE_ARRAY_LIST: readonly ClaseJava[] = [
  { nombre: 'AbstractList', padre: null, campos: [{ nombre: 'modCount', tipo: 'int' }], metodos: [] },
  {
    nombre: 'ArrayList',
    padre: 'AbstractList',
    campos: [
      { nombre: 'elementData', tipo: 'referencia' },
      { nombre: 'size', tipo: 'int' },
    ],
    metodos: [],
  },
];
const ARRAY_LIST = disponerObjetoJava(CLASES_DE_ARRAY_LIST, 'ArrayList');
const CAJA: Suelto = { bytes: INTEGER.tamano, dato: INTEGER.campos[0]?.desplazamiento ?? 0 };

/** Un puntero, cuántos hay y cuántos caben: `std::vector` y `Vec` son tres palabras, y suelen ir en la pila. */
const TRES_PALABRAS = { bytes: 24, donde: 'pila' } as const;
const BYTES_DE_INT = 4;

/** Si el elemento guarda una dirección y no el número. */
export const esReferencia = (tipo: TipoDeValor): boolean =>
  typeof tipo === 'string' ? tipo === '&u8' : esReferencia(tipo.opcion);

const PRIMO = 1009;

/** Los puestos de la lista en el orden en que se crearon sus números. */
export function ordenDeCreacion(cuantos: number, creados: Configuracion['creados']): readonly number[] {
  const puestos = Array.from({ length: cuantos }, (_, puesto) => puesto);
  if (creados === 'en-orden') return puestos;
  const clave = (puesto: number): number => (puesto * 617 + 331) % PRIMO;
  return puestos.toSorted((uno, otro) => clave(uno) - clave(otro));
}

/** Sitios seguidos para los números que necesitan uno, en el orden en que se crean. */
function repartir(
  { numeros, creados }: Configuracion,
  desde: number,
  bytes: number,
  necesita: (numero: number) => boolean = () => true,
): readonly (number | null)[] {
  const sitios: (number | null)[] = numeros.map(() => null);
  let libre = desde;
  for (const puesto of ordenDeCreacion(numeros.length, creados)) {
    const numero = numeros[puesto] ?? null;
    if (numero === null || !necesita(numero)) continue;
    sitios[puesto] = libre;
    libre += bytes;
  }
  return sitios;
}

function disponerCajas(configuracion: Configuracion, desde: number): Pick<Memoria, 'sitios' | 'aparte'> {
  const nuevas = repartir(configuracion, desde, CAJA.bytes, (numero) => !yaEstabaHecha(numero));
  return {
    sitios: configuracion.numeros.map((numero, puesto) =>
      numero !== null && yaEstabaHecha(numero)
        ? CAJAS_YA_HECHAS + CAJA.bytes * (numero - PRIMERA_YA_HECHA)
        : (nuevas[puesto] ?? null),
    ),
    aparte: CAJA.bytes * nuevas.filter((sitio) => sitio !== null).length,
  };
}

export function disponerLista(lista: Lista, configuracion: Configuracion): Memoria {
  const { numeros } = configuracion;
  const cuantos = numeros.length;
  const dentro = { suelto: null, sitios: numeros.map(() => null), aparte: 0 };
  switch (lista.lenguaje) {
    case 'c': {
      const reservado = trozoDeMalloc(8 * cuantos);
      const trozo = trozoDeMalloc(BYTES_DE_INT);
      return {
        cabecera: null,
        arreglo: { direccion: LISTA_EN_C, bytesPorElemento: 8, reservado },
        suelto: { bytes: BYTES_DE_INT, dato: 0 },
        sitios: repartir(configuracion, LISTA_EN_C + reservado, trozo),
        aparte: trozo * cuantos,
      };
    }
    case 'cpp': {
      const reservado = trozoDeMalloc(BYTES_DE_INT * cuantos);
      return {
        cabecera: TRES_PALABRAS,
        arreglo: { direccion: LISTA_EN_CPP, bytesPorElemento: BYTES_DE_INT, reservado },
        ...dentro,
      };
    }
    case 'java': {
      const conCajas = lista.guarda === 'cajas';
      const { base, escala, tamano } = disponerArregloJava(conCajas ? 'referencia' : 'int', cuantos);
      const inicio = LISTA_EN_JAVA + (conCajas ? ARRAY_LIST.tamano : 0);
      const arreglo = { direccion: inicio + base, bytesPorElemento: escala, reservado: tamano };
      return conCajas
        ? {
            cabecera: { bytes: ARRAY_LIST.tamano, donde: 'montón' },
            arreglo,
            suelto: CAJA,
            ...disponerCajas(configuracion, inicio + tamano),
          }
        : { cabecera: null, arreglo, ...dentro };
    }
    case 'rust': {
      const { tamano } = disponerValor(lista.tipo);
      const reservado = trozoDeMalloc(tamano * cuantos);
      const arreglo = { direccion: LISTA_EN_RUST, bytesPorElemento: tamano, reservado };
      if (!esReferencia(lista.tipo)) return { cabecera: TRES_PALABRAS, arreglo, ...dentro };
      // Las referencias llevan a los bytes de otra lista, un `Vec<u8>` que no guarda los huecos. Si se
      // queda sin nada que guardar, no pide memoria.
      const ajenos = numeros.filter((numero) => numero !== null).length;
      return {
        cabecera: TRES_PALABRAS,
        arreglo,
        suelto: { bytes: 1, dato: 0 },
        sitios: repartir(configuracion, LISTA_EN_RUST + reservado, 1),
        aparte: ajenos === 0 ? 0 : trozoDeMalloc(ajenos),
      };
    }
  }
}

export const direccionDeElemento = ({ arreglo }: Memoria, puesto: number): number =>
  arreglo.direccion + arreglo.bytesPorElemento * puesto;

/** Todo lo que se ha pedido al montón para la lista. */
export const bytesPedidos = ({ cabecera, arreglo, aparte }: Memoria): number =>
  (cabecera?.donde === 'montón' ? cabecera.bytes : 0) + arreglo.reservado + aparte;

function escribirValor(tipo: TipoDeValor, numero: Numero, sitio: number | null): readonly Octeto[] {
  const { tamano, ninguno } = disponerValor(tipo);
  if (typeof tipo === 'string') {
    if (tipo === '&u8') return octetosDeEntero(sitio ?? 0, tamano);
    return tipo === 'f64' ? octetosDeReal(numero ?? 0) : octetosDeEntero(numero ?? 0, tamano);
  }
  if (numero === null) {
    const marca = ninguno === null ? [] : octetosDeEntero(ninguno.valor, ninguno.octetos);
    return [...marca, ...Array.from({ length: tamano - marca.length }, () => null)];
  }
  const dentro = escribirValor(tipo.opcion, numero, sitio);
  // Con marca, un uno dice que hay algo. Sin ella, ya lo dice el propio dato.
  const marca = tamano - dentro.length;
  return marca === 0 ? dentro : [...octetosDeEntero(1, marca), ...dentro];
}

/** Los bytes de un elemento del arreglo. */
export function octetosDeElemento(lista: Lista, numero: Numero, sitio: number | null): readonly Octeto[] {
  switch (lista.lenguaje) {
    case 'c':
      return octetosDeEntero(sitio ?? 0, 8);
    case 'cpp':
      return octetosDeEntero(numero ?? 0, BYTES_DE_INT);
    case 'java':
      return octetosDeEntero(
        lista.guarda === 'cajas' ? (sitio ?? 0) / ESCALA_DE_REFERENCIA : (numero ?? 0),
        BYTES_DE_INT,
      );
    case 'rust':
      return escribirValor(lista.tipo, numero, sitio);
  }
}

/** Los bytes de un número que va fuera del arreglo. */
export function octetosDeSuelto({ lenguaje }: Lista, numero: number): readonly number[] {
  if (lenguaje === 'rust') return octetosDeEntero(numero, 1);
  if (lenguaje !== 'java') return octetosDeEntero(numero, BYTES_DE_INT);
  return [...octetosDeEntero(1, 8), ...octetosDeEntero(CLASE_INTEGER, 4), ...octetosDeEntero(numero, 4)];
}

/** Los números que admite cada tipo de Rust. Los de C, C++ y Java son `int`. */
const LIMITES: Readonly<Record<EscalarDeRust, readonly [number, number]>> = {
  u8: [0, 0xff],
  '&u8': [0, 0xff],
  bool: [0, 1],
  u32: [0, 0xffff_ffff],
  NonZeroU32: [1, 0xffff_ffff],
  i32: [-0x8000_0000, 0x7fff_ffff],
  u64: [0, Number.MAX_SAFE_INTEGER],
  f64: [Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER],
  char: [0, 0x10_ffff],
};
/** Dos mil cuarenta y ocho códigos de Unicode que no son caracteres y que un `char` no acepta. */
const esSustituto = (numero: number): boolean => numero >= 0xd800 && numero <= 0xdfff;

function cabeEn(tipo: TipoDeValor, numero: Numero): boolean {
  if (typeof tipo !== 'string') return numero === null || cabeEn(tipo.opcion, numero);
  if (numero === null || !Number.isSafeInteger(numero)) return false;
  const [menor, mayor] = LIMITES[tipo];
  return numero >= menor && numero <= mayor && !(tipo === 'char' && esSustituto(numero));
}

export const cabe = (lista: Lista, numero: Numero): boolean =>
  cabeEn(lista.lenguaje === 'rust' ? lista.tipo : 'i32', numero);
