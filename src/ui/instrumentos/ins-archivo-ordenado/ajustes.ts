/** Lo que se puede cambiar en la escena libre antes de empezar. */
import { CASILLAS, MAYOR } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-archivo-ordenado/estado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';
import { literal } from '#dominio/texto/marcado.ts';

type Leidas = readonly number[] | { readonly error: string };

/** Las claves escritas una detrás de otra, separadas por espacios, comas o renglones. */
export function leerClaves(escrito: string): Leidas {
  const trozos = escrito.split(/[\s,;]+/u).filter((trozo) => trozo !== '');
  const mala = trozos.find((trozo) => !/^\d+$/u.test(trozo) || Number(trozo) > MAYOR);
  if (mala !== undefined) return { error: `«${literal(mala)}» no es un número del 0 al ${MAYOR}.` };
  const claves = trozos.map(Number);
  const repetida = claves.find((clave, i) => claves.indexOf(clave) !== i);
  if (repetida !== undefined) return { error: `El ${repetida} está dos veces.` };
  if (claves.length > CASILLAS) return { error: `Son ${claves.length}, y solo hay ${CASILLAS} casillas.` };
  return claves;
}

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'claves',
    rotulo: 'Las claves, en el orden en que entran',
    ayuda: `Números del 0 al ${MAYOR}, separados por espacios.`,
    renglones: 2,
    leer: ({ claves }) => claves.join(' '),
    poner: (configuracion, escrito) => {
      const claves = leerClaves(escrito);
      return 'error' in claves ? claves : { ...configuracion, claves };
    },
  },
  {
    clase: 'activar',
    id: 'huecos',
    rotulo: 'Dejar huecos',
    leer: ({ huecos }) => huecos,
    poner: (configuracion, huecos) => ({ ...configuracion, huecos }),
  },
];
