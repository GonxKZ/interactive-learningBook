/** El ritmo, lo que tarda cada uno y lo que se para la GPU, contra la tabla del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { medidas, motor, simular } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/trabajos-del-fotograma/vuelo/resultados.json', 'utf8')),
);
/** Las filas de cada bloque: en vuelo, cada cuánto, de punta a punta y tanto por ciento parada. */
const [conGpuLenta = [], conCpuLenta = [], conTropiezos = []] = (
  pasos.find(({ id }) => id === 'ritmo')?.salida ?? ''
)
  .split(/^CPU /mu)
  .slice(1)
  .map((bloque) =>
    [...bloque.matchAll(/^ +(\d) +([\d,]+) ms +([\d,]+) ms +(\d+)%$/gmu)].map(([, ...cifras]) =>
      cifras.map((cifra) => Number(cifra.replace(',', '.'))),
    ),
  );

const POR_DEFECTO: Configuracion = { cpu: 6, gpu: 10, enVuelo: 2, tropieza: false };
function acabar(cambios: Partial<Configuracion>): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar({ ...POR_DEFECTO, ...cambios });
  const dicho: string[] = [];
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, toca);
    dicho.push(paso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' '));
    ({ estado } = paso);
  }
  return { estado, dicho };
}
/** Los de la tabla están redondeados a unidades, y 62,5 sale 62. */
function esperaLosDeLaTabla(estado: Estado, [ritmo, tarda, parada = NaN]: readonly number[]): void {
  const suyas = medidas(estado);
  expect([suyas?.ritmo, suyas?.tarda]).toEqual([ritmo, tarda]);
  expect(Math.abs((suyas?.parada ?? NaN) - parada)).toBeLessThanOrEqual(0.5);
}

describe('al final de la historia salen los números del capítulo', () => {
  it.each(conGpuLenta)('con la GPU lenta y %i en vuelo', (enVuelo = 0, ...cifras) => {
    esperaLosDeLaTabla(acabar({ enVuelo }).estado, cifras);
  });

  it.each(conCpuLenta)('con la CPU lenta y %i en vuelo', (enVuelo = 0, ...cifras) => {
    esperaLosDeLaTabla(acabar({ cpu: 10, gpu: 6, enVuelo }).estado, cifras);
  });
});

it('con un tropiezo de cada diez también coincide, haciendo las mismas medias', () => {
  expect(conTropiezos).toHaveLength(4);
  for (const [enVuelo = 0, cadaCuanto, dePuntaAPunta] of conTropiezos) {
    const cuentan = simular((n) => (n % 10 === 0 ? 24 : 6), 10, enVuelo, 600).slice(100);
    const [primero, ultimo] = [cuentan.at(0), cuentan.at(-1)];
    const ritmo = ((ultimo?.acaba ?? 0) - (primero?.acaba ?? 0)) / (cuentan.length - 1);
    const tarda = cuentan.reduce((suma, uno) => suma + uno.acaba - uno.empieza, 0) / cuentan.length;
    expect([ritmo.toFixed(1), tarda.toFixed(1)]).toEqual([cadaCuanto?.toFixed(1), dePuntaAPunta?.toFixed(1)]);
  }
});

describe('lo que se cuenta', () => {
  it('con dos en vuelo, los primeros pasos', () => {
    expect(acabar({}).dicho.slice(0, 5)).toEqual([
      'La CPU empieza a preparar el fotograma 1.',
      'La CPU tiene listo el 1. La GPU se pone con él. La CPU empieza a preparar el fotograma 2.',
      'La CPU tiene listo el 2. No puede empezar el 3, porque ya hay 2 en vuelo.',
      'Sale el 1, 16 ms después de que la CPU lo empezara. La GPU se pone con el 2. La CPU empieza a preparar el fotograma 3.',
      'La CPU tiene listo el 3. No puede empezar el 4, porque ya hay 2 en vuelo.',
    ]);
  });

  it('con uno solo, la GPU se queda sin nada que hacer', () => {
    expect(acabar({ enVuelo: 1 }).dicho[2]).toBe(
      'Sale el 1, 16 ms después de que la CPU lo empezara. La GPU se queda sin nada que hacer. La CPU empieza a preparar el fotograma 2.',
    );
  });
});

it('si la CPU se atasca con el quinto, su ficha lo dice', () => {
  const explica = (tropieza: boolean): string | undefined =>
    motor.examinar(motor.iniciar({ ...POR_DEFECTO, tropieza }), 'cpu')?.explicacion;
  expect(explica(false)).toBe('Prepara las órdenes de dibujo. Tarda 6 ms con cada fotograma.');
  expect(explica(true)).toBe(
    'Prepara las órdenes de dibujo. Tarda 6 ms con cada fotograma, menos con el quinto, que le lleva 24.',
  );
});
