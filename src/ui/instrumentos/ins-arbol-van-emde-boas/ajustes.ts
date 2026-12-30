/** Lo que se puede cambiar en la escena libre antes de empezar. */
import { UNIVERSO } from '#dominio/instrumentos/ins-arbol-van-emde-boas/arbol.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-arbol-van-emde-boas/estado.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';
import { literal } from '#dominio/texto/marcado.ts';

const MAYOR = UNIVERSO - 1;

/** Los números escritos, separados por espacios, comas o renglones. Da igual el orden y que alguno se repita. */
export function leerNumeros(escrito: string): readonly number[] | { readonly error: string } {
  const trozos = escrito.split(/[\s,;]+/u).filter((trozo) => trozo !== '');
  const malo = trozos.find((trozo) => !/^\d+$/u.test(trozo) || Number(trozo) > MAYOR);
  return malo === undefined
    ? [...new Set(trozos.map(Number))]
    : { error: `«${literal(malo)}» no es un número del 0 al ${MAYOR}.` };
}

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'numeros',
    rotulo: 'Los números guardados',
    ayuda: `Del 0 al ${MAYOR}, separados por espacios.`,
    renglones: 1,
    leer: ({ numeros }) => numeros.join(' '),
    poner: (configuracion, escrito) => {
      const numeros = leerNumeros(escrito);
      return 'error' in numeros ? numeros : { ...configuracion, numeros };
    },
  },
  {
    clase: 'numero',
    id: 'x',
    rotulo: 'Buscar el que va detrás del',
    minimo: 0,
    maximo: MAYOR,
    leer: ({ x }) => x,
    poner: (configuracion, x) => ({ ...configuracion, x }),
  },
  {
    clase: 'elegir',
    id: 'forma',
    rotulo: 'Dónde están guardados',
    opciones: [
      { valor: 'arbol', rotulo: 'En el árbol' },
      { valor: 'array', rotulo: 'En un array' },
    ],
    leer: ({ forma }) => forma,
    poner: (configuracion, valor) => ({ ...configuracion, forma: valor === 'array' ? 'array' : 'arbol' }),
  },
];
