/** La historia puesta a lo largo del tiempo: en qué se le va al cable y cuándo calcula la tarjeta. */
import { escenas } from '#dominio/instrumentos/ins-calculadora-de-transferencias/escenas.ts';
import { acabaEn } from '#dominio/instrumentos/ins-calculadora-de-transferencias/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-calculadora-de-transferencias/tipos.ts';
import type { Carril, Tramo } from '../formas/Carriles.tsx';

/** Cuándo acaba la más lenta de las historias de una escena. Las dos se dibujan a esa escala. */
export function hastaDonde(escena: string, configuracion: Configuracion): number {
  const suya = escenas.find(({ id }) => id === escena);
  const deLaEscena = suya === undefined ? [] : [suya, suya.comparar ?? suya];
  return Math.max(...[{ configuracion }, ...deLaEscena].map((una) => acabaEn(una.configuracion)));
}

/** Un trecho partido por el instante en el que vamos. Lo que falta está previsto, y se deja vacío. */
function partido(
  desde: number,
  hasta: number,
  ahora: number,
  como: Pick<Tramo, 'marca' | 'texto'>,
): readonly Tramo[] {
  const corte = Math.min(hasta, Math.max(desde, ahora));
  return [
    { desde, hasta: corte, ...como },
    { desde: corte, hasta, ...como, marca: 'vacia' as const },
  ].filter((tramo) => tramo.hasta > tramo.desde);
}

export function carrilesDe({ configuracion, momento, envios, calculos }: Estado): readonly Carril[] {
  const cable = envios.flatMap(({ lote, empezo, viaja, acaba }) => [
    ...partido(empezo, viaja, momento, { marca: 'apagada' }),
    ...partido(viaja, acaba, momento, { marca: 'usada', texto: String(lote) }),
  ]);
  const calculo = calculos.flatMap(({ lote, empezo, acaba }) =>
    partido(empezo, acaba, momento, { marca: 'usada', texto: String(lote) }),
  );
  return [
    { nombre: 'Cable', tramos: cable },
    ...(configuracion.calculo === null ? [] : [{ nombre: 'Tarjeta', tramos: calculo }]),
  ];
}
