/** Lo que sale al leer la tira desde el cursor, de cada una de las ocho maneras. */
import type { EstadoDelVisor, Lectura } from './estado.ts';
import { LARGO } from './estado.ts';
import type { TipoDeNumero } from './numeros.ts';
import { leerNumero, TAMANOS } from './numeros.ts';
import type { Caracter } from './texto.ts';
import { deLatin1, descodificar, visible } from './texto.ts';

export const esTexto = (como: Lectura): como is 'latin-1' | 'utf-8' => como === 'latin-1' || como === 'utf-8';

export const enBytes = (cuantos: number): string => `${cuantos} ${cuantos === 1 ? 'byte' : 'bytes'}`;

function nombreDeNumero(como: TipoDeNumero): string {
  const tamano = enBytes(TAMANOS[como]);
  return como === 'f32' || como === 'f64' ? `número con decimales de ${tamano}` : `entero de ${tamano}`;
}

/** «entero de 4 bytes», «texto en UTF-8». */
export const nombreDe = (como: Lectura): string =>
  esTexto(como) ? `texto en ${como === 'utf-8' ? 'UTF-8' : 'Latin-1'}` : nombreDeNumero(como);

export type Leido =
  | { readonly clase: 'numero'; readonly valor: string; readonly conSigno: string | null }
  | { readonly clase: 'no-cabe'; readonly faltan: number; readonly quedan: number }
  | {
      readonly clase: 'texto';
      readonly texto: string;
      /** Cuántos bytes hay antes del primer cero. */
      readonly cuantos: number;
      readonly caracteres: readonly Caracter[];
      /** Lugar en la tira del primer byte que no se puede leer. */
      readonly error: { readonly lugar: number; readonly motivo: string } | null;
    };

/** Los bytes de un texto: desde el cursor hasta el primero que está a cero, como en C. */
export function bytesDelTexto({ bytes, cursor }: EstadoDelVisor): readonly number[] {
  const desde = bytes.slice(cursor);
  const cero = desde.indexOf(0);
  return cero === -1 ? desde : desde.slice(0, cero);
}

function leerTexto(estado: EstadoDelVisor, como: 'latin-1' | 'utf-8'): Leido {
  const suyos = bytesDelTexto(estado);
  const alSitio = (lugar: number): number => estado.cursor + lugar;
  if (como === 'latin-1') {
    const caracteres = suyos.map((byte, lugar) => ({
      texto: deLatin1([byte]),
      desde: alSitio(lugar),
      cuantos: 1,
    }));
    return { clase: 'texto', texto: deLatin1(suyos), cuantos: suyos.length, caracteres, error: null };
  }
  const { caracteres, error } = descodificar(suyos);
  return {
    clase: 'texto',
    texto: caracteres.map(({ texto }) => texto).join(''),
    cuantos: suyos.length,
    caracteres: caracteres.map((caracter) => ({ ...caracter, desde: alSitio(caracter.desde) })),
    error: error === null ? null : { ...error, lugar: alSitio(error.lugar) },
  };
}

export function leer(estado: EstadoDelVisor, como: Lectura): Leido {
  if (esTexto(como)) return leerTexto(estado, como);
  const { bytes, cursor, orden } = estado;
  const faltan = TAMANOS[como];
  const quedan = LARGO - cursor;
  if (faltan > quedan) return { clase: 'no-cabe', faltan, quedan };
  return { clase: 'numero', ...leerNumero(bytes.slice(cursor, cursor + faltan), como, orden) };
}

/** Cuántos bytes usa la lectura, desde el cursor. */
export function alcance(estado: EstadoDelVisor, como: Lectura): number {
  const leido = leer(estado, como);
  if (leido.clase === 'numero') return esTexto(como) ? 0 : TAMANOS[como];
  if (leido.clase === 'no-cabe') return 0;
  return leido.error === null ? leido.cuantos : leido.error.lugar - estado.cursor;
}

export function valorDe(leido: Leido): string {
  if (leido.clase === 'numero') return leido.valor;
  if (leido.clase === 'no-cabe') return 'No cabe';
  if (leido.cuantos === 0) return 'un texto vacío';
  const texto = `«${visible(leido.texto)}»`;
  return leido.error === null ? texto : `${texto}, y ahí se para`;
}
