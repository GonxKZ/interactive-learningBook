import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelEscalon } from './instrumento.ts';
import { motor, tarda } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function dar(configuracion: Configuracion, pasos = Infinity): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let i = 0; i < pasos && motor.siguiente(estado) !== null; i += 1) {
    const { estado: despues, sucesos } = motor.reducir(estado, { tipo: 'seguir' });
    estado = despues;
    dicho.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dicho };
}
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;
const seguido = (mib: number, pasadas: number): Configuracion => ({ mib, pasadas, partido: false });

describe('un trozo que cabe', () => {
  it('después de la primera pasada sale entero de la L2', () => {
    const { estado, dicho } = dar(seguido(32, 3));
    expect(valorDe(estado, 'de-la-dram')).toBe('32 MiB, a 250 GB/s');
    expect(valorDe(estado, 'de-la-l2')).toBe('64 MiB, a 1439 GB/s');
    expect(dicho[0]).toBe('Empieza la primera pasada. La parte 1 no está y viene de la DRAM.');
    expect(dicho[8]).toBe('Pasada 2. La parte 1 sigue en la L2.');
  });
});

describe('un trozo que no cabe por poco', () => {
  it('cada parte echa a la que se va a pedir después', () => {
    const { estado, dicho } = dar(seguido(36, 3));
    expect(valorDe(estado, 'de-la-l2')).toBe('0 MiB, a 1439 GB/s');
    expect(dicho[8]).toBe('La parte 9 no está y viene de la DRAM. Para hacerle sitio se va la 1.');
    expect(dicho[9]).toBe('Pasada 2. La parte 1 no está y viene de la DRAM. Para hacerle sitio se va la 2.');
  });

  it('tarda dos veces y media lo que uno que cabe', () => {
    expect(tarda(dar(seguido(36, 3)).estado) / tarda(dar(seguido(32, 3)).estado)).toBeCloseTo(2.5, 1);
  });
});

describe('lo del ejercicio de las dos pasadas', () => {
  it('60 MiB dos veces son 503 microsegundos, y en tres trozos, 300', () => {
    expect(valorDe(dar(seguido(60, 2)).estado, 'tarda')).toBe('503 µs');
    const { estado, dicho } = dar({ mib: 60, pasadas: 2, partido: true });
    expect(tarda(estado)).toBeGreaterThan(293);
    expect(tarda(estado)).toBeLessThan(301);
    expect(dicho[0]).toBe('Empieza la primera pasada del trozo 1. La parte 1 no está y viene de la DRAM.');
  });
});

probarMesa(mesaDelEscalon);
