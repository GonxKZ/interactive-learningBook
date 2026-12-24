/** Qué es y cuánto vale cada parte de la suma. */
import type { Cifra } from '../../anatomia/anatomia.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { escritor } from '../../texto/numeros.ts';
import { cotaDe, errorDe, hayAlgoEn, resultadoDe, sumasDelMasHondo } from './lectura.ts';
import type { Estado, Manera } from './lectura.ts';

const conUnDecimal = escritor({ maximumFractionDigits: 1 });
/** Con todas sus cifras: los números de la lista son múltiplos de 2^-24. */
export const sinRedondear = escritor({ maximumFractionDigits: 8 });

export const numero = (valor: number): string => conUnDecimal(valor);
export const conSigno = (error: number): string =>
  Math.round(error * 10) > 0 ? `+${conUnDecimal(error)}` : conUnDecimal(error);

const SE_SUMA: Readonly<Record<Manera, string>> = {
  'en-orden': 'En orden, con un solo total',
  carriles: 'Con dieciséis totales, como un registro vectorial',
  trozos: 'En ocho trozos, como ocho hilos',
  parejas: 'Por parejas, como el árbol de la GPU',
};
export const seSuma = (manera: Manera): string => SE_SUMA[manera];

const cifra = (nombre: string, valor: string): Cifra => ({ nombre, valor, categoria: 'ilustracion' });
const suelta = { padre: null, partes: [], relaciones: [] } as const;

const NOMBRES: Readonly<Record<Manera, (cual: number) => string>> = {
  'en-orden': () => 'El total',
  carriles: (cual) => `El total del carril ${String(cual)}`,
  trozos: (cual) => `El total del trozo ${String(cual + 1)}`,
  parejas: (cual) => (cual === 0 ? 'Un número suelto' : `Un grupo de ${numero(2 ** cual)}`),
};

const EXPLICACIONES: Readonly<Record<Manera, string>> = {
  'en-orden': 'Todos los números se añaden a él. Cuanto más grande es, más se pierde de cada uno.',
  carriles:
    'Recibe un número de cada dieciséis. Es dieciséis veces más pequeño que un total único y pierde menos.',
  trozos: 'Suma su parte de la lista de principio a fin. Al acabar, los ocho se juntan.',
  parejas:
    'Se junta con otro del mismo tamaño en cuanto lo hay, y así nunca se suma uno pequeño a uno muy grande.',
};

function total(estado: Estado, cual: number): PiezaViva | null {
  const valor = estado.totales[cual];
  if (valor === undefined) return null;
  return {
    id: `total-${String(cual)}`,
    padre: 'totales',
    nombre: NOMBRES[estado.manera](cual),
    valor: hayAlgoEn(estado, cual) ? numero(valor) : 'vacío',
    explicacion: EXPLICACIONES[estado.manera],
    partes: [],
    relaciones: [
      { tipo: 'alimenta', hacia: 'resultado', explicacion: 'Al final se junta con los demás totales.' },
    ],
  };
}

export const piezas = (): readonly string[] => ['lista', 'totales', 'resultado', 'exacta', 'error'];

export function examinar(estado: Estado, id: string): PiezaViva | null {
  switch (id) {
    case 'lista':
      return {
        ...suelta,
        id,
        nombre: 'La lista',
        valor: `${numero(estado.sumados)} de ${numero(estado.cuantos)} sumados`,
        explicacion: 'Los mismos `float` entre 0 y 1 que suman los programas del capítulo.',
        relaciones: [
          { tipo: 'alimenta', hacia: 'totales', explicacion: 'Cada número va a uno de los totales.' },
        ],
      };
    case 'totales':
      return {
        ...suelta,
        id,
        nombre: 'Los totales a medias',
        valor: seSuma(estado.manera),
        explicacion:
          'Dónde está lo que se lleva sumado. Es lo único que cambia de una manera a otra. El salto es lo que hay de un `float` al siguiente a esa altura.',
        partes: estado.totales.map((_, cual) => `total-${String(cual)}`),
      };
    case 'resultado':
      return {
        ...suelta,
        id,
        nombre: 'El resultado',
        valor: numero(resultadoDe(estado)),
        explicacion: 'Lo que sale si se juntan ahora los totales, uno detrás de otro.',
        cifras: [cifra('Sumas por las que pasa un número', `${numero(sumasDelMasHondo(estado))} como mucho`)],
      };
    case 'exacta':
      return {
        ...suelta,
        id,
        nombre: 'La suma exacta',
        valor: sinRedondear(estado.exacta),
        explicacion: 'La misma suma llevada en un `double`, donde estos números caben sin redondear.',
      };
    case 'error': {
      const cota = cotaDe(estado);
      return {
        ...suelta,
        id,
        nombre: 'El error',
        valor: conSigno(errorDe(estado)),
        explicacion: 'La diferencia entre el resultado y la suma exacta. Unos redondeos suben y otros bajan.',
        cifras: [cifra('Lo más que podría ser', cota === null ? 'cualquier cosa' : numero(cota))],
        termino: 'cota-de-error',
        relaciones: [
          { tipo: 'describe', hacia: 'resultado', explicacion: 'Dice cuánto se aparta de la suma exacta.' },
        ],
      };
    }
    default: {
      const cual = /^total-(\d+)$/u.exec(id)?.[1];
      return cual === undefined ? null : total(estado, Number(cual));
    }
  }
}
