/** Lo que el lector escribe a mano: con la lectura que está puesta se sabe si es un texto o un número. */
import type { AccionSuelta, EstadoDelVisor, Lectura } from './estado.ts';
import { esTexto, leer } from './lecturas.ts';
import { numeroEscrito } from './numeros.ts';

/** Lo que hay que hacer para guardarlo, o `null` si tenía que ser un número y no lo es. */
export function guardar(texto: string, como: Lectura): AccionSuelta | null {
  if (esTexto(como)) return { tipo: 'escribir-texto', texto };
  const numero = numeroEscrito(texto, como);
  return numero === null ? null : { tipo: 'escribir-numero', como, numero };
}

/**
 * Lo que hay ahora, dicho como se escribiría para dejarlo igual: por ahí empieza quien solo quiere cambiar una letra.
 * Un texto se guarda siempre en UTF-8, y en UTF-8 se lee aquí. Vacío, si no hay un número que se pueda escribir.
 */
export function loQuePone(estado: EstadoDelVisor): string {
  const { como } = estado;
  const leido = leer(estado, esTexto(como) ? 'utf-8' : como);
  if (leido.clase === 'texto') return leido.texto;
  return leido.clase === 'no-cabe' || guardar(leido.valor, como) === null ? '' : leido.valor;
}
