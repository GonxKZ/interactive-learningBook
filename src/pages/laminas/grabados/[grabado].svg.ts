/** Los grabados del índice de láminas, cada uno en su archivo: el pequeño de cada lámina y el de la portadilla. */
import type { APIRoute } from 'astro';
import type { NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import { datosDeLamina } from '#ui/anatomia/registro.ts';
import { FRONTISPICIO, grabadoPequeno, PAPELES_DEL_LIBRO } from '#ui/indice-de-laminas/grabado-pequeno.ts';
import type { PapelDelLibro } from '#ui/indice-de-laminas/grabado-pequeno.ts';
import { laminasPorCapitulo } from '#ui/indice-de-laminas/reunir.ts';

interface Cual {
  readonly id: string;
  readonly papel: PapelDelLibro;
  readonly volumen: NumeroDeVolumen;
  readonly esElFrontispicio?: boolean;
}

export async function getStaticPaths() {
  const grabados = (await laminasPorCapitulo()).flatMap(({ numero: volumen, capitulos }) =>
    capitulos
      .flatMap(({ laminas }) => laminas)
      .filter(({ hechura }) => hechura === 'levantada')
      .map(({ id }) => ({ id, volumen })),
  );
  const cada = (nombre: string, cual: Omit<Cual, 'papel'>) =>
    PAPELES_DEL_LIBRO.map((papel) => ({
      params: { grabado: `${nombre}-${papel}` },
      props: { ...cual, papel } satisfies Cual,
    }));
  return grabados.flatMap((cual) => [
    ...cada(cual.id, cual),
    ...(cual.id === FRONTISPICIO.id ? cada('frontispicio', { ...cual, esElFrontispicio: true }) : []),
  ]);
}

export const GET: APIRoute<Cual> = ({ props: { id, papel, volumen, esElFrontispicio = false } }) =>
  new Response(
    grabadoPequeno(datosDeLamina(id), papel, volumen, esElFrontispicio ? FRONTISPICIO : undefined),
    {
      headers: { 'Content-Type': 'image/svg+xml' },
    },
  );
