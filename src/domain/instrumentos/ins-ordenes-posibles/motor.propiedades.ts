import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { EXPRESIONES } from './expresiones.ts';
import { mesaDeOrdenes } from './instrumento.ts';
import { motor } from './motor.ts';
import { disponibles, evaluar, resultadosDe, resultadosDesde, salidaDe } from './ordenes.ts';

const nombres = Object.values(EXPRESIONES).flatMap(({ evaluaciones }) => evaluaciones.map(({ id }) => id));

probarAccionesDelLector(
  mesaDeOrdenes,
  fc.constantFrom(...nombres, 'no-existe').map((cual): Accion => ({ tipo: 'evaluar', cual })),
);

const configuracion: fc.Arbitrary<Configuracion> = fc.record({
  expresion: fc.constantFrom('dos-incrementos', 'dos-recursos', 'puntos', 'casilla', 'tres-llamadas'),
  edicion: fc.constantFrom('cpp14', 'cpp17'),
});

/** Una historia entera, eligiendo en cada paso con el número que toque. */
function hacer(donde: Configuracion, elecciones: readonly number[]): readonly Estado[] {
  const historia = [motor.iniciar(donde)];
  for (const cual of elecciones) {
    const estado = historia.at(-1);
    const pueden = estado === undefined ? [] : disponibles(estado);
    const elegida = pueden[cual % Math.max(1, pueden.length)];
    if (estado === undefined || elegida === undefined) break;
    historia.push(evaluar(estado, elegida).estado);
  }
  return historia;
}

const elecciones = fc.array(fc.nat(11), { minLength: 6, maxLength: 6 });

test.prop([configuracion, elecciones])(
  'se elija lo que se elija, sale una de las respuestas anunciadas, y cada elección solo quita',
  (donde, elegidas) => {
    const historia = hacer(donde, elegidas);
    const salida = salidaDe(historia.at(-1) ?? motor.iniciar(donde));
    expect(resultadosDe(donde).map(({ salida: una }) => una)).toContain(salida);
    for (const [paso, estado] of historia.entries()) {
      const antes = historia[paso - 1];
      if (antes === undefined) continue;
      const [habia, quedan] = [antes, estado].map((uno) =>
        resultadosDesde(uno).map(({ salida: una }) => una),
      );
      expect(habia).toEqual(expect.arrayContaining([...(quedan ?? [])]));
    }
  },
);

test.prop([configuracion])('C++17 no permite nada que C++14 no permitiera', ({ expresion }) => {
  const [vieja, nueva] = (['cpp14', 'cpp17'] as const).map((edicion) =>
    resultadosDe({ expresion, edicion }).map(({ salida }) => salida),
  );
  expect(vieja).toEqual(expect.arrayContaining([...(nueva ?? [])]));
});
