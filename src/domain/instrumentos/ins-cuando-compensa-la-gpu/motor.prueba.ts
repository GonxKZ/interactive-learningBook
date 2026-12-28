import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { acabaAntes, desdeCuantas, LADOS, mudanza, operaciones, PUNTOS, tarda, una } from './cuentas.ts';
import type { Encargo } from './cuentas.ts';
import { mesaDeCompensa } from './instrumento.ts';
import { enTiempo, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const GRANDE: Encargo = { puntos: 16_777_216, veces: 6, datos: 'cpu', deprisa: 100 };

function dar(configuracion: Configuracion): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    estado = despues;
    dicho.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dicho };
}

describe('lo del capítulo', () => {
  it.each([
    [256, 0.023],
    [4096, 0.025],
    [65_536, 0.106],
    [1_048_576, 1.366],
    [16_777_216, 23.615],
  ])('una de %s puntos con sus copias tarda %s ms', (puntos, ms) => {
    expect(tarda('gpu', { ...GRANDE, puntos }, 1)).toBeCloseTo(ms, 10);
  });

  it('con cien mil millones de operaciones por segundo, la CPU acaba en lo que tarda el viaje', () => {
    expect(una('cpu', GRANDE) / mudanza('gpu', GRANDE)).toBeCloseTo(1, 2);
    expect(operaciones(GRANDE.puntos) / GRANDE.puntos).toBe(120);
  });

  it('las cinco operaciones por punto y por vuelta: con 256 puntos son unas diez mil', () => {
    expect(operaciones(256)).toBe(10_240);
    expect(operaciones(4096) / operaciones(256)).toBe(24);
  });
});

describe('cuántas hacen falta', () => {
  it.each([
    [256, null],
    [4096, null],
    [65_536, 3],
    [1_048_576, 2],
    [16_777_216, 2],
  ])('con %s puntos en la CPU, la GPU gana desde %s', (puntos, desde) => {
    expect(desdeCuantas({ ...GRANDE, puntos })).toBe(desde);
  });

  it('con los datos en la GPU gana desde la primera, y con una corta acaba perdiendo', () => {
    expect(desdeCuantas({ ...GRANDE, datos: 'gpu' })).toBe(1);
    const corta: Encargo = { ...GRANDE, puntos: 4096, datos: 'gpu' };
    expect([1, 2].map((veces) => acabaAntes(corta, veces))).toEqual(['cpu', 'cpu']);
  });
});

describe('lo que cuenta', () => {
  it('dice cuándo se cambia quién va por delante', () => {
    const { dicho, estado } = dar({ ...GRANDE, veces: 3 });
    expect(dicho).toEqual([
      'Ya está la primera. La CPU lleva 20,1 ms y la GPU, 23,6 ms. De los de la GPU, 20,1 ms son de mover los datos. Va por delante la CPU.',
      'Van 2. La CPU lleva 40,3 ms y la GPU, 27,1 ms. Se pone por delante la GPU.',
      'Van 3. La CPU lleva 60,4 ms y la GPU, 30,6 ms. Sigue por delante la GPU.',
    ]);
    expect(motor.examinar(estado, 'primero')?.valor).toBe('la GPU, por 29,8 ms');
    expect(motor.examinar(estado, 'mudanza')?.valor).toBe('20,1 ms');
  });

  it('los tiempos se escriben con su unidad', () => {
    expect([0.000_102_4, 0.011, 0.9996, 23.615, 1200].map(enTiempo)).toEqual([
      '0,102 µs',
      '11 µs',
      '1 ms',
      '23,6 ms',
      '1,2 s',
    ]);
  });
});

const encargos = fc.record({
  puntos: fc.constantFrom(...PUNTOS),
  veces: fc.integer({ min: 1, max: 40 }),
  datos: fc.constantFrom(...LADOS),
  deprisa: fc.integer({ min: 1, max: 1000 }),
});

describe('siempre', () => {
  test.prop([encargos])('los datos los mueve uno solo, y una sola vez', (encargo) => {
    for (const lado of LADOS) {
      const deMas = tarda(lado, encargo, 7) - 7 * una(lado, encargo);
      expect(deMas).toBeCloseTo(lado === encargo.datos ? 0 : mudanza(lado, encargo), 9);
    }
  });

  test.prop([encargos])(
    'si la GPU se pone por delante con los datos en la CPU, ya no la adelantan',
    (encargo) => {
      const enLaCpu = { ...encargo, datos: 'cpu' } as const;
      const desde = desdeCuantas(enLaCpu);
      for (let veces = 1; veces <= enLaCpu.veces; veces += 1)
        expect(acabaAntes(enLaCpu, veces)).toBe(desde !== null && veces >= desde ? 'gpu' : 'cpu');
    },
  );
});

probarMesa(mesaDeCompensa);
