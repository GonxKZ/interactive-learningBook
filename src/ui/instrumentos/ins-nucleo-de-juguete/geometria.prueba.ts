import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDelNucleo } from '#dominio/instrumentos/ins-nucleo-de-juguete/instrumento.ts';
import { dentro, motor } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-nucleo-de-juguete/motor.ts';
import {
  abreviado,
  aspectoDe,
  bordeDe,
  CASILLA,
  cuentasDe,
  empiezanEn,
  eslabonesDe,
  filasDe,
  hechoDe,
  loQueCabe,
  sitioDe,
} from './geometria.ts';
import { viajes } from './viajes.ts';

function alEmpezar(escena: string, cambios: Partial<Configuracion> = {}): Estado {
  const una = mesaDelNucleo.escenarios.find(({ id }) => id === escena);
  if (una === undefined) throw new Error(`No hay ninguna escena «${escena}»`);
  return motor.iniciar({ ...una.configuracion, ...cambios });
}

function enElCiclo(estado: Estado, ciclo: number): Estado {
  let ahora = estado;
  while (ahora.ciclo < ciclo) ahora = motor.reducir(ahora, { tipo: 'ciclo' }).estado;
  return ahora;
}

describe('cómo se coloca el programa', () => {
  it('con cuatro cadenas, cada una en su fila, y sin ninguna, en dos', () => {
    expect(filasDe(alEmpezar('cuatro-cadenas'))).toBe(4);
    expect(filasDe(alEmpezar('la-ventana-justa'))).toBe(2);
    // La quinta suma sigue la cadena de la primera: en su misma fila y a su derecha.
    expect([sitioDe(0, 4), sitioDe(4, 4)]).toEqual([
      { columna: 0, fila: 0 },
      { columna: 1, fila: 0 },
    ]);
  });

  it('en la ficha cabe el registro de la cadena o, si no hay cadenas, la operación', () => {
    expect(abreviado('add rax, rsi', true)).toBe('rax');
    expect(abreviado('mov rdi, [rdi]', false)).toBe('mov');
  });
});

describe('el marco', () => {
  it('va de la más antigua sin retirar a la última que cabe', () => {
    const estado = alEmpezar('la-ventana-justa');
    expect(loQueCabe(estado)).toEqual([0, 7]);
    // Mientras la primera lectura espera, el marco no se mueve, y la segunda se queda fuera.
    expect(loQueCabe(enElCiclo(estado, 30))).toEqual([0, 7]);
    expect(loQueCabe(alEmpezar('la-ventana-justa', { ventana: 100 }))).toEqual([0, 13]);
  });

  it('no hay marco cuando se han retirado todas', () => {
    let estado = alEmpezar('cuatro-cadenas');
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado))
      estado = motor.reducir(estado, accion).estado;
    expect(loQueCabe(estado)).toBeNull();
  });

  it('hace un escalón donde el trozo empieza o acaba a mitad de una columna', () => {
    expect(bordeDe([0, 7], 4)).toBe('M0 0L100 0L200 0L200 400L100 400L0 400Z');
    expect(bordeDe([1, 9], 4)).toBe('M0 100L100 100L100 0L300 0L300 200L200 200L200 400L0 400Z');
    expect(bordeDe([1, 2], 4)).toBe('M0 100H100V300H0Z');
    // La última de una columna y la primera de la siguiente no se tocan.
    expect(bordeDe([3, 4], 4)).toBe('M0 300H100V400H0ZM100 0H200V100H100Z');
  });

  test.prop([
    fc.integer({ min: 1, max: 5 }),
    fc.integer({ min: 0, max: 20 }),
    fc.integer({ min: 0, max: 20 }),
  ])('encierra una casilla por cada sitio, ni una más', (filas, primera, cuantas) => {
    const borde = bordeDe([primera, primera + cuantas], filas);
    expect(superficieDe(borde) / CASILLA ** 2).toBeCloseTo(cuantas + 1, 6);
  });
});

/** Lo que mide por dentro un camino de rectas, con la fórmula del agrimensor. */
function superficieDe(camino: string): number {
  return camino
    .split('Z')
    .filter((trozo) => trozo !== '')
    .reduce((suma, trozo) => {
      let [x, y] = [0, 0];
      const puntos = [...trozo.matchAll(/([MLHV])([\d.]+)(?: ([\d.]+))?/gu)].map(([, orden, uno, otro]) => {
        if (orden === 'H') x = Number(uno);
        else if (orden === 'V') y = Number(uno);
        else [x, y] = [Number(uno), Number(otro)];
        return [x, y] as const;
      });
      const doble = puntos.reduce((total, [a, b], cual) => {
        const [c, d] = puntos[(cual + 1) % puntos.length] ?? [a, b];
        return total + a * d - c * b;
      }, 0);
      return suma + Math.abs(doble) / 2;
    }, 0);
}

describe('las fichas', () => {
  it('con dos unidades, las que tienen sus datos y no caben en ellas se distinguen', () => {
    const estado = enElCiclo(
      alEmpezar('cuatro-cadenas', { unidades: { suma: 2, multiplicacion: 1, lectura: 3 } }),
      2,
    );
    expect([0, 1, 2, 3, 4].map((lugar) => aspectoDe(estado, lugar))).toEqual([
      'en-marcha',
      'en-marcha',
      'sin-unidad',
      'sin-unidad',
      'espera',
    ]);
    expect(cuentasDe(estado).reduce((suma, { cuantas }) => suma + cuantas, 0)).toBe(dentro(estado).length);
    expect(empiezanEn(estado, 'suma')).toEqual([0, 1]);
  });

  it('la que tarda va llenando su raya, y la que no está en marcha no lleva nada hecho', () => {
    const estado = enElCiclo(alEmpezar('la-ventana-justa'), 21);
    // La lectura empieza en el ciclo 2 y tarda 40: en el 21 lleva veinte.
    expect(hechoDe(estado, 0)).toBeCloseTo(0.5, 6);
    expect(hechoDe(estado, 13)).toBe(0);
  });
});

describe('las cadenas', () => {
  it('cada eslabón va de la que necesita el dato a la que lo da, y dice si lo está esperando', () => {
    const [primero] = eslabonesDe(enElCiclo(alEmpezar('cuatro-cadenas'), 1));
    expect(primero).toEqual({
      de: 'instruccion/5',
      a: 'instruccion/1',
      espera: true,
      camino: 'M112 50H88',
    });
    expect(eslabonesDe(alEmpezar('la-ventana-justa'))).toEqual([]);
  });
});

describe('los viajes', () => {
  it('cada una que empieza va a la unidad que la hace', () => {
    const antes = enElCiclo(alEmpezar('cuatro-cadenas'), 1);
    const { estado, sucesos } = motor.reducir(antes, { tipo: 'ciclo' });
    expect(viajes({ sucesos, estado })).toEqual(
      [1, 2, 3, 4].map((cual) => ({
        desde: `instruccion/${cual}`,
        hacia: 'unidades/suma',
        que: String(cual),
      })),
    );
    expect(viajes({ sucesos: [{ tipo: 'nada-que-hacer' }], estado })).toEqual([]);
  });
});
