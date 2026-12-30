/** Cómo se llama cada cosa al contarla. */
import { enumerar } from '../comun/frases.ts';
import { nombreDeTipo } from './codigo.ts';
import type { Configuracion, Lenguaje, NombreDeTipo, Operacion, Peticion } from './tipos.ts';

interface Nombres {
  readonly lenguaje: string;
  /** Quien se queja al compilar. */
  readonly compilador: string;
  /** Cómo se llama ahí la función. */
  readonly funcion: string;
  /** Lo que la función usa. */
  readonly usa: Readonly<Record<Operacion, string>>;
  /** La restricción que lo pide; vacía si no se puede pedir. */
  readonly restriccion: Readonly<Record<Operacion, string>>;
}

const SIN_RESTRICCION = { comparar: '', mostrar: '' };

export const NOMBRES: Readonly<Record<Lenguaje, Nombres>> = {
  cpp: {
    lenguaje: 'C++ sin restricciones',
    compilador: 'GCC',
    funcion: 'la plantilla sin restricciones',
    usa: { comparar: '`>`', mostrar: '`mostrar`' },
    restriccion: SIN_RESTRICCION,
  },
  conceptos: {
    lenguaje: 'C++ con conceptos',
    compilador: 'GCC',
    funcion: 'la plantilla con conceptos',
    usa: { comparar: '`>`', mostrar: '`mostrar`' },
    restriccion: { comparar: '`Comparable`', mostrar: '`Mostrable`' },
  },
  rust: {
    lenguaje: 'Rust',
    compilador: '`rustc`',
    funcion: 'la función de Rust',
    usa: { comparar: '`>`', mostrar: '`mostrar`' },
    restriccion: { comparar: '`PartialOrd`', mostrar: '`Mostrable`' },
  },
  java: {
    lenguaje: 'Java',
    compilador: '`javac`',
    funcion: 'la función de Java',
    usa: { comparar: '`compareTo`', mostrar: '`mostrar`' },
    restriccion: { comparar: '`Comparable`', mostrar: '`Mostrable`' },
  },
  typescript: {
    lenguaje: 'TypeScript',
    compilador: '`tsc`',
    funcion: 'la función de TypeScript',
    usa: { comparar: '`comparar`', mostrar: '`mostrar`' },
    restriccion: { comparar: '`Comparable`', mostrar: '`Mostrable`' },
  },
  python: {
    lenguaje: 'Python',
    compilador: 'Python',
    funcion: 'la función de Python',
    usa: { comparar: '`>`', mostrar: '`mostrar`' },
    restriccion: SIN_RESTRICCION,
  },
};

/** Quien se queja con el programa en marcha. Solo en TypeScript no es el mismo que lo compiló. */
export const quienEjecuta = (lenguaje: Lenguaje): string =>
  lenguaje === 'typescript' ? 'Node' : NOMBRES[lenguaje].compilador;

export const usadas = (lenguaje: Lenguaje, operaciones: readonly Operacion[]): string =>
  enumerar(operaciones.map((una) => NOMBRES[lenguaje].usa[una]));

export const restricciones = (lenguaje: Lenguaje, operaciones: readonly Operacion[]): string =>
  enumerar(operaciones.map((una) => NOMBRES[lenguaje].restriccion[una]));

const VARIOS: Readonly<Record<NombreDeTipo, string>> = {
  moneda: 'dos monedas',
  sello: 'dos sellos',
  carta: 'dos cartas',
  punto: 'dos puntos',
};
const DISTINTOS: Readonly<Record<NombreDeTipo, string>> = {
  moneda: 'distintas',
  sello: 'distintos',
  carta: 'distintas',
  punto: 'distintos',
};

export const losDos = (tipo: NombreDeTipo): string => VARIOS[tipo];

/** «dos cartas que empatan», «dos sellos distintos». */
export const losArgumentos = ({ tipo, empatan }: Omit<Configuracion, 'pide'>): string =>
  `${VARIOS[tipo]} ${empatan ? 'que empatan' : DISTINTOS[tipo]}`;

export const elTipo = (tipo: NombreDeTipo): string => `\`${nombreDeTipo(tipo)}\``;

/** Lo que la función pide a `T`, detrás de «pide». */
export const LO_QUE_PIDE: Readonly<Record<Peticion, string>> = {
  nada: 'nada a `T`',
  comparar: 'a `T` que se compare',
  mostrar: 'a `T` que se muestre',
  'las-dos': 'a `T` que se compare y se muestre',
};
