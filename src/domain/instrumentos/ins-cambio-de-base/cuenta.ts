/** Los tres métodos, paso a paso. */
import type { EstadoDeBase, Fila, Metodo, SucesoDeBase } from './estado.ts';
import { bitDe, casos, cifraHexadecimal, enBinario, enDecimal, leer } from './representacion.ts';

/** Entre qué se divide para sacar cada cifra. Juntar cuatro bits es dividir entre dieciséis. */
const BASE = { restos: 2, grupos: 16 } as const;

/** Lo que pesa un lugar. Con signo, el de la izquierda pesa en negativo. */
export function pesoDe({ anchura, conSigno }: EstadoDeBase, lugar: number): number {
  return conSigno && lugar === anchura - 1 ? -(2 ** lugar) : 2 ** lugar;
}

/** El paso que toca, o `null` si la cuenta ha terminado. */
export function pasoSiguiente(estado: EstadoDeBase): Fila | null {
  const { metodo, patron, anchura, filas } = estado;
  const anterior = filas.at(-1);
  if (metodo === 'pesos') {
    const lugar = anchura - 1 - filas.length;
    if (lugar < 0) return null;
    const entra = anterior?.queda ?? 0;
    const cifra = bitDe(patron, lugar);
    return { lugar, entra, cifra, queda: cifra === 1 ? entra + pesoDe(estado, lugar) : entra };
  }
  const terminada = metodo === 'restos' ? anterior?.queda === 0 : filas.length === anchura / 4;
  if (terminada) return null;
  const entra = anterior?.queda ?? patron;
  const base = BASE[metodo];
  return { lugar: filas.length, entra, cifra: entra % base, queda: Math.floor(entra / base) };
}

/** ¿Dicen lo mismo lo que ya se ha sacado y lo que falta que el número de partida? */
export function cuadra(estado: EstadoDeBase): boolean {
  const { metodo, patron, anchura, conSigno, filas } = estado;
  const queda = filas.at(-1)?.queda;
  if (queda === undefined) return true;
  if (metodo === 'pesos') {
    const porSumar = patron % casos(anchura - filas.length);
    return queda + porSumar === leer(patron, anchura, conSigno);
  }
  const base = BASE[metodo];
  const sacado = filas.reduce((suma, { cifra, lugar }) => suma + cifra * base ** lugar, 0);
  return sacado + queda * base ** filas.length === patron;
}

export const METODOS: Readonly<Record<Metodo, { readonly describir: string; readonly narrar: string }>> = {
  restos: {
    describir: 'Divide entre 2 una y otra vez',
    narrar: 'Ahora se saca cada cifra dividiendo entre 2.',
  },
  grupos: {
    describir: 'Junta los bits de cuatro en cuatro',
    narrar: 'Ahora se cambia cada grupo de cuatro bits por una cifra.',
  },
  pesos: { describir: 'Suma lo que pesa cada bit', narrar: 'Ahora se suma lo que pesa cada bit.' },
};

export function narrarPaso({ metodo, fila, peso }: Extract<SucesoDeBase, { tipo: 'paso' }>): string {
  const { entra, cifra, queda } = fila;
  const lugar = String(fila.lugar);
  if (metodo === 'restos') {
    return `${enDecimal(entra)} entre 2 da ${enDecimal(queda)} y sobra ${cifra}, que es la cifra del lugar ${lugar}.`;
  }
  if (metodo === 'grupos') {
    return `Los bits ${enBinario(cifra, 4)} valen ${cifra} y se escriben con la cifra ${cifraHexadecimal(cifra)}, la del lugar ${lugar}.`;
  }
  return cifra === 1
    ? `El bit del lugar ${lugar} está a 1 y pesa ${enDecimal(peso)}. La suma va por ${enDecimal(queda)}.`
    : `El bit del lugar ${lugar} está a 0 y no suma nada.`;
}
