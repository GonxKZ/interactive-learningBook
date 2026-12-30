/** La lista que se suma. El motor solo la deja cambiar antes de empezar, y por eso es un ajuste. */
import type { Configuracion } from '#dominio/instrumentos/ins-cuello-de-botella/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';
import { literal } from '#dominio/texto/marcado.ts';

const MAXIMOS = 5;
const MAYOR = 255;

function leerLista(escrito: string): readonly number[] | { readonly error: string } {
  const trozos = escrito.split(/[\s,;]+/u).filter((trozo) => trozo !== '');
  if (trozos.length === 0 || trozos.length > MAXIMOS)
    return { error: `La lista necesita entre 1 y ${MAXIMOS} números.` };
  const malo = trozos.find((trozo) => !/^\d+$/u.test(trozo) || Number(trozo) > MAYOR);
  if (malo !== undefined) return { error: `«${literal(malo)}» no es un número del 1 al ${MAYOR}.` };
  const lista = trozos.map(Number);
  return lista.includes(0)
    ? { error: 'Con un 0 en medio, el programa creería que la lista acaba ahí.' }
    : lista;
}

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'lista',
    rotulo: 'La lista que se suma',
    ayuda: `De uno a cinco números, del 1 al ${MAYOR}.`,
    renglones: 1,
    leer: ({ lista }) => lista.join(' '),
    poner: (configuracion, escrito) => {
      const lista = leerLista(escrito);
      return 'error' in lista ? lista : { ...configuracion, lista };
    },
  },
];

/** En las que comparan dos programas, la lista tiene que ser la misma en los dos, y ahí no se toca. */
export const ajustables = ['el-bucle', 'bucle-partido'];
