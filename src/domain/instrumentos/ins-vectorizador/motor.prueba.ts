import { describe, expect, it } from 'vitest';
import { mesaDelVectorizador } from './instrumento.ts';
import { ANCHOS, equivocados, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function tras(configuracion: Configuracion, pasos = Infinity): { estado: Estado; textos: string[] } {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let dados = 0; dados < pasos; dados += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, textos };
}
const TRES: Configuracion = { distancia: 3, carriles: 4, cuantos: 15 };

describe('el bucle de tres atrás', () => {
  it('deja lo que escribe el programa del capítulo, de uno en uno y de cuatro en cuatro', () => {
    // La salida de `simd/distancias`.
    const { estado } = tras(TRES);
    expect(estado.bien.join(' ')).toBe('0 0 0 1 1 1 2 2 2 3 3 3 4 4 4');
    expect(estado.valores.join(' ')).toBe('0 0 0 1 1 1 1 2 2 2 1 3 3 2 1');
    expect(tras({ ...TRES, carriles: 1 }).estado.valores).toEqual(estado.bien);
  });

  it('con dos carriles sale bien, y con cuatro falla el último', () => {
    expect(equivocados(tras({ ...TRES, carriles: 2 }).estado)).toEqual([]);
    const { estado } = tras(TRES, 1);
    expect(estado.registro.map(({ de, pronto }) => [de, pronto])).toEqual([
      [0, false],
      [1, false],
      [2, false],
      [3, true],
    ]);
    expect(motor.examinar(estado, 'registro/3')?.explicacion).toContain(
      'antes de que lo escriba el carril 0',
    );
  });

  it('se cuenta con frases que se entienden solas', () => {
    expect(tras(TRES).textos.slice(0, 4)).toEqual([
      'Lee los sitios del 0 al 3. El 3 lo escribe esta misma vuelta, y aún tiene lo de antes.',
      'Suma 1 y escribe los sitios del 3 al 6. El 6 queda mal.',
      'Lee los sitios del 4 al 7. El 7 lo escribe esta misma vuelta, y aún tiene lo de antes.',
      'Suma 1 y escribe los sitios del 7 al 10. El 9 y el 10 quedan mal.',
    ]);
    expect(tras({ ...TRES, carriles: 2 }).textos.slice(0, 2)).toEqual([
      'Lee los sitios 0 y 1.',
      'Suma 1 y escribe los sitios 3 y 4.',
    ]);
    const { textos } = tras({ distancia: 1, carriles: 4, cuantos: 9 });
    expect(textos[0]).toBe(
      'Lee los sitios del 0 al 3. El 1, el 2 y el 3 los escribe esta misma vuelta, y aún tienen lo de antes.',
    );
    expect(textos[3]).toBe('Suma 1 y escribe los sitios del 5 al 8. Todos quedan mal.');
  });
});

it('con cada distancia, los carriles que caben son los que dice la regla', () => {
  for (let distancia = -8; distancia <= 8; distancia += 1)
    for (const carriles of ANCHOS) {
      const { estado } = tras({ distancia, carriles, cuantos: 40 });
      expect(equivocados(estado).length === 0).toBe(distancia <= 0 || carriles <= distancia);
    }
});

it('los que no llenan el registro van de uno en uno', () => {
  const { estado, textos } = tras({ distancia: 5, carriles: 4, cuantos: 24 });
  expect(textos.slice(-2)).toEqual(['Lee el sitio 18.', 'Suma 1 y escribe el sitio 23.']);
  expect(motor.siguiente(estado)).toBeNull();
  const enLaCola = tras({ distancia: 5, carriles: 4, cuantos: 24 }, 9).estado;
  expect([enLaCola.i, enLaCola.registro.length]).toEqual([21, 1]);
  expect(motor.examinar(enLaCola, 'registro/2')?.explicacion).toContain('van de uno en uno');
});

it('una pieza que no está no se puede mirar, y al acabar no queda nada', () => {
  const { estado } = tras(TRES);
  for (const id of ['array/15', 'array/x', 'registro/4', 'otra', 'array/01'])
    expect(motor.examinar(estado, id)).toBeNull();
  expect(motor.examinar(estado, 'bucle')?.valor).toBe('ha acabado');
  expect(motor.reducir(estado, { tipo: 'lee' }).estado).toBe(estado);
  expect(motor.reducir(estado, { tipo: 'escribe' }).sucesos[0]?.tipo).toBe('nada');
});

it('todas las escenas acaban dentro de su horizonte', () => {
  for (const { configuracion, comparar, horizonte } of mesaDelVectorizador.escenarios)
    for (const una of [configuracion, comparar?.configuracion ?? configuracion])
      expect(motor.siguiente(tras(una, horizonte).estado)).toBeNull();
});
