/** Lo que se decide al construir: qué se contesta a cada pregunta y para qué opciones hay que guardar sitio. */
import { crearReproductor } from '#aplicacion/laboratorio/reproductor.ts';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { RespuestaDeEscena } from './Apuesta.tsx';
import { opcionesPorGuardar } from './relato.ts';
import type { VistaRegistrada } from './vista.ts';

/** La respuesta de cada escena que pregunta algo. Una pregunta sin respuesta detiene la construcción. */
export function respuestasDe(
  { usar }: VistaRegistrada,
  escenas: readonly string[],
): Readonly<Record<string, RespuestaDeEscena>> {
  return usar(({ ficha, motor, escenarios }) =>
    Object.fromEntries(
      escenarios
        .filter(({ id }) => escenas.includes(id))
        .flatMap((escenario) => {
          const respuesta = responderEscena(motor, escenario);
          if (respuesta === null) return [];
          if (respuesta.clase === 'sin-respuesta') {
            throw new Error(`La pregunta de «${ficha.id}» no tiene respuesta. ${respuesta.motivo}`);
          }
          const { opcion, explicacion } = respuesta;
          return [[escenario.id, { opcion, explicacion }] as const];
        }),
    ),
  );
}

/**
 * Las opciones a las que la leyenda de cada historia guarda sitio. Para encontrarlas hay que preguntarle muchas veces
 * al motor, y en un teléfono la lámina tardaría en abrirse: van ya buscadas.
 */
export function opcionesDe(
  { usar }: VistaRegistrada,
  escenas: readonly string[],
): Readonly<Record<string, readonly (readonly string[])[]>> {
  return usar((mesa, dibujo) => {
    const reproductor = crearReproductor(mesa);
    return Object.fromEntries(
      mesa.escenarios
        .filter(({ id }) => escenas.includes(id))
        .map(({ id }) => [
          id,
          reproductor.abrir(id).pistas.map((pista) => opcionesPorGuardar(mesa.motor, dibujo, id, pista)),
        ]),
    );
  });
}

/** Un JSON que se puede escribir dentro de un `<script>`: ningún texto lo cierra antes de tiempo. */
export const jsonIncrustado = (dato: unknown): string => JSON.stringify(dato).replaceAll('<', '\\u003c');
