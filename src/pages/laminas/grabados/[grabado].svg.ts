/** Los grabados pequeños del índice de láminas, cada uno en su archivo. */
import type { APIRoute } from 'astro';
import { datosDeLamina } from '#ui/anatomia/registro.ts';
import { grabadoPequeno, PAPELES_DEL_LIBRO } from '#ui/indice-de-laminas/grabado-pequeno.ts';
import type { PapelDelLibro } from '#ui/indice-de-laminas/grabado-pequeno.ts';
import { laminasPorCapitulo } from '#ui/indice-de-laminas/reunir.ts';
import type { NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';

interface Cual {
  readonly id: string;
  readonly papel: PapelDelLibro;
  readonly volumen: NumeroDeVolumen;
}

export async function getStaticPaths() {
  return (await laminasPorCapitulo()).flatMap(({ numero: volumen, capitulos }) =>
    capitulos
      .flatMap(({ laminas }) => laminas)
      .filter(({ hechura }) => hechura === 'levantada')
      .flatMap(({ id }) =>
        PAPELES_DEL_LIBRO.map((papel) => ({
          params: { grabado: `${id}-${papel}` },
          props: { id, papel, volumen } satisfies Cual,
        })),
      ),
  );
}

export const GET: APIRoute<Cual> = ({ props: { id, papel, volumen } }) =>
  new Response(grabadoPequeno(datosDeLamina(id), papel, volumen), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
