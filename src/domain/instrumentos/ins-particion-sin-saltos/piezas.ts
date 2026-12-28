/** Las piezas de la partición: la lista, el pivote, el adivino y las tres cuentas. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Estado } from './motor.ts';

export const piezas = ({ manera }: Estado): readonly string[] => [
  ...['lista', 'pivote', 'comparaciones', 'intercambios'],
  ...(manera === 'con-salto' ? ['adivino', 'fallos'] : []),
];

const suelta = (id: string, nombre: string, valor: string, explicacion: string): PiezaViva => ({
  ...{ id, nombre, valor, explicacion },
  ...{ padre: null, partes: [], relaciones: [] },
});

const EN_LOMUTO =
  'Lo que hay antes de la primera raya es menor que el pivote, y lo que hay entre las dos, mayor. Lo demás está por mirar.';
const EN_HOARE =
  'Lo que ha pasado el dedo de la izquierda no es mayor que el pivote, y lo que ha pasado el otro no es menor.';

/** La lista con las dos rayas, por donde va la partición. */
function escrita({ numeros, izquierda, dedo, manera }: Estado): string {
  const [una, otra] = manera === 'hoare' ? [izquierda + 1, dedo] : [izquierda, dedo];
  const trozos = [
    numeros.slice(0, Math.max(0, una)),
    numeros.slice(Math.max(0, una), otra),
    numeros.slice(Math.max(una, otra)),
  ];
  // Donde no hay nada va una raya corta, para que se vea que ese lado está vacío.
  return trozos.map((trozo) => (trozo.length === 0 ? '–' : trozo.join(' '))).join(' | ');
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { manera, pivote, confianza, comparaciones, intercambios, fallos } = estado;
  if (!piezas(estado).includes(id)) return null;
  switch (id) {
    case 'lista':
      return suelta(id, 'La lista', escrita(estado), manera === 'hoare' ? EN_HOARE : EN_LOMUTO);
    case 'pivote':
      return suelta(
        id,
        'El pivote',
        String(pivote),
        'El número con el que se comparan los demás. Los que no llegan a la raya son menores.',
      );
    case 'adivino':
      return suelta(
        id,
        'El adivino',
        `${confianza >= 2 ? 'apuesta que sí' : 'apuesta que no'}, ${confianza}`,
        'Un contador de 0 a 3. Con 2 o 3 apuesta que el siguiente será menor. Sube uno cuando lo es y baja uno cuando no.',
      );
    case 'comparaciones':
      return suelta(
        id,
        'Las comparaciones',
        String(comparaciones),
        'Veces que se ha comparado un número con el pivote.',
      );
    case 'intercambios':
      return suelta(
        id,
        'Los intercambios',
        String(intercambios),
        manera === 'sin-salto'
          ? 'Uno por cada número, haga falta o no. Son instrucciones de más, y ninguna se tira.'
          : 'Veces que dos números se han cambiado de sitio. Cuenta también cuando uno se cambia consigo mismo.',
      );
    default:
      return suelta(
        id,
        'Los fallos del adivino',
        String(fallos),
        'Cada uno tira lo que el procesador había adelantado por el camino que no era.',
      );
  }
}
