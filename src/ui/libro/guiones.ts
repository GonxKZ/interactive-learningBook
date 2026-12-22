/** Las láminas que se levantan: las que tienen `guion.ts` en su carpeta. Solo se lee al construir. */
import type { Guion } from '#dominio/libro/recorrido.ts';
import type { Relato } from '#dominio/libro/relato.ts';

interface Relatos {
  readonly RELATOS: Readonly<Record<string, Relato>>;
  readonly OBRAS: Readonly<Record<string, string>>;
}

const guiones = import.meta.glob<Guion>('/contenido/laminas/*/guion.ts', { eager: true, import: 'guion' });
const relatos = import.meta.glob<Relatos>('/contenido/laminas/*/relatos.ts', { eager: true });

export interface Levantada {
  readonly guion: Guion;
  readonly relatos?: Relatos;
}

const puestas = new WeakMap<Request, Map<string, number>>();

/** Qué número lleva una lámina en su página, por el orden en que salen, y si es la primera vez que se nombra. */
export function numerar(pagina: Request, id: string): { readonly numero: string; readonly primera: boolean } {
  const suyas = puestas.get(pagina) ?? new Map<string, number>();
  puestas.set(pagina, suyas);
  const primera = !suyas.has(id);
  const numero = suyas.get(id) ?? suyas.size + 1;
  suyas.set(id, numero);
  return { numero: String(numero), primera };
}

export function levantadaDe(id: string): Levantada | null {
  const guion = guiones[`/contenido/laminas/${id}/guion.ts`];
  const suyos = relatos[`/contenido/laminas/${id}/relatos.ts`];
  if (guion === undefined) return null;
  return suyos === undefined ? { guion } : { guion, relatos: suyos };
}
