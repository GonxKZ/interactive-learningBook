/** En qué han acabado millones de rondas de verdad, y si el modelo lo permite. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { VISTO } from '#dominio/laboratorios/lab02/orden/escenarios.ts';
import { finalesAlcanzables, mismoFinal } from '#dominio/laboratorios/lab02/orden/modelo.ts';
import { PUBLICADAS } from '../pruebas.ts';
import { enTexto, esquemaDeResultados } from './generar.ts';

const { rondas, pruebas } = esquemaDeResultados.parse(
  JSON.parse(readFileSync(join(import.meta.dirname, 'resultados.json'), 'utf8')),
);

it('se han hecho al menos veinte millones de rondas de cada prueba', () => {
  expect(rondas).toBeGreaterThanOrEqual(20_000_000);
  expect(pruebas.map(({ id }) => id)).toEqual(PUBLICADAS.map(({ id }) => id));
});

it('las cuentas que dan las escenas son las que han salido', () => {
  const veces = (id: string): number | undefined => {
    const buscado = PUBLICADAS.find((una) => una.id === id)?.final ?? [];
    return pruebas.find((una) => una.id === id)?.finales.find(({ valores }) => mismoFinal(valores, buscado))
      ?.veces;
  };
  expect(VISTO).toEqual({
    rondas,
    dosCeros: veces('sb'),
    conUnXchg: veces('sb-un-xchg'),
    loSuyoAntes: veces('n6'),
  });
});

it('de las cuatro que miran y escriben han salido todos los finales que el modelo permite', () => {
  const iriw = PUBLICADAS.find((una) => una.id === 'iriw');
  const vistos = pruebas.find((una) => una.id === 'iriw')?.finales.map(({ valores }) => valores.join());
  expect(vistos?.toSorted()).toEqual(
    iriw === undefined
      ? []
      : finalesAlcanzables(iriw.configuracion)
          .map((final) => final.join())
          .toSorted(),
  );
});

describe.each(PUBLICADAS)('$id', ({ id, configuracion, final, permitido }) => {
  const medida = pruebas.find((una) => una.id === id);
  const finales = medida?.finales ?? [];

  it('lo que se ejecutó es lo que hay en la escena', () => {
    expect(medida?.programas).toEqual(enTexto(configuracion));
    expect(finales.reduce((suma, { veces }) => suma + veces, 0)).toBe(rondas);
  });

  it('ninguna ronda ha acabado en algo que el modelo no permita', () => {
    const permitidos = finalesAlcanzables(configuracion);
    const imposibles = finales.filter(({ valores }) => !permitidos.some((uno) => mismoFinal(uno, valores)));
    expect(imposibles).toEqual([]);
  });

  it(
    permitido ? 'el final por el que se pregunta ha salido' : 'el final por el que se pregunta no ha salido',
    () => {
      expect(finales.some(({ valores }) => mismoFinal(valores, final))).toBe(permitido);
    },
  );
});
