/**
 * Todas las láminas del libro, encontradas por la convención de carpetas: `contenido/laminas/<id>/`
 * guarda sus datos en `lamina.ts` y su dibujo en `dibujo.tsx`. Nada se registra a mano.
 *
 * Lo importan las páginas y los componentes al construir. El navegador no lo carga nunca: cada lámina
 * llega a él ya pintada.
 */
import { createElement } from 'react';
import type { ReactNode } from 'react';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { componerLamina } from './componer-lamina.ts';
import type { Composicion, LaminaCompuesta } from './componer-lamina.ts';

const datos = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', { eager: true, import: 'default' });
const dibujos = import.meta.glob<() => ReactNode>('/contenido/laminas/*/dibujo.tsx', {
  eager: true,
  import: 'default',
});

const carpetaDe = (ruta: string): string => ruta.split('/').at(-2) ?? ruta;

/** Las láminas, por su identificador. Una carpeta cuyo nombre no es el id de su lámina es un error. */
function reunir(): ReadonlyMap<string, Lamina> {
  const porId = new Map<string, Lamina>();
  for (const [ruta, lamina] of Object.entries(datos)) {
    if (carpetaDe(ruta) !== lamina.id) {
      throw new Error(`${ruta} dice ser «${lamina.id}»: la carpeta y el id tienen que llamarse igual`);
    }
    porId.set(lamina.id, lamina);
  }
  return porId;
}

const laminas = reunir();
const compuestas = new Map<string, LaminaCompuesta>();

export function idsDeLaminas(): readonly string[] {
  return [...laminas.keys()].sort();
}

export function datosDeLamina(id: string): Lamina {
  const lamina = laminas.get(id);
  if (lamina === undefined) {
    const hay = [...laminas.keys()].join(', ');
    throw new Error(`No hay ninguna lámina «${id}». Las que hay: ${hay === '' ? 'ninguna' : hay}`);
  }
  return lamina;
}

/** La lámina compuesta, con lo que falla. */
export function componerPorId(id: string): Composicion {
  const lamina = datosDeLamina(id);
  const dibujo = Object.entries(dibujos).find(([ruta]) => carpetaDe(ruta) === id)?.[1];
  if (dibujo === undefined) {
    throw new Error(`La lámina «${id}» no tiene dibujo: falta contenido/laminas/${id}/dibujo.tsx`);
  }
  return componerLamina(lamina, createElement(dibujo), [...laminas.values()]);
}

/** La lámina compuesta y comprobada. Si algo falla, detiene la construcción con la lista entera. */
export function laminaCompuesta(id: string): LaminaCompuesta {
  const hecha = compuestas.get(id);
  if (hecha !== undefined) return hecha;
  const { compuesta, problemas } = componerPorId(id);
  if (problemas.length > 0) {
    throw new Error(`La lámina «${id}» tiene ${problemas.length} problemas:\n- ${problemas.join('\n- ')}`);
  }
  compuestas.set(id, compuesta);
  return compuesta;
}

/** Nombre de cada pieza de cualquier lámina, por «lámina#pieza»: para nombrar las de otras láminas. */
export function nombresDePiezas(): ReadonlyMap<string, string> {
  return new Map(
    [...laminas.values()].flatMap(({ id, piezas }) =>
      piezas.map((pieza) => [`${id}#${pieza.id}`, pieza.nombre] as const),
    ),
  );
}
