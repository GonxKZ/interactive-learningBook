/** Lo último que el lector buscó y abrió. Se guarda en su navegador y no sale de él. */
import { CLASES_DE_ELEMENTO } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Hallazgo } from './buscador.ts';

export type Reciente = Pick<Hallazgo, 'elemento' | 'titulo' | 'contexto'>;

export const MAXIMO_DE_RECIENTES = 5;

export function recordar(
  recientes: readonly Reciente[],
  { elemento, titulo, contexto }: Reciente,
): readonly Reciente[] {
  const otros = recientes.filter((reciente) => reciente.elemento !== elemento);
  return [{ elemento, titulo, contexto }, ...otros].slice(0, MAXIMO_DE_RECIENTES);
}

const esElemento = (valor: unknown): valor is Elemento =>
  typeof valor === 'string' && CLASES_DE_ELEMENTO.some((clase) => valor.startsWith(`${clase}:`));

function esReciente(valor: unknown): valor is Reciente {
  return (
    typeof valor === 'object' &&
    valor !== null &&
    'elemento' in valor &&
    'titulo' in valor &&
    'contexto' in valor &&
    esElemento(valor.elemento) &&
    typeof valor.titulo === 'string' &&
    typeof valor.contexto === 'string'
  );
}

export const escribirRecientes = (recientes: readonly Reciente[]): string => JSON.stringify(recientes);

/** Lo guardado puede ser de otra versión o haberlo tocado alguien: vale lo que se entiende. */
export function leerRecientes(guardado: string | null): readonly Reciente[] {
  let valor: unknown;
  try {
    valor = JSON.parse(guardado ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(valor)) return [];
  return valor.filter(esReciente).slice(0, MAXIMO_DE_RECIENTES);
}
