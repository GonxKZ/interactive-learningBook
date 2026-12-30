/** Lo que se mueve: la llamada hacia el proxy o hacia el de verdad, y la respuesta de vuelta. */
import type { SucesoContado } from '#dominio/instrumentos/ins-tipos-de-proxy/instrumento.ts';
import { EL_DE_VERDAD, EL_PROXY, QUIEN_LLAMA } from '#dominio/instrumentos/ins-tipos-de-proxy/piezas.ts';
import { EL_QUE_REPITE } from '#dominio/instrumentos/ins-tipos-de-proxy/tienda.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly SucesoContado[] }): readonly Viaje[] =>
  sucesos.flatMap(({ llamada, nueva }): readonly Viaje[] => {
    if (llamada === null) return [];
    const { quien, llama, llega, dice, como } = llamada;
    const hacia = llega === 'proxy' ? EL_PROXY : EL_DE_VERDAD;
    // Un hilo que tenía que esperar ya había llegado al proxy, y la que se repite empieza en él.
    const desde = nueva && quien !== EL_QUE_REPITE ? QUIEN_LLAMA : EL_PROXY;
    if (como === 'se-pierde') return [{ desde: hacia, hacia: EL_PROXY, que: dice }];
    if (como === 'a-medias') return [{ desde, hacia, que: llama }];
    const vuelve = { desde: hacia, hacia: QUIEN_LLAMA, que: dice };
    return nueva
      ? [
          { desde: QUIEN_LLAMA, hacia, que: llama, tramo: [0, 0.5] },
          { ...vuelve, tramo: [0.5, 1] },
        ]
      : [vuelve];
  });
