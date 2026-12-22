/** Todo lo que se puede preparar en la mesa: cada lenguaje, con cada petición, cada tipo, y con empate y sin él. */
import { LENGUAJES, PETICIONES, TIPOS } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';
import type { Configuracion, Lenguaje } from '#dominio/laboratorios/lab06/cuando-se-queja/tipos.ts';

export const CASOS: readonly { readonly lenguaje: Lenguaje; readonly configuracion: Configuracion }[] =
  LENGUAJES.flatMap((lenguaje) =>
    PETICIONES.flatMap((pide) =>
      TIPOS.flatMap((tipo) =>
        [false, true].map((empatan) => ({ lenguaje, configuracion: { pide, tipo, empatan } })),
      ),
    ),
  );
