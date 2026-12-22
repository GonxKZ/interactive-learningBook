/** Lo que se decide al construir: qué escena se cita y qué se contesta a cada pregunta. */
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { RespuestaDeEscena } from './Apuesta.tsx';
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

/** Un JSON que se puede escribir dentro de un `<script>`: ningún texto lo cierra antes de tiempo. */
export const jsonIncrustado = (dato: unknown): string => JSON.stringify(dato).replaceAll('<', '\\u003c');
