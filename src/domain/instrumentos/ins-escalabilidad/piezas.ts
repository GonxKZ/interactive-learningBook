import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { costeCon, desvio, ley, mejorHastaAhora, rinden } from './estado.ts';
import type { Estado } from './estado.ts';
import { cifra, coeficiente } from './narracion.ts';

export const piezas = ({ medidos }: Estado): readonly IdPieza[] => [
  'turno',
  'acuerdo',
  'rinden',
  'mejor',
  ...(medidos.length === 0 ? [] : (['medidas'] as const)),
];

const veces = (cuanto: number): string => (cuanto === 0 ? 'nada' : `${cifra(cuanto)} por pedido`);

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { hilos, kappa, medidos, sigma, trabajo } = estado;
  const coste = costeCon(estado, hilos);
  switch (id) {
    case 'turno':
      return {
        id,
        padre: null,
        nombre: 'Esperar turno',
        valor: trabajo === 'fijo' ? veces(coste.turno) : `${coeficiente(sigma)} del tiempo`,
        explicacion:
          trabajo === 'fijo'
            ? `Con σ = ${coeficiente(sigma)}. Hay una parte que hacen de uno en uno, y cada hilo espera a los demás.`
            : `Con σ = ${coeficiente(sigma)}. Esa parte la hace un hilo solo y dura siempre lo mismo.`,
        partes: [],
        relaciones: [{ tipo: 'controla', hacia: 'rinden', explicacion: 'Alarga cada pedido.' }],
      };
    case 'acuerdo':
      return {
        id,
        padre: null,
        nombre: 'Ponerse de acuerdo',
        valor: trabajo === 'fijo' ? veces(coste.acuerdo) : 'no se cuenta',
        explicacion:
          trabajo === 'fijo'
            ? `Con κ = ${coeficiente(kappa)}. Cada hilo tiene que enterarse de lo que han cambiado los otros, y las parejas crecen más deprisa que los hilos.`
            : 'La ley de Gustafson supone que los hilos no se estorban.',
        partes: [],
        relaciones: [{ tipo: 'controla', hacia: 'rinden', explicacion: 'Alarga cada pedido.' }],
      };
    case 'rinden':
      return {
        id,
        padre: null,
        nombre: hilos === 1 ? 'Un hilo' : `${hilos} hilos`,
        valor: `rinden como ${cifra(rinden(estado))}`,
        explicacion:
          trabajo === 'fijo'
            ? 'Cuántas veces más pedidos salen por segundo que con un hilo.'
            : 'Cuánto trabajo cabe en el tiempo que tardaba uno solo con el suyo.',
        partes: [],
        relaciones: [],
      };
    case 'mejor': {
      const mejor = mejorHastaAhora(estado);
      return {
        id,
        padre: null,
        nombre: 'El máximo hasta ahora',
        valor: `${cifra(rinden(estado, mejor))}, con ${mejor === 1 ? 'un hilo' : `${mejor} hilos`}`,
        explicacion:
          mejor === hilos
            ? 'De momento, cada hilo ha servido de algo.'
            : 'Los hilos que se han puesto después sobran.',
        partes: [],
        relaciones: [{ tipo: 'apunta', hacia: 'rinden', explicacion: 'Es la mejor de esas cifras.' }],
      };
    }
    case 'medidas': {
      const medido = medidos[hilos - 1];
      if (medidos.length === 0) return null;
      return {
        id,
        padre: null,
        nombre: 'Lo medido',
        valor: `${cifra(desvio(estado))} de diferencia por punto, de media`,
        cifras:
          medido === undefined
            ? []
            : [
                { nombre: 'medido con estos hilos', valor: cifra(medido), categoria: 'observacion' },
                {
                  nombre: 'lo que dice la curva',
                  valor: cifra(ley(estado, hilos)),
                  categoria: 'ilustracion',
                },
              ],
        explicacion: `Lo que rinde un programa de verdad con entre uno y ${medidos.length} hilos.`,
        partes: [],
        relaciones: [{ tipo: 'describe', hacia: 'rinden', explicacion: 'Dice si la curva acierta.' }],
      };
    }
    default:
      return null;
  }
}
