/** Las piezas de cada lámina del índice. Es un trozo de página y no una página: por eso no acaba en `.html`. */
import type { APIRoute } from 'astro';
import { datosDeLamina } from '#ui/anatomia/registro.ts';
import { piezasDe } from '#ui/indice-de-laminas/Piezas.tsx';
import { laminasPorCapitulo } from '#ui/indice-de-laminas/reunir.ts';
import { levantadaDe } from '#ui/libro/guiones.ts';

interface Cual {
  readonly capitulo: string;
}

export async function getStaticPaths() {
  return (await laminasPorCapitulo())
    .flatMap(({ capitulos }) => capitulos)
    .flatMap(({ id: capitulo, laminas }) =>
      laminas
        .filter(({ hechura }) => hechura === 'levantada')
        .map(({ id }) => ({ params: { lamina: id }, props: { capitulo } satisfies Cual })),
    );
}

export const GET: APIRoute<Cual> = ({ params: { lamina: id = '' }, props: { capitulo } }) => {
  const lamina = datosDeLamina(id);
  const levantada = levantadaDe(lamina);
  const texto = levantada === null ? '' : piezasDe(lamina, levantada, capitulo, import.meta.env.BASE_URL);
  return new Response(texto, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
