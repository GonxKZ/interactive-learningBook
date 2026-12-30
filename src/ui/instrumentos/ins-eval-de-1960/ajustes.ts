/** El programa que se calcula, que lo puede escribir quien lee. */
import { leer, limpiar, seLee } from '#dominio/instrumentos/ins-eval-de-1960/expresion.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-eval-de-1960/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Con más letras, el programa se llevaría la página. */
const LETRAS = 120;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'programa',
    rotulo: 'El programa',
    ayuda: 'Valen QUOTE, ATOM, EQ, CAR, CDR, CONS, COND, LAMBDA y LABEL, y también FF.',
    renglones: 2,
    leer: ({ programa }) => programa,
    poner: (configuracion, valor) => {
      const programa = limpiar(valor);
      if (programa.length > LETRAS) return { error: `Caben ${LETRAS} letras, y hay ${programa.length}.` };
      const leido = leer(programa);
      return seLee(leido) ? { ...configuracion, programa } : { error: `${leido.porque}.` };
    },
  },
];
