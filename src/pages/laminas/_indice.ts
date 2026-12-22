/** El índice de láminas de este libro. Solo se lee al construir. */
import { getCollection } from 'astro:content';
import { indiceDeLaminas } from '#aplicacion/lectura/laminas.ts';
import type { Hechura, VolumenConLaminas } from '#aplicacion/lectura/laminas.ts';
import { idsDeLaminasDibujadas, laminasConDatos } from '#ui/anatomia/registro.ts';
import { abrirLibro } from '#ui/composicion/libro.ts';
import { levantadaDe } from '#ui/libro/guiones.ts';

export async function laminasPorCapitulo(): Promise<readonly VolumenConLaminas[]> {
  const { plan } = (await abrirLibro()).contenido;
  const textos = new Map((await getCollection('capitulos')).map(({ id, body = '' }) => [id, body]));
  const dibujadas = new Set(idsDeLaminasDibujadas());
  const hechuraDe = (id: string): Hechura => {
    const lamina = laminasConDatos().get(id);
    if (lamina !== undefined && levantadaDe(lamina) !== null) return 'levantada';
    return dibujadas.has(id) ? 'dibujada' : 'leyenda';
  };
  return indiceDeLaminas(plan, textos, hechuraDe, import.meta.env.BASE_URL);
}
