import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { casillaDe, cuantasChocan, FUNCIONES, primerResto, SUMANDOS } from './familia.ts';
import type { Pareja } from './familia.ts';
import { mesaDeLaFamilia } from './instrumento.ts';
import { APUNTADAS } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const { motor, escenarios } = mesaDeLaFamilia;

const probar = (una: number, otra: number): Accion => ({ tipo: 'probar', pareja: [una, otra] });
const clave = fc.nat(6);
probarAccionesDelLector(
  mesaDeLaFamilia,
  fc.oneof(
    { weight: 6, arbitrary: fc.tuple(clave, clave).map(([una, otra]) => probar(una, otra)) },
    fc.constantFrom(probar(-1, 3), probar(0, 7), probar(1.5, 2)),
  ),
);

const desde = (...parejas: readonly [Pareja, ...Pareja[]]): Estado => motor.iniciar({ parejas });
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);
const loQueDice = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('la familia', () => {
  it('son 42 funciones, y cada una lleva las siete claves a siete restos distintos', () => {
    expect(FUNCIONES).toHaveLength(42);
    for (const funcion of FUNCIONES) {
      expect(new Set(SUMANDOS.map((k) => primerResto(funcion, k))).size).toBe(7);
    }
  });

  it('la cuenta es la del capítulo', () => {
    // (3·4 + 6) mod 7 = 18 mod 7 = 4, y 4 mod 3 = 1.
    expect(primerResto({ a: 3, b: 6 }, 4)).toBe(4);
    expect(casillaDe({ a: 3, b: 6 }, 4)).toBe(1);
  });

  propiedad.prop([clave, clave])('dos claves distintas chocan siempre en 10', (una, otra) => {
    fc.pre(una !== otra);
    // Tres restos en la casilla 0 y dos en cada una de las otras: 3·2 + 2·1 + 2·1 parejas que comparten casilla.
    expect(cuantasChocan([una, otra])).toBe(10);
  });

  it('las que solo suman tienen parejas buenas y malas', () => {
    expect(cuantasChocan([1, 3], [1])).toBe(0);
    expect(cuantasChocan([0, 3], [1])).toBe(4);
    expect(cuantasChocan([4, 5], [1])).toBe(1);
  });
});

describe('probar otra pareja', () => {
  it('la apunta detrás de las que ya había', () => {
    const estado = tras(desde([0, 4], [1, 2]), probar(1, 2));
    expect(estado.probadas).toEqual([
      [0, 4],
      [1, 2],
    ]);
    expect(motor.siguiente(estado)).toBeNull();
  });

  it('quien prueba otra que no tocaba abandona el guion', () => {
    expect(motor.siguiente(desde([0, 4], [1, 2]))).toEqual(probar(1, 2));
    expect(motor.siguiente(tras(desde([0, 4], [1, 2], [3, 5]), probar(1, 2)))).toEqual(probar(3, 5));
    expect(motor.siguiente(tras(desde([0, 4], [1, 2]), probar(5, 6)))).toBeNull();
  });

  it('solo se guardan las últimas', () => {
    const muchas = [1, 2].flatMap((salto) =>
      Array.from({ length: 4 }, (_, lugar) => probar(lugar, lugar + salto)),
    );
    const { probadas } = tras(desde([0, 5]), ...muchas);
    expect(probadas).toHaveLength(APUNTADAS);
    expect(probadas.at(-1)).toEqual([3, 5]);
  });

  it.each([
    [probar(3, 3), 'Una clave siempre cae donde ella misma. Hacen falta dos distintas.'],
    [probar(0, 7), 'Aquí las claves van de 0 a 6.'],
    [probar(0, 4), 'Es la pareja que ya se ve.'],
    [probar(4, 0), 'Es la pareja que ya se ve.'],
  ])('lo que no se puede se dice, y no cambia nada', (accion, dice) => {
    const estado = desde([0, 4]);
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(loQueDice(estado, accion)).toBe(dice);
  });

  it('dice en cuántas chocan, y en cuántas de las que solo suman', () => {
    expect(motor.describir(probar(1, 2), desde([0, 4]))).toBe('Probar con las claves 1 y 2');
    expect(loQueDice(desde([1, 2]), probar(0, 3))).toBe(
      'Las claves 0 y 3 chocan con 10 de las 42 funciones. De las 7 que solo suman, con 4.',
    );
    expect(loQueDice(desde([0, 4]), probar(1, 3))).toContain('De las 7 que solo suman, con ninguna.');
    expect(loQueDice(desde([0, 4]), probar(4, 5))).toContain('De las 7 que solo suman, con una.');
  });
});

describe('las piezas', () => {
  const estado = desde([0, 3]);

  it('una función enseña sus cuentas', () => {
    expect(motor.examinar(estado, 'funcion-3-5')).toMatchObject({
      padre: 'fila-3',
      nombre: 'Función con a = 3 y b = 5',
      valor: 'una a la 2 y otra a la 0',
      explicacion:
        'Con la 0, (3·0 + 5) mod 7 es 5, y entre 3 sobran 2. Con la 3, (3·3 + 5) mod 7 es 0, y entre 3 sobran 0.',
    });
    expect(motor.examinar(estado, 'funcion-1-0')?.valor).toBe('las dos a la 0');
  });

  it('una fila dice en cuántas de las suyas chocan', () => {
    expect(motor.examinar(estado, 'fila-1')).toMatchObject({
      nombre: 'Las funciones con a = 1',
      valor: 'chocan en 4 de 7',
    });
    expect(motor.examinar(estado, 'fila-1')?.partes).toHaveLength(7);
    expect(motor.examinar(estado, 'fila-2')?.explicacion).toContain('Multiplican la clave por 2');
  });

  it('cada pareja probada se queda apuntada', () => {
    expect(motor.examinar(tras(estado, probar(1, 2)), 'pareja-0')).toMatchObject({
      nombre: 'Claves 0 y 3',
      valor: 'chocan en 10 de 42',
      explicacion: 'Es menos de una de cada 3. De las 7 que solo suman, chocan en 4.',
    });
    expect(motor.examinar(estado, 'pareja-1')).toBeNull();
  });

  it.each([
    'funcion-0-1',
    'funcion-7-0',
    'funcion-1-7',
    'funcion-1',
    'fila-0',
    'fila-7',
    'fila-1-1',
    'fila-01',
    'nada',
  ])('no existe «%s»', (id) => {
    expect(motor.examinar(estado, id)).toBeNull();
  });
});

it('la escena prueba cinco parejas, unas buenas y otras malas para las que solo suman', () => {
  const [{ configuracion }] = escenarios;
  expect(configuracion.parejas.map((pareja) => cuantasChocan(pareja, [1]))).toEqual([4, 0, 4, 1, 0]);
});
