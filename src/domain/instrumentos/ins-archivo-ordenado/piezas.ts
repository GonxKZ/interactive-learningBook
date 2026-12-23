import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { caben, CASILLAS, clavesDe, PISOS, TROZO } from './estado.ts';
import type { Estado } from './estado.ts';
import { elementos } from './narracion.ts';

const CUANTOS = CASILLAS / TROZO;
const TROZOS: readonly IdPieza[] = Array.from({ length: CUANTOS }, (_, i): IdPieza => `trozo-${i}`);

export const piezas = (): readonly IdPieza[] => ['array', 'ventana', 'cuenta'];

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { casillas, huecos, ultima, metidas, movidas } = estado;
  const cual = TROZOS.findIndex((trozo) => id === `array/${trozo}`);
  if (cual >= 0) {
    const suyas = casillas.slice(cual * TROZO, (cual + 1) * TROZO);
    return {
      id,
      padre: 'array',
      nombre: `Las casillas ${cual * TROZO} a ${(cual + 1) * TROZO - 1}`,
      valor: suyas.map((casilla) => (casilla === null ? 'hueco' : `${casilla}`)).join(', '),
      explicacion: huecos
        ? 'Es la ventana más pequeña. Se puede llenar del todo.'
        : 'Aquí los huecos solo están al final del array.',
      partes: [],
      relaciones: [],
    };
  }
  if (id === 'array')
    return {
      id,
      padre: null,
      nombre: huecos ? 'El array con huecos' : 'El array sin huecos',
      valor: `${elementos(clavesDe(casillas).length)} en ${CASILLAS} casillas`,
      explicacion: huecos
        ? `Las claves van en orden y entre ellas hay sitio. Solo se reparte entero si no pasan de ${caben(PISOS)}.`
        : 'Las claves van en orden y seguidas. Meter una es correr todas las de detrás.',
      partes: TROZOS.map((trozo): IdPieza => `array/${trozo}`),
      relaciones: [],
      ...(huecos ? { termino: 'archivo-ordenado-con-huecos' } : {}),
    };
  if (id === 'ventana')
    return {
      id,
      padre: null,
      nombre: 'Lo último que se ha tocado',
      valor:
        ultima === null
          ? 'todavía nada'
          : `${ultima.cuantas === 1 ? '1 casilla' : `${ultima.cuantas} casillas`}, desde la ${ultima.desde}`,
      explicacion: huecos
        ? `Es la primera ventana con sitio, de menor a mayor. La de 4 se puede llenar. Al repartir la de 8 no puede haber más de ${caben(1)}; en la de 16, ${caben(2)}, y en la de 32, ${caben(3)}.`
        : 'Va de la clave nueva a la última.',
      partes: [],
      relaciones: [],
    };
  if (id === 'cuenta')
    return {
      id,
      padre: null,
      nombre: 'Lo que se ha escrito',
      valor: `${elementos(movidas)} para meter ${numeroEscrito(metidas)}`,
      explicacion: 'Cada elemento que se coloca cuenta una vez, también el que entra.',
      partes: [],
      relaciones: [],
    };
  return null;
}
