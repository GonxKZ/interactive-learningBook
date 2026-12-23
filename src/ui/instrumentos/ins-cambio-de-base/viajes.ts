/** Lo que se ve ir de un sitio a otro en cada paso de la cuenta. */
import type { SucesoDeBase } from '#dominio/instrumentos/ins-cambio-de-base/estado.ts';
import { enBinario, enDecimal } from '#dominio/instrumentos/ins-cambio-de-base/representacion.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export function viajes({ sucesos }: { readonly sucesos: readonly SucesoDeBase[] }): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    if (suceso.tipo !== 'paso') return [];
    const { metodo, fila, peso } = suceso;
    const { lugar, cifra } = fila;
    if (metodo === 'restos') {
      // Lo que sobra sale del número que se divide, que lo dejó el paso anterior.
      const desde = lugar === 0 ? 'lecturas' : `cuenta/paso-${lugar - 1}`;
      return [{ desde, hacia: `patron/bit-${lugar}`, que: String(cifra), tramo: [0.5, 1] }];
    }
    if (metodo === 'grupos') {
      return [
        {
          desde: `patron/bit-${4 * lugar + 1}`,
          hacia: `hexadecimal/cifra-${lugar}`,
          que: enBinario(cifra, 4),
        },
      ];
    }
    // Un bit que está a 0 no suma nada, y no sale nada de él.
    return cifra === 0
      ? []
      : [
          {
            desde: `patron/bit-${lugar}`,
            hacia: 'cuenta',
            que: peso < 0 ? enDecimal(peso) : `+${enDecimal(peso)}`,
            tramo: [0, 0.4],
          },
        ];
  });
}
