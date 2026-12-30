/** Lo que hacen con las casillas varias de las maneras. */
import { rango } from '../comun/numeros.ts';
import type { Hecho, Registro, Tomada } from './hechos.ts';
import { DATO, direccionDe, suTramo } from './modelo.ts';
import type { Cabecera, Forma, GrabadoraDeIntervalos, Operacion } from './modelo.ts';

type G = GrabadoraDeIntervalos<Hecho>;

export const tomar = (g: G, forma: Forma, casilla: number): Tomada => ({
  casilla,
  valor: g.leer(direccionDe(forma, casilla), DATO),
  cubre: suTramo(forma, casilla),
});

/**
 * Pone lo que hay en los registros y dice cuáles han cambiado. Una casilla puede guardar un cero, y una pregunta
 * repetida acaba en la misma suma: entonces no hay nada que señalar.
 */
export function registrar(g: G, { lleva, va }: Cabecera): readonly Registro[] {
  const antes = g.cabecera();
  g.ponerCabecera({ lleva, va });
  return [
    ...(antes.lleva === lleva ? [] : (['suma'] as const)),
    ...(antes.va.join() === va.join() ? [] : (['indice'] as const)),
  ];
}

/** Lee un número, le suma algo y lo guarda donde estaba. Dice cómo queda. */
export function sumarEn(g: G, direccion: number, cuanto: number): number {
  const valor = g.leer(direccion, DATO) + cuanto;
  g.escribir(direccion, DATO, valor);
  return valor;
}

/** Por dónde se pasa para cambiar todas las casillas en las que cuenta un elemento. */
export interface Subida {
  readonly en: 'fenwick' | 'segmentos';
  readonly primera: (elemento: number) => number;
  /** 0 si no hay más. */
  readonly siguiente: (casilla: number) => number;
}

/** Añade algo a unos elementos. Si es uno, cada casilla es un paso; si son varios, cada elemento. */
export function subir(
  g: G,
  forma: Forma,
  { desde, hasta, cuanto }: Operacion,
  { en, primera, siguiente }: Subida,
): void {
  g.ponerCabecera({ lleva: null });
  for (const elemento of rango(desde, hasta + 1)) {
    const casillas: number[] = [];
    for (let casilla = primera(elemento); casilla > 0; casilla = siguiente(casilla)) {
      const valor = sumarEn(g, direccionDe(forma, casilla), cuanto);
      casillas.push(casilla);
      if (desde < hasta) continue;
      const otra = siguiente(casilla);
      const registros = registrar(g, { lleva: null, va: otra === 0 ? [] : [otra] });
      const cubre = suTramo(forma, casilla);
      g.paso({ tipo: 'cambia', en, casilla, cubre, valor, cuanto, siguiente: otra, registros });
    }
    if (desde < hasta) g.paso({ tipo: 'cambia-uno', elemento, casillas, cuanto });
  }
}
