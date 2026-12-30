import type { IdPieza } from '../../../compartido/identificadores.ts';
import { COPIAS_DE_CPP, COPIAS_DE_RUST } from './copias.ts';
import type { Copia } from './copias.ts';
import type { Compilador, Configuracion, Tipo, Uso } from './tipos.ts';

export interface Estado {
  readonly configuracion: Configuracion;
  /** Cuántas llamadas se han compilado ya. Todos los compiladores van a la vez. */
  readonly compilados: number;
  /** Si se han juntado los archivos en un programa. */
  readonly enlazado: boolean;
}

export interface CopiaHecha {
  readonly id: IdPieza;
  readonly tipo: Tipo;
  /** En qué archivo está; nulo si sirve para todos. */
  readonly archivo: number | null;
  readonly copia: Copia;
}

export const quedanUsos = ({ configuracion, compilados }: Estado): boolean =>
  compilados < configuracion.usos.length;

export const usosCompilados = ({ configuracion, compilados }: Estado): readonly Uso[] =>
  configuracion.usos.slice(0, compilados);

export const archivosDe = ({ configuracion }: Estado): readonly number[] =>
  [...new Set(configuracion.usos.map(({ archivo }) => archivo))].toSorted((uno, otro) => uno - otro);

const sinRepetir = <Dato>(datos: readonly Dato[], clave: (dato: Dato) => string): readonly Dato[] => {
  const vistos = new Set<string>();
  return datos.filter((dato) => {
    if (vistos.has(clave(dato))) return false;
    vistos.add(clave(dato));
    return true;
  });
};

/**
 * Las copias que hay en los archivos ya compilados. En C++ cada archivo se compila sin ver los demás, y si
 * dos usan `maximo<int>` hay dos copias. `rustc` compila el proyecto entero de una vez y hace una por
 * tipo. En Java no hay ninguna: el método es uno solo.
 */
export function copiasDe(estado: Estado, compilador: Compilador): readonly CopiaHecha[] {
  const usos = usosCompilados(estado);
  switch (compilador) {
    case 'java':
      return [];
    case 'cpp':
      return sinRepetir(usos, ({ archivo, tipo }) => `${archivo}/${tipo}`).map(({ archivo, tipo }) => ({
        id: `cpp/archivo-${archivo}/${tipo}`,
        tipo,
        archivo,
        copia: COPIAS_DE_CPP[tipo],
      }));
    case 'rust':
      return sinRepetir(usos, ({ tipo }) => tipo).map(({ tipo }) => ({
        id: `rust/copias/${tipo}`,
        tipo,
        archivo: null,
        copia: COPIAS_DE_RUST[tipo],
      }));
  }
}

/** Las que quedan en el programa: el enlazador se queda con la primera de cada tipo y tira las demás. */
export function copiasEnlazadas(estado: Estado, compilador: Compilador): readonly CopiaHecha[] {
  if (!estado.enlazado) return [];
  return sinRepetir(copiasDe(estado, compilador), ({ tipo }) => tipo).map((una) => ({
    ...una,
    id: `${compilador}/programa/${una.tipo}`,
    archivo: null,
  }));
}

export const sumarBytes = (copias: readonly CopiaHecha[]): number =>
  copias.reduce((suma, { copia }) => suma + copia.bytes, 0);

/** Si dos copias de C++ tienen el mismo símbolo, el enlazador las toma por la misma función. */
export const simbolosDe = (copias: readonly CopiaHecha[]): readonly string[] =>
  copias.map(({ copia }) => copia.simbolo);
