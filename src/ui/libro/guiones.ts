/**
 * Las láminas que se levantan. La que tiene `guion.ts` en su carpeta va por donde dice; la que solo tiene
 * `montaje.ts`, por donde sale de sus piezas y sus recorridos. Solo se lee al construir.
 */
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { conSuMontaje } from '#dominio/libro/con-su-montaje.ts';
import type { Plano } from '#dominio/libro/con-su-montaje.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';
import type { Relato } from '#dominio/anatomia/relato.ts';

interface Relatos {
  readonly RELATOS: Readonly<Record<string, Relato>>;
  readonly OBRAS: Readonly<Record<string, string>>;
}

const guiones = import.meta.glob<Guion>('/contenido/laminas/*/guion.ts', { eager: true, import: 'guion' });
const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const relatos = import.meta.glob<Relatos>('/contenido/laminas/*/relatos.ts', { eager: true });

export interface Levantada {
  readonly guion: Guion;
  /** Si el guion sale del montaje, lo que necesita el navegador para volver a hacerlo. */
  readonly plano?: Plano;
  readonly relatos?: Relatos;
}

const hechas = new Map<string, Levantada | null>();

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

/** Un montaje que no se puede leer deja su lámina quieta en el papel. Las demás se siguen levantando. */
function delMontaje(lamina: Lamina): Levantada | null {
  const modulo = montajes[`/contenido/laminas/${lamina.id}/montaje.ts`];
  if (modulo === undefined) return null;
  try {
    const dibujo = leerMontaje(modulo, lamina.recorridos);
    if (dibujo === null) throw new TypeError('No exporta `montaje`');
    const plano = planoDe(lamina, dibujo);
    return { guion: conSuMontaje(plano, dibujo), plano };
  } catch (error) {
    process.emitWarning(
      `La lámina «${lamina.id}» no se levanta. ${error instanceof Error ? error.message : ''}`,
    );
    return null;
  }
}

export function levantadaDe(lamina: Lamina): Levantada | null {
  const hecha = hechas.get(lamina.id);
  if (hecha !== undefined) return hecha;
  const guion = guiones[`/contenido/laminas/${lamina.id}/guion.ts`];
  const suyos = relatos[`/contenido/laminas/${lamina.id}/relatos.ts`];
  const suya = guion === undefined ? delMontaje(lamina) : { guion };
  const levantada = suya === null || suyos === undefined ? suya : { ...suya, relatos: suyos };
  hechas.set(lamina.id, levantada);
  return levantada;
}
