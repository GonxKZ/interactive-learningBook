/** Las cuentas del dibujo de `ins-contador-compartido`: por dónde va cada hilo, qué se ha perdido y qué viaja. */
import type { mesaDelContador, Estado } from '#dominio/instrumentos/ins-contador-compartido/instrumento.ts';
import type { PropsDeVista, Viaje } from '#ui/laboratorio/vista.ts';

export type Suceso = PropsDeVista<typeof mesaDelContador>['sucesos'][number];
export type Hilo = Estado['hilos'][number];

/** Con espacio fino cada tres cifras, desde las cinco. */
export const conMillares = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');

/** Lo que los hilos han sumado de verdad, lo que falta en el contador y lo que tendría que valer al acabar. */
export function cuentasDe({ hilos, vueltas, cuanto, contador }: Estado): {
  readonly sumado: number;
  readonly perdido: number;
  readonly total: number;
} {
  const sumado = hilos.reduce((suma, { hechas }) => suma + hechas, 0) * cuanto;
  return { sumado, perdido: sumado - contador, total: hilos.length * vueltas * cuanto };
}

/** Los tres pasos de una suma. `ahora` es el que toca. */
export function pasosDe(
  { vueltas, cuanto }: Estado,
  { hechas, registro }: Hilo,
): readonly { readonly que: string; readonly cuando: 'hecho' | 'ahora' | 'despues' }[] {
  const va = registro === null ? 0 : registro.sumado ? 2 : 1;
  return ['carga', `suma ${conMillares(cuanto)}`, 'guarda'].map((que, lugar) => ({
    que,
    cuando: hechas >= vueltas || lugar < va ? 'hecho' : lugar === va ? 'ahora' : 'despues',
  }));
}

/** Si lo que lleva un hilo en su registro sale de un valor que el contador ya no tiene. */
export const estaViejo = ({ contador }: Estado, { registro }: Hilo): boolean =>
  registro !== null && registro.leido !== contador;

/** Los hilos seguidos que han leído lo mismo y no han guardado: el último que guarde borra lo de los demás. */
export function rivalesDe({ hilos, contador }: Estado): readonly (readonly [number, number])[] {
  const alDia = hilos.filter(({ registro }) => registro?.leido === contador);
  return alDia.slice(1).flatMap(({ numero }, lugar) => {
    const otro = alDia[lugar];
    return otro === undefined ? [] : [[otro.numero, numero] as const];
  });
}

/** El centro de la columna de un hilo, en tantos por ciento. */
export const centroDe = (numero: number, cuantos: number): number => ((numero - 0.5) * 100) / cuantos;

/** De un hilo al contador, que está en el medio y debajo. */
export function cableDe(numero: number, cuantos: number): string {
  const sale = centroDe(numero, cuantos);
  // Todos llegan al contador, repartidos por su borde de arriba.
  const llega = 50 + (sale - 50) * 0.35;
  return `M${sale} 0C${sale} 62 ${llega} 45 ${llega} 100`;
}

/** Lo que va de la memoria al registro o al revés. La suma no viaja: se hace en el registro. */
export function viajesDe(sucesos: readonly Suceso[]): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    const registro = `hilo-${suceso.hilo}/registro`;
    switch (suceso.tipo) {
      case 'carga':
        return [{ desde: 'contador', hacia: registro, que: conMillares(suceso.valor) }];
      case 'guarda':
        return [{ desde: registro, hacia: 'contador', que: conMillares(suceso.ahora) }];
      case 'suma-entera':
        return [{ desde: `hilo-${suceso.hilo}`, hacia: 'contador', que: `+${conMillares(suceso.cuanto)}` }];
      case 'suma':
      case 'ha-acabado':
      case 'no-existe':
        return [];
    }
  });
}
