/** Lo que se cambia en el patrón propio: la expresión y lo que hay en el paquete. */
import { analizar } from '#dominio/instrumentos/ins-expansor-de-paquetes/analizar.ts';
import { escribir } from '#dominio/instrumentos/ins-expansor-de-paquetes/arbol.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-expansor-de-paquetes/estado.ts';
import { recorrido } from '#dominio/instrumentos/ins-expansor-de-paquetes/motor.ts';
import type { Ajuste } from '../../laboratorio/vista.ts';

export const PAQUETES = {
  vacio: [],
  uno: ['a'],
  tres: ['a', 'b', 'c'],
  numeros: ['10', '3', '2'],
} as const satisfies Readonly<Record<string, readonly string[]>>;

const ROTULOS = [
  { valor: 'vacio', rotulo: 'nada' },
  { valor: 'uno', rotulo: '`a`' },
  { valor: 'tres', rotulo: '`a, b, c`' },
  { valor: 'numeros', rotulo: '`10, 3, 2`' },
] as const;

/** Las letras que caben en la página con el paquete más largo. */
const CABEN = 130;

export function ponerElTexto(
  configuracion: Configuracion,
  escrito: string,
): Configuracion | { readonly error: string } {
  const texto = escrito.trim();
  const leido = analizar(texto);
  if ('error' in leido) return leido;
  const largos = recorrido({ texto, elementos: PAQUETES.numeros }).map((arbol) => escribir(arbol).length);
  return Math.max(...largos) > CABEN
    ? { error: 'Lo que queda no cabría en la página. Prueba con algo más corto.' }
    : { ...configuracion, texto };
}

export function ponerElPaquete(configuracion: Configuracion, valor: string): Configuracion {
  const elegido = ROTULOS.find((uno) => uno.valor === valor);
  return elegido === undefined ? configuracion : { ...configuracion, elementos: PAQUETES[elegido.valor] };
}

const cualEs = ({ elementos }: Configuracion): string =>
  ROTULOS.find(({ valor }) => PAQUETES[valor].join() === elementos.join())?.valor ?? 'tres';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'texto',
    id: 'texto',
    rotulo: 'La expresión',
    ayuda: 'Valen nombres, números, llamadas, `+`, `-`, `*` y los puntos.',
    renglones: 1,
    leer: ({ texto }) => texto,
    poner: ponerElTexto,
  },
  {
    clase: 'elegir',
    id: 'paquete',
    rotulo: 'En el paquete hay',
    opciones: ROTULOS,
    leer: cualEs,
    poner: ponerElPaquete,
  },
];
