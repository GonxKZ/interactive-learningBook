/** Lo que hay en la memoria, y lo que deja hecha cada línea. */
import { LINEAS } from './estado.ts';
import type { Configuracion, Estado, Linea, Objeto, Tipo } from './estado.ts';
import { CANDADOS, seAdmite } from './reglas.ts';

export const empezar = ({ de, a, lenguaje }: Configuracion): Estado => ({
  de,
  a,
  lenguaje,
  hechas: [],
  p: 'letra',
  letra: 'a',
  otra: 'z',
  rota: null,
});

/**
 * Lo que nació constante. `p` y la letra a la que lleva son lo que dice el tipo de partida. La otra letra es lo más
 * cerrado que `q` cree que puede guardar en `p`.
 */
export const esConstante = ({ de, a }: Pick<Configuracion, 'de' | 'a'>, objeto: Objeto): boolean =>
  ({ letra: CANDADOS[de].letra, p: CANDADOS[de].medio, otra: CANDADOS[a].letra })[objeto];

/** La otra letra se llama según lo que sea. */
export const nombreDe = (objeto: Objeto, a: Tipo): string =>
  objeto === 'otra' ? (CANDADOS[a].letra ? 'fija' : 'otra') : objeto;

export interface Ejecutada {
  readonly estado: Estado;
  readonly cambia: Objeto | null;
}

const ESCRITO = 'X';

export function ejecutar(estado: Estado, cual: Linea): Ejecutada {
  const hechas = [...estado.hechas, cual];
  if (cual === 'convertir') return { estado: { ...estado, hechas }, cambia: null };
  const cambia: Objeto = cual === 'mover-p' ? 'p' : estado.p;
  const despues: Estado = cual === 'mover-p' ? { ...estado, p: 'otra' } : { ...estado, [estado.p]: ESCRITO };
  return { estado: { ...despues, hechas, rota: esConstante(estado, cambia) ? cambia : null }, cambia };
}

/** Las que compilan y no se han ejecutado. Sin `q` solo se puede hacer `q`, y al romper algo se acaba. */
export function posibles(estado: Estado): readonly Linea[] {
  if (estado.rota !== null) return [];
  if (!estado.hechas.includes('convertir')) return ['convertir'];
  return LINEAS.filter((cual) => !estado.hechas.includes(cual) && seAdmite(cual, estado.de, estado.a));
}

/** ¿Hay alguna manera de acabar cambiando algo constante? */
export const sePuedeRomper = (estado: Estado): boolean =>
  estado.rota !== null || posibles(estado).some((cual) => sePuedeRomper(ejecutar(estado, cual).estado));
