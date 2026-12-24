import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { sinSalir } from '#dominio/instrumentos/ins-omision-coordinada/estado.ts';
import type { Cliente, Estado } from '#dominio/instrumentos/ins-omision-coordinada/estado.ts';
import { motor } from '#dominio/instrumentos/ins-omision-coordinada/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-omision-coordinada/motor.ts';
import { cuandoPara, huecoDe, huecosDe, huecosVacios, partir, renglonesDe } from './renglones.ts';

const CLIENTES: readonly Cliente[] = ['espera', 'a-su-hora', 'corrige'];

const pruebas = fc.record({
  cliente: fc.constantFrom(...CLIENTES),
  cada: fc.integer({ min: 1, max: 30 }),
  servicio: fc.integer({ min: 1, max: 40 }),
  parada: fc.integer({ min: 0, max: 250 }),
  dura: fc.constant(300),
});

/** Lo que hace el lector: seguir o parar el servidor. */
const acciones = fc.array(
  fc.oneof({ weight: 6, arbitrary: fc.constant('seguir') }, { weight: 1, arbitrary: fc.constant('parar') }),
  { maxLength: 60 },
);

const vivir = (configuracion: Configuracion, pasos: readonly ('seguir' | 'parar')[]) =>
  pasos.reduce((estado, tipo) => motor.reducir(estado, { tipo }).estado, motor.iniciar(configuracion));

describe('los huecos', () => {
  test.prop([pruebas, acciones])('se quedan vacíos tantos como peticiones no han salido', (prueba, pasos) => {
    const estado = vivir(prueba, pasos);
    expect(huecosVacios(estado)).toHaveLength(sinSalir(estado));
  });

  test.prop([pruebas, acciones])(
    'cada petición tiene el suyo, y ninguna se sale de la prueba',
    (prueba, pasos) => {
      const { peticiones } = vivir(prueba, pasos);
      const suyos = peticiones.map(({ desde }) => huecoDe(desde, prueba));
      expect(new Set(suyos).size).toBe(suyos.length);
      for (const hueco of suyos) expect(hueco).toBeLessThan(huecosDe(prueba));
    },
  );
});

it('se dicen todas las veces que se ha parado', () => {
  const con = (paradas: Estado['paradas']) =>
    cuandoPara({
      configuracion: { cliente: 'espera', cada: 10, servicio: 2, parada: 0, dura: 300 },
      paradas,
      peticiones: [],
    });
  expect(con([])).toBe('sin parar');
  expect(con([{ desde: 100, hasta: 180 }])).toBe('parado 100-180');
  expect(
    con([
      { desde: 10, hasta: 60 },
      { desde: 60, hasta: 110 },
      { desde: 290, hasta: 340 },
    ]),
  ).toBe('parado 10-60, 60-110 y 290-340');
});

describe('partir un rato por renglones', () => {
  const prueba: Configuracion = { cliente: 'espera', cada: 10, servicio: 2, parada: 80, dura: 300 };
  /** Los trozos, en milisegundos contados desde que empieza su renglón. */
  const partido = (desde: number, hasta: number, huecos: number) =>
    partir({ desde, hasta }, prueba, huecos).map((trozo) => ({
      renglon: trozo.renglon,
      desde: Math.round(trozo.desde * huecos * prueba.cada),
      hasta: Math.round(trozo.hasta * huecos * prueba.cada),
    }));

  it('la parada del capítulo cabe en el segundo', () => {
    expect(partido(100, 180, 10)).toEqual([{ renglon: 1, desde: 0, hasta: 80 }]);
  });

  it('con la mitad de huecos en cada uno, la parada del capítulo coge dos', () => {
    expect(renglonesDe(prueba, 5)).toBe(6);
    expect(partido(100, 180, 5)).toEqual([
      { renglon: 2, desde: 0, hasta: 50 },
      { renglon: 3, desde: 0, hasta: 30 },
    ]);
  });

  it('una que empieza al final de uno sigue en el siguiente', () => {
    expect(partido(80, 130, 10)).toEqual([
      { renglon: 0, desde: 80, hasta: 100 },
      { renglon: 1, desde: 0, hasta: 30 },
    ]);
  });

  it('lo que pasa cuando la prueba ha acabado no se dibuja', () => {
    expect(partido(290, 340, 10)).toEqual([{ renglon: 2, desde: 90, hasta: 100 }]);
    expect(partido(300, 312, 10)).toEqual([]);
  });
});
