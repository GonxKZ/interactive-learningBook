/** Lo que se escribe en la escena libre: las cifras del texto, las del patrón y el divisor. */
import type { Configuracion } from '#dominio/instrumentos/ins-hash-rodante/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Con más, en un teléfono cada cifra sería más estrecha que un dedo. */
const LARGO_DEL_TEXTO = 10;
const DIVISORES = [8, 9, 10, 11, 97, 9973] as const;

type Vale = Configuracion | { readonly error: string };

const soloCifras = (valor: string): string => valor.replaceAll(/\s/gu, '');
const CON_OTRAS_COSAS = { error: 'Escribe solo cifras.' } as const;

function ponerTexto(configuracion: Configuracion, valor: string): Vale {
  const texto = soloCifras(valor);
  if (!/^\d*$/u.test(texto)) return CON_OTRAS_COSAS;
  if (texto.length > LARGO_DEL_TEXTO)
    return { error: `Caben ${String(LARGO_DEL_TEXTO)} cifras, y hay ${String(texto.length)}.` };
  return texto.length < configuracion.patron.length
    ? { error: 'El texto tiene que medir al menos lo que el patrón.' }
    : { ...configuracion, texto };
}

function ponerPatron(configuracion: Configuracion, valor: string): Vale {
  const patron = soloCifras(valor);
  if (!/^\d*$/u.test(patron)) return CON_OTRAS_COSAS;
  if (patron.length < 2 || patron.length > 4) return { error: 'Tiene que medir entre 2 y 4 cifras.' };
  return patron.length > configuracion.texto.length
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
    clase: 'elegir',
    id: 'divisor',
    rotulo: 'Se divide entre',
    opciones: DIVISORES.map((divisor) => ({ valor: String(divisor), rotulo: String(divisor) })),
    leer: ({ divisor }) => String(divisor),
    poner: (configuracion, valor) => ({
      ...configuracion,
      divisor: DIVISORES.find((divisor) => String(divisor) === valor) ?? configuracion.divisor,
    }),
  },
];
