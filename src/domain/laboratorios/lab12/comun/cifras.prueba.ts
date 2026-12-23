import { describe, expect, it } from 'vitest';
import { bytes, caudal, decimal, operaciones, porcentaje, tiempo } from './cifras.ts';

/** Espacio fino que no parte la línea: separa los millares y el número de su unidad. */
const FINO = ' ';

describe('decimal', () => {
  it('usa la coma y redondea a los decimales pedidos', () => {
    expect(decimal(1.254, 2)).toBe('1,25');
    expect(decimal(1.255, 1)).toBe('1,3');
    expect(decimal(3, 0)).toBe('3');
  });

  it('agrupa los millares de los números de cinco cifras o más, y no los de cuatro', () => {
    expect(decimal(4096, 0)).toBe('4096');
    expect(decimal(20362, 0)).toBe(`20${FINO}362`);
    expect(decimal(1234567.5, 1)).toBe(`1${FINO}234${FINO}567,5`);
  });

  it('escribe los negativos con el signo menos', () => {
    expect(decimal(-12.5, 1)).toBe('−12,5');
    expect(decimal(-0.01, 1)).toBe('0,0');
  });

  it('no escribe más de tres decimales', () => {
    expect(decimal(1 / 3, 3)).toBe('0,333');
    expect(() => decimal(1 / 3, 4)).toThrow('No se escriben números con 4 decimales');
  });
});

describe('tiempo', () => {
  it('elige la unidad según el tamaño', () => {
    expect(tiempo(850)).toBe(`850${FINO}ns`);
    expect(tiempo(12_500)).toBe(`12,5${FINO}µs`);
    expect(tiempo(450_000)).toBe(`450${FINO}µs`);
    expect(tiempo(1_254_000)).toBe(`1,25${FINO}ms`);
    expect(tiempo(44_020_000)).toBe(`44,0${FINO}ms`);
    expect(tiempo(250_000_000)).toBe(`250${FINO}ms`);
    expect(tiempo(1_230_000_000)).toBe(`1,23${FINO}s`);
  });

  it('dice cero sin decimales', () => {
    expect(tiempo(0)).toBe(`0${FINO}µs`);
  });
});

describe('bytes', () => {
  it('usa la unidad binaria exacta cuando cabe', () => {
    expect(bytes(256)).toBe(`256${FINO}B`);
    expect(bytes(4096)).toBe(`4${FINO}KiB`);
    expect(bytes(16 * 2 ** 20)).toBe(`16${FINO}MiB`);
    expect(bytes(2 ** 30)).toBe(`1${FINO}GiB`);
  });

  it('da decimales cuando no es un múltiplo exacto', () => {
    expect(bytes(1.5 * 2 ** 20)).toBe(`1,5${FINO}MiB`);
    expect(bytes(5_592_320)).toBe(`5,33${FINO}MiB`);
    expect(bytes(1000)).toBe(`1000${FINO}B`);
  });
});

describe('caudal', () => {
  it('pasa de bytes por nanosegundo a gigabytes por segundo', () => {
    expect(caudal(13.46)).toBe(`13,5${FINO}GB/s`);
    expect(caudal(0.5)).toBe(`0,5${FINO}GB/s`);
    expect(caudal(220.8)).toBe(`221${FINO}GB/s`);
    expect(caudal(999)).toBe(`999${FINO}GB/s`);
    expect(caudal(1000)).toBe(`1,00${FINO}TB/s`);
    expect(caudal(10_640)).toBe(`10,6${FINO}TB/s`);
  });
});

describe('operaciones', () => {
  it('pasa de operaciones por nanosegundo a miles de millones por segundo', () => {
    expect(operaciones(0)).toBe(`0${FINO}GFLOP/s`);
    expect(operaciones(31.25)).toBe(`31,3${FINO}GFLOP/s`);
    expect(operaciones(999)).toBe(`999${FINO}GFLOP/s`);
    expect(operaciones(1000)).toBe(`1,00${FINO}TFLOP/s`);
    expect(operaciones(20_640)).toBe(`20,6${FINO}TFLOP/s`);
  });
});

describe('porcentaje', () => {
  it('redondea a la unidad y deja el espacio fino antes del signo', () => {
    expect(porcentaje(0.168)).toBe(`17${FINO}%`);
    expect(porcentaje(1)).toBe(`100${FINO}%`);
    expect(porcentaje(0.004)).toBe(`0${FINO}%`);
  });
});
