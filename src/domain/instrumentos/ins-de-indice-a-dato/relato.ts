/** Lo que se cuenta de cada bloque que entra. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { esLista, lugarDe } from './motor.ts';
import type { Accion, Estado, Par, Suceso } from './motor.ts';

/** Cómo se llama un bloque: por su número en una lista, y por sus dos números en una tabla. */
export const nombreDe = ([x, y]: Par, enLista: boolean): string =>
  enLista ? `bloque ${String(x)}` : `bloque (${String(x)}, ${String(y)})`;

export const cuantos = (n: number, uno: string, varios: string): string =>
  `${String(n)} ${n === 1 ? uno : varios}`;

function entra(suceso: Extract<Suceso, { tipo: 'entra' }>): string {
  const { en, trabajan, sobran } = suceso;
  const dato = suceso.esLista ? 'número' : 'casilla';
  const quien = `Entra el ${nombreDe(en, suceso.esLista)}.`;
  if (sobran === 0) return `${quien} Sus ${String(trabajan)} hilos tienen ${dato}.`;
  if (trabajan === 0) return `${quien} Ninguno de sus hilos tiene ${dato}, y se van sin escribir.`;
  const tienen = `De sus ${String(trabajan + sobran)} hilos, ${String(trabajan)} ${trabajan === 1 ? 'tiene' : 'tienen'} ${dato}.`;
  return `${quien} ${tienen} ${sobran === 1 ? 'Al otro lo para' : `A los otros ${String(sobran)} los para`} el \`if\`.`;
}

export const narrar = (suceso: Suceso): Narracion =>
  suceso.tipo === 'entra'
    ? {
        texto: entra(suceso),
        piezas: [
          `bloque/${String(suceso.numero)}`,
          'rejilla',
          'datos',
          ...(suceso.sobran === 0 ? [] : ['sobran']),
        ],
      }
    : {
        texto:
          suceso.bloques === 0
            ? 'La rejilla ha salido de cero bloques, y no hay nada que lanzar.'
            : 'Ya han entrado todos los bloques.',
        piezas: ['rejilla'],
      };

export function describir(_accion: Accion, { configuracion, orden, hechos }: Estado): string {
  const numero = orden[hechos];
  return numero === undefined
    ? 'No queda ningún bloque por entrar'
    : `Entra el ${nombreDe(lugarDe(numero, configuracion), esLista(configuracion))}`;
}
