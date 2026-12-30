/** La lista de direcciones, que es lo que pide el ejercicio. Vale para las dos cachés que se comparan. */
import type { ConfiguracionDeMesa } from '#dominio/laboratorios/lab02/cache/tipos.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';
import { literal } from '#dominio/texto/marcado.ts';

const BYTES = 8;
const LECTURAS = 20;

const direccionesDe = ({ carriles: [{ programa }] }: ConfiguracionDeMesa): readonly number[] =>
  programa.tipo === 'leer-estos' ? programa.indices.map((indice) => indice * BYTES) : [];

/** Los elementos de la lista que hay en la memoria. */
const elementosDe = ({ carriles: [{ programa }] }: ConfiguracionDeMesa): number =>
  programa.tipo === 'leer-estos' ? programa.elementos : 0;

function leerDirecciones(escrito: string, ultima: number): readonly number[] | { readonly error: string } {
  const trozos = escrito.split(/[\s,;]+/u).filter((trozo) => trozo !== '');
  if (trozos.length === 0) return { error: 'Escribe al menos una dirección.' };
  if (trozos.length > LECTURAS) return { error: `Caben ${LECTURAS} direcciones, y hay ${trozos.length}.` };
  const mala = trozos.find((trozo) => !/^(?:\d+|0x[\da-f]+)$/iu.test(trozo) || Number(trozo) > ultima);
  if (mala !== undefined) return { error: `«${literal(mala)}» no es una dirección del 0 al ${ultima}.` };
  const partida = trozos.find((trozo) => Number(trozo) % BYTES !== 0);
  return partida === undefined
    ? trozos.map(Number)
    : { error: `En ${partida} no empieza ningún número. Van de ${BYTES} en ${BYTES} bytes.` };
}

export const ajustes: readonly Ajuste<ConfiguracionDeMesa>[] = [
  {
    clase: 'texto',
    id: 'direcciones',
    rotulo: 'Las direcciones que se leen',
    ayuda: `Hasta ${LECTURAS}, separadas por espacios. En cada una empieza un número de ${BYTES} bytes, así que van de ${BYTES} en ${BYTES}. También valen en hexadecimal.`,
    renglones: 3,
    leer: (mesa) => direccionesDe(mesa).join(' '),
    poner: (mesa, escrito) => {
      const elementos = elementosDe(mesa);
      const direcciones = leerDirecciones(escrito, (elementos - 1) * BYTES);
      if ('error' in direcciones) return direcciones;
      const [carril] = mesa.carriles;
      const indices = direcciones.map((direccion) => direccion / BYTES);
      return {
        ...mesa,
        carriles: [{ ...carril, programa: { tipo: 'leer-estos', elementos, indices } }],
      };
    },
  },
];
