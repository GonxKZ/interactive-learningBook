/** Lo que se mueve: la llamada hacia el proxy o hacia el de verdad, y la respuesta de vuelta. */
import type { SucesoContado } from '#dominio/instrumentos/ins-tipos-de-proxy/instrumento.ts';
import { EL_DE_VERDAD, EL_PROXY, QUIEN_LLAMA } from '#dominio/instrumentos/ins-tipos-de-proxy/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export const viajes = ({ sucesos }: { readonly sucesos: readonly SucesoContado[] }): readonly Viaje[] =>
  sucesos.flatMap(({ llamada, nueva }): readonly Viaje[] => {
    if (llamada === null) return [];
    const { llama, llega, dice, como } = llamada;
    const hacia = llega === 'proxy' ? EL_PROXY : EL_DE_VERDAD;
    if (como === 'se-pierde') return [{ desde: hacia, hacia: EL_PROXY, que: dice }];
    if (como === 'a-medias') return [{ desde: nueva ? QUIEN_LLAMA : EL_PROXY, hacia, que: llama }];
    const vuelve = { desde: hacia, hacia: QUIEN_LLAMA, que: dice };
    return nueva
      ? [
          { desde: QUIEN_LLAMA, hacia, que: llama, tramo: [0, 0.5] },
          { ...vuelve, tramo: [0.5, 1] },
        ]
      : [vuelve];
  });
