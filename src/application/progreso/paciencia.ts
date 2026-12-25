/** Cada cuánto se mira si ha pasado ya el tiempo. */
const RATO = 250;

/**
 * Falla cuando la página lleva libre todo ese tiempo. Se cuenta a ratos cortos, uno detrás de otro: si la página se
 * queda ocupada, componiendo un capítulo largo en un ordenador cargado, ese hueco vale por un solo rato. Con un único
 * plazo, vencía mientras la respuesta esperaba a que alguien la atendiera.
 */
export async function cansarse(tiempo: number, esperar: (ms: number) => Promise<void>): Promise<never> {
  for (let libre = 0; libre < tiempo; libre += RATO) await esperar(RATO);
  throw new Error('El almacén no contesta');
}
