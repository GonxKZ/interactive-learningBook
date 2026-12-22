/** Los valores por los que pasa un símbolo cuando el lector tira de él. */
import type { Simbolo } from '../ecuacion.ts';

/** Más paradas no se distinguen con el dedo, y con el teclado se harían eternas. */
const PARADAS = 200;

/** Cuántos decimales tiene el paso, para que 0,1 + 0,2 sea 0,3. */
function decimalesDe(paso: number): number {
  const [mantisa = '', exponente = '0'] = paso.toExponential().split('e');
  return Math.min(100, Math.max(0, (mantisa.split('.')[1]?.length ?? 0) - Number(exponente)));
}

type Tira = Pick<Simbolo, 'minimo' | 'maximo' | 'paso' | 'escala'>;

/** El valor más cercano a uno dado en el que el símbolo puede pararse. */
export function ajustarAlPaso({ minimo, maximo, paso }: Tira, valor: number): number {
  const puesto = minimo + Math.round((valor - minimo) / paso) * paso;
  return Math.min(maximo, Math.max(minimo, Number(puesto.toFixed(decimalesDe(paso)))));
}

/**
 * De menor a mayor y sin repetir. Cada parada cae en un paso del símbolo, repartidas por igual o por órdenes de
 * magnitud según su escala. `tambien` añade los valores que tienen que estar sí o sí, como el inicial.
 */
export function recorridoDe(tira: Tira, tambien: readonly number[] = []): readonly number[] {
  const { minimo, maximo, paso, escala } = tira;
  const cuantas = Math.min(PARADAS, Math.round((maximo - minimo) / paso));
  const parte = (lugar: number): number => lugar / Math.max(1, cuantas);
  const valores = Array.from({ length: cuantas + 1 }, (_, lugar) =>
    escala === 'logaritmica'
      ? ajustarAlPaso(tira, minimo * (maximo / minimo) ** parte(lugar))
      : ajustarAlPaso(tira, minimo + (maximo - minimo) * parte(lugar)),
  );
  return [...new Set([...valores, maximo, ...tambien])].sort((uno, otro) => uno - otro);
}

/** La parada más cercana a un valor. */
export function paradaDe(recorrido: readonly number[], valor: number): number {
  let cerca = 0;
  recorrido.forEach((otro, lugar) => {
    if (Math.abs(otro - valor) < Math.abs((recorrido[cerca] ?? otro) - valor)) cerca = lugar;
  });
  return cerca;
}
