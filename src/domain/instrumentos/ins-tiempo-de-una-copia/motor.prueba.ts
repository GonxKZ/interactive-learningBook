import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { laPeor, total, unaCopia } from './copias.ts';
import { mesaDeLaCopia } from './instrumento.ts';
import { enBytes, enTiempo, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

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
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('lo medido en el capítulo', () => {
  it.each([
    [4, 10],
    [4096, 11.8],
    [65_536, 17.1],
    [1_048_576, 98.2],
    [16_777_216, 1515.6],
    [268_435_456, 20_026.8],
  ])('una copia de %s bytes se queda a menos de un 20 %% de los %s microsegundos', (bytes, medido) => {
    expect(Math.abs(unaCopia({ bytes, copias: 1 }) / medido - 1)).toBeLessThan(0.2);
  });

  it('las dos partes se igualan hacia los 130 KB', () => {
    const bytes = 134_000;
    expect(unaCopia({ bytes, copias: 1 })).toBeCloseTo(20, 6);
  });
});

describe('repartir los mismos datos', () => {
  it('dieciséis copias de 4 KiB son 165 microsegundos, y una de 64, quince', () => {
    const { estado, dicho } = dar({ bytes: 65_536, copias: 16 });
    expect(valorDe(estado, 'tarda')).toBe('165 µs');
    expect(valorDe(estado, 'lleno')).toBe('3 %');
    expect(valorDe(estado, 'llegado')).toBe('64 KiB de 64 KiB');
    expect(dicho).toHaveLength(16);
    expect(dicho[0]).toBe(
      'La primera copia lleva 4 KiB y tarda 10,3 µs. De ellos, 10 µs son de dar la orden.',
    );
    expect(dicho.at(-1)).toBe('Con la copia 16 han llegado 64 KiB y han pasado 165 µs. Ya ha llegado todo.');
    expect(valorDe(dar({ bytes: 65_536, copias: 1 }).estado, 'tarda')).toBe('14,9 µs');
  });

  it('nada tarda más que en dieciséis', () => {
    for (const copias of [1, 2, 4, 8, 16])
      expect(total({ bytes: 1e6, copias })).toBeLessThanOrEqual(laPeor({ bytes: 1e6, copias }));
  });
});

it('los tamaños y los tiempos se escriben con su unidad', () => {
  expect([4, 4096, 2 ** 24].map(enBytes)).toEqual(['4 bytes', '4 KiB', '16 MiB']);
  expect([14.9, 999.7, 20_026.8].map(enTiempo)).toEqual(['14,9 µs', '1 ms', '20 ms']);
});

probarMesa(mesaDeLaCopia);
