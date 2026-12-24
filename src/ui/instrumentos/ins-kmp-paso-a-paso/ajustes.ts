/** Lo que se escribe en la escena libre: el texto, el patrón y si entra Horspool. */
import type { Configuracion } from '#dominio/instrumentos/ins-kmp-paso-a-paso/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Lo que cabe en un teléfono sin que las letras dejen de leerse. */
export const LARGO_DEL_TEXTO = 20;
export const LARGO_DEL_PATRON = 8;

type Vale = Configuracion | { readonly error: string };

/** Sin tildes sueltas ni saltos de renglón: una letra, una casilla. */
const limpio = (valor: string): string => valor.normalize('NFC').replaceAll(/\s/gu, ' ');

function ponerTexto(configuracion: Configuracion, valor: string): Vale {
  const texto = limpio(valor);
  const largo = Array.from(texto).length;
  if (largo > LARGO_DEL_TEXTO)
    return { error: `Caben ${String(LARGO_DEL_TEXTO)} letras, y hay ${String(largo)}.` };
  return largo < Array.from(configuracion.patron).length
    ? { error: 'El texto tiene que medir al menos lo que el patrón.' }
    : { ...configuracion, texto };
}

function ponerPatron(configuracion: Configuracion, valor: string): Vale {
  const patron = limpio(valor);
  const largo = Array.from(patron).length;
  if (largo === 0) return { error: 'Escribe al menos una letra.' };
  if (largo > LARGO_DEL_PATRON)
    return { error: `Caben ${String(LARGO_DEL_PATRON)} letras, y hay ${String(largo)}.` };
  return largo > Array.from(configuracion.texto).length
    ? { error: 'El patrón no puede medir más que el texto.' }
    : { ...configuracion, patron };
}

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'texto',
    rotulo: 'El texto',
    renglones: 1,
    leer: ({ texto }) => texto,
    poner: ponerTexto,
  },
  {
    clase: 'texto',
    id: 'patron',
    rotulo: 'El patrón',
    renglones: 1,
    leer: ({ patron }) => patron,
    poner: ponerPatron,
  },
  {
    clase: 'activar',
    id: 'horspool',
    rotulo: 'Con Horspool',
    leer: ({ conHorspool }) => conHorspool,
    poner: (configuracion, conHorspool) => ({ ...configuracion, conHorspool }),
  },
];
