/** Lo que hay encima de las mesas de `lam-tres-cunas-de-la-abstraccion` sale de los ejemplos del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { z } from 'zod';
import { montaje, REPOSO } from '#contenido/laminas/lam-tres-cunas-de-la-abstraccion/montaje.ts';

const leer = (ruta: string): string => readFileSync(`ejemplos/objetos/${ruta}`, 'utf8');
const salida = (ejemplo: string): string =>
  z
    .object({ pasos: z.array(z.object({ salida: z.string() })) })
    .parse(JSON.parse(leer(`${ejemplo}/resultados.json`)))
    .pasos.map(({ salida: una }) => una)
    .join('\n');
const { solidos } = montaje(REPOSO);
const pone = (id: string): readonly string[] =>
  solidos.find((uno) => uno.id === id)?.impresos?.map(({ texto }) => texto) ?? [];

it('el camión cobra lo suyo, y el autobús, que no dice nada, lo del vehículo', () => {
  const [, deVehiculo, deCamion] =
    /virtual int tarifa\(\).*?return (\d+);[\s\S]*?int tarifa\(\).*?return (\d+);/u.exec(
      leer('tarifa/tarifa.cpp'),
    ) ?? [];
  expect(pone('tarifa-camion')).toEqual([deCamion]);
  expect(pone('tarifa-autobus')).toEqual([deVehiculo]);
});

it('los bits altos y lo que va saliendo son los números del conjunto', () => {
  const [linea = ''] = salida('iterador').split('\n');
  const numeros = [...new Set(linea.trim().split(' '))];
  expect(solidos.flatMap(({ id }) => (id.startsWith('sale-') ? [id.slice('sale-'.length)] : []))).toEqual(
    numeros,
  );
  const altos = solidos.flatMap((uno) =>
    uno.id.startsWith('bit-') && uno.forma === 'caja' && uno.mide[1] > 0.5
      ? [uno.id.slice('bit-'.length)]
      : [],
  );
  expect(altos).toEqual(numeros);
});

it('cada objeto es de una pieza: primero el enlace, luego el vehículo y al final lo suyo', () => {
  const clases = [...leer('capas/capas.cpp').matchAll(/^struct (\w+) : (\w+)/gmu)].map(([, suya, encima]) => [
    suya,
    encima,
  ]);
  expect(clases).toEqual([
    ['vehiculo', 'enlace'],
    ['camion', 'vehiculo'],
    ['autobus', 'vehiculo'],
  ]);
  for (const id of ['camion', 'autobus']) {
    const partes = ['enlace', 'vehiculo', 'propio'].map(
      (parte) => solidos.find((uno) => uno.id === `${parte}-de-${id}`)?.en[2] ?? Number.NaN,
    );
    expect([...partes].sort((a, b) => a - b)).toEqual(partes);
  }
});
