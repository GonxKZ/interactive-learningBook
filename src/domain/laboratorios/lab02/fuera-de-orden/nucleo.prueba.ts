import { describe, expect, it } from 'vitest';
import { avanzar, configurar, correr, cuadro } from './_pruebas/cuadro.ts';
import { NUCLEO_PEQUENO } from './configuraciones.ts';
import { valoresRetirados } from './nucleo.ts';
import type { ConfiguracionDeNucleo, EstadoDeNucleo } from './tipos.ts';

/** El núcleo de los ejemplos de Mutlu: de una en una, una suma y un producto a la vez. */
const DE_MUTLU: Partial<ConfiguracionDeNucleo> = {
  anchura: 1,
  retiro: 1,
  puertos: [
    { nombre: 'Suma', clases: ['entera', 'bifurcacion', 'salto'] },
    { nombre: 'Producto', clases: ['multiplicacion', 'division'] },
    { nombre: 'Memoria', clases: ['carga', 'almacenamiento'] },
  ],
  latencias: { ...NUCLEO_PEQUENO.latencias, multiplicacion: 4 },
};
const DE_LA_CLASE_15B = [
  'mul x3, x1, x2',
  'add x3, x3, x1',
  'add x1, x6, x7',
  'mul x5, x6, x8',
  'add x7, x3, x5',
];
const x = (estado: EstadoDeNucleo, numero: number): number => valoresRetirados(estado, 'x')[numero] ?? 0;
const quienes = (estado: EstadoDeNucleo, como: 'retirada' | 'tirada' | 'detenida'): readonly number[] =>
  estado.salidas.filter((una) => una.como === como).map(({ id }) => id);

describe('los cuadros de los libros', () => {
  it('Mutlu, primavera de 2021, clase 15b, pág. 13: fuera de orden, 12 ciclos', () => {
    const estado = correr(DE_LA_CLASE_15B, DE_MUTLU);
    expect(cuadro(estado)).toEqual([
      'F D E E E E R W',
      '. F D - - - E R W',
      '. . F D E R - - - W',
      '. . . F D E E E E R W',
      '. . . . F D - - - E R W',
    ]);
    expect(estado.ciclo).toBe(12);
  });

  it('el mismo programa en orden tarda tres más', () => {
    const estado = correr(DE_LA_CLASE_15B, { ...DE_MUTLU, enOrden: true });
    expect(cuadro(estado)).toEqual([
      'F D E E E E R W',
      '. F D - - - E R W',
      '. . F D - - - E R W',
      '. . . F D - - - E E E E R W',
      '. . . . F D - - - - - - E R W',
    ]);
    expect(estado.ciclo).toBe(15);
    expect(estado.cuentas.adelantos).toBe(0);
  });
});

describe('el renombrado', () => {
  const DOS_VECES = ['div t0, a0, a1', 'add t1, t0, t0', 'li t0, 5', 'add t2, t0, t0'];
  const registros = [
    { banco: 'x', numero: 10, valor: 60 },
    { banco: 'x', numero: 11, valor: 2 },
  ] as const;

  it('deja que un nombre tenga dos valores a la vez', () => {
    const estado = avanzar(configurar(DOS_VECES, { registros }), 6);
    const [division, , otra] = estado.enVuelo;
    expect(division?.destino).toMatchObject({ registro: { numero: 5 }, fisico: 32, anterior: 5 });
    expect(otra?.destino).toMatchObject({ registro: { numero: 5 }, fisico: 34, anterior: 32 });
    expect(estado.fisicos.x[34]).toEqual({ valor: 5, listo: true });
    expect(estado.fisicos.x[32]?.listo).toBe(false);
    // Para el programa, `t0` aún no vale ni una cosa ni la otra.
    expect(x(estado, 5)).toBe(0);
    expect(estado.enVuelo[3]?.resultado).toBe(10);
  });

  it('sin él, quien reutiliza el nombre espera a que dejen de necesitar el valor viejo', () => {
    const con = correr(DOS_VECES, { registros });
    const sin = correr(DOS_VECES, { registros, renombrado: false });
    const final = [60, 30, 5].length === 3 ? [5, 60, 10] : [];
    expect([x(con, 5), x(con, 6), x(con, 7)]).toEqual(final);
    expect([x(sin, 5), x(sin, 6), x(sin, 7)]).toEqual(final);
    expect(sin.ciclo).toBeGreaterThan(con.ciclo);
    expect(sin.cuentas.atascos['nombre-ocupado']).toBeGreaterThan(0);
    expect(con.cuentas.atascos['nombre-ocupado']).toBe(0);
  });

  it('un registro físico se libera cuando se retira quien le quitó el nombre', () => {
    const antes = avanzar(configurar(['li t0, 1', 'li t0, 2']), 3);
    expect(antes.libres.x).not.toContain(5);
    const despues = correr(['li t0, 1', 'li t0, 2']);
    expect(despues.libres.x).toContain(5);
    expect(despues.libres.x).toContain(32);
    expect(despues.libres.x).not.toContain(33);
  });

  it('si se acaban los registros físicos, no entra nadie más', () => {
    const muchos = ['div t0, a0, a1', ...Array.from({ length: 6 }, (_, n) => `li s${String(n)}, 1`)];
    const estado = correr(muchos, { registros, fisicos: { x: 36, f: 33 } });
    expect(estado.cuentas.atascos.fisicos).toBeGreaterThan(0);
    expect(estado.parada?.causa).toBe('fin');
  });
});
