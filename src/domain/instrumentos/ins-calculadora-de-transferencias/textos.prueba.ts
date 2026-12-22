import { describe, expect, it } from 'vitest';
import { iniciar, reducir } from './motor.ts';
import { ancho, describir, narrar, nombreDelEnlace, tamano, tiempo } from './textos.ts';
import type { Accion, Configuracion, Estado } from './tipos.ts';

const BASE: Configuracion = {
  total: 3900,
  lote: 1300,
  enlace: { generacion: 4, carriles: 8 },
  arranque: 100,
  calculo: 10,
  solapar: true,
};

const desde = (configuracion: Configuracion, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => reducir(estado, accion).estado, iniciar(configuracion));

const tras = (...acciones: readonly Accion[]): Estado => desde(BASE, ...acciones);

const texto = (suceso: Parameters<typeof narrar>[0]): string => narrar(suceso).texto;

describe('los números', () => {
  it('escribe los tamaños en potencias de 1024, con los decimales que hagan falta', () => {
    expect([1, 700, 1024, 1300, 1536, 4096, 2 ** 20, 12.34 * 2 ** 20, 2 ** 30].map(tamano)).toEqual([
      '1 byte',
      '700 bytes',
      '1 KiB',
      '1,27 KiB',
      '1,5 KiB',
      '4 KiB',
      '1 MiB',
      '12,3 MiB',
      '1 GiB',
    ]);
  });

  it('un byte menos que un mebibyte no son «1024 KiB»', () => {
    expect([2 ** 20 - 1, 2 ** 30 - 1, 1023 * 1024, 1023].map(tamano)).toEqual([
      '1 MiB',
      '1 GiB',
      '1023 KiB',
      '1023 bytes',
    ]);
  });

  it('a partir de mil gibibytes sigue en gibibytes', () => {
    expect([2 ** 40, 2 ** 41].map(tamano)).toEqual(['1024 GiB', '2048 GiB']);
  });

  it('escribe cada tiempo en la unidad en la que se lee mejor', () => {
    expect(
      [0, 183, 999, 1000, 9161, 14_160, 999_949, 999_950, 1_211_809, 999_949_999, 1_090_000_000].map(tiempo),
    ).toEqual([
      '0 ns',
      '183 ns',
      '999 ns',
      '1 µs',
      '9,16 µs',
      '14,2 µs',
      '999,9 µs',
      '1 ms',
      '1,21 ms',
      '999,9 ms',
      '1,09 s',
    ]);
  });

  it('da el ancho de banda con dos decimales como mucho', () => {
    expect([0.984_375, 4, 15.75, 31.507_692].map(ancho)).toEqual([
      '0,98 GB/s',
      '4 GB/s',
      '15,75 GB/s',
      '31,51 GB/s',
    ]);
  });

  it('nombra el enlace por su generación y sus carriles', () => {
    expect(nombreDelEnlace({ generacion: 4, carriles: 16 })).toBe('PCIe 4.0 de 16 carriles');
    expect(nombreDelEnlace({ generacion: 3, carriles: 1 })).toBe('PCIe 3.0 de 1 carril');
  });
});

describe('qué va a hacer cada acción', () => {
  const llegado = tras({ tipo: 'copiar' }, { tipo: 'esperar' });
  const enMarcha = tras({ tipo: 'copiar' }, { tipo: 'esperar' }, { tipo: 'copiar' }, { tipo: 'calcular' });

  it.each<[Accion, Estado, string]>([
    [{ tipo: 'copiar' }, tras(), 'Manda el lote 1'],
    [{ tipo: 'copiar' }, llegado, 'Manda el lote 2'],
    [{ tipo: 'copiar' }, iniciar({ ...BASE, lote: 3900 }), 'Lo manda todo'],
    [{ tipo: 'calcular' }, llegado, 'Calcula con el lote 1'],
    [{ tipo: 'esperar' }, tras(), 'Espera'],
    [{ tipo: 'esperar' }, tras({ tipo: 'copiar' }), 'Espera a que llegue el lote 1'],
    [{ tipo: 'esperar' }, enMarcha, 'Espera a que acabe el cálculo con el lote 1'],
  ])('%o', (accion, estado, esperado) => {
    expect(describir(accion, estado)).toBe(esperado);
  });

  it('si las dos cosas acaban a la vez, espera a lo que llega', () => {
    const estado = desde(
      { ...BASE, arranque: 47 },
      { tipo: 'copiar' },
      { tipo: 'esperar' },
      { tipo: 'copiar' },
      { tipo: 'calcular' },
    );
    expect(describir({ tipo: 'esperar' }, estado)).toBe('Espera a que llegue el lote 2');
  });
});

describe('qué ha pasado', () => {
  it('un envío dice en qué se le va el tiempo', () => {
    expect(texto({ tipo: 'sale', lote: 3, bytes: 4096, arranque: 10_000, viaje: 260 })).toBe(
      'Sale el lote 3, de 4 KiB. Ponerlo en marcha cuesta 10 µs, y el viaje, 260 ns. Se va más en empezar que en el cable.',
    );
    expect(texto({ tipo: 'sale', lote: 1, bytes: 2 ** 21, arranque: 10_000, viaje: 133_120 })).toBe(
      'Sale el lote 1, de 2 MiB. Ponerlo en marcha cuesta 10 µs, y el viaje, 133,1 µs.',
    );
  });

  it('al llegar un lote dice cuántos quedan', () => {
    expect([0, 1, 6].map((quedan) => texto({ tipo: 'llega', lote: 2, quedan }))).toEqual([
      'Llega el lote 2, que era el último.',
      'Llega el lote 2. Queda uno por mandar.',
      'Llega el lote 2. Quedan 6 por mandar.',
    ]);
  });

  it('cuenta el cálculo y el búfer que deja libre', () => {
    expect(texto({ tipo: 'empieza-el-calculo', lote: 1, dura: 130 })).toBe(
      'La tarjeta se pone con el lote 1. Tardará 130 ns.',
    );
    expect(narrar({ tipo: 'calculado', lote: 4, bufer: 2 })).toEqual({
      texto: 'Acaba el cálculo con el lote 4, y el búfer 2 queda libre.',
      piezas: ['calculo', 'bufer-2', 'lote-4'],
    });
  });

  it('explica cada cosa que no se puede hacer', () => {
    const motivos = [
      'cable-ocupado',
      'no-quedan-lotes',
      'sin-bufer',
      'tarjeta-ocupada',
      'no-ha-llegado',
      'solo-llevar',
      'nada-en-marcha',
    ] as const;
    const textos = motivos.map((motivo) => texto({ tipo: 'no-procede', motivo }));
    expect(new Set(textos).size).toBe(motivos.length);
    for (const cada of textos) expect(cada).toMatch(/^[A-ZÁÉÍÓÚÑ].+\.$/u);
  });
});
