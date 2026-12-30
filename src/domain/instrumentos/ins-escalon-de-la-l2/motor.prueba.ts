import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelEscalon } from './instrumento.ts';
import { microsegundos } from './lecturas.ts';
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

  it('cuantas más pasadas, más diferencia, sin llegar a seis veces y media', () => {
    const veces = [3, 6, 12].map(
      (pasadas) => tarda(dar(seguido(36, pasadas)).estado) / tarda(dar(seguido(32, pasadas)).estado),
    );
    expect(veces).toEqual(veces.toSorted((una, otra) => una - otra));
    const alFinal = (9 * microsegundos(false)) / (8 * microsegundos(true));
    expect(Math.max(...veces)).toBeLessThan(alFinal);
    expect(alFinal).toBeCloseTo(6.5, 1);
  });
});

describe('partirlo en dos mitades', () => {
  it('lee doce partes tres veces, y a la DRAM va una vez por cada una', () => {
    const { estado } = dar({ mib: 48, pasadas: 3, partido: true });
    expect(estado.deLaDram).toBe(12);
    expect(estado.deLaL2).toBe(24);
  });
});

describe('lo que dice cada hueco de la L2', () => {
  it('cuenta las que se han usado después, y a la última y a la primera les dice lo suyo', () => {
    const { estado } = dar(seguido(32, 1));
    const dicen = [0, 1, 5, 6, 7].map(
      (hueco) => motor.examinar(estado, `hueco-${String(hueco)}`)?.explicacion,
    );
    expect(dicen).toEqual([
      'Es la que hace más que no se usa. Si hace falta sitio, se va ella.',
      'Después se han usado otras 6.',
      'Después se han usado otras 2.',
      'Después solo se ha usado otra.',
      'Es la última que se ha usado.',
    ]);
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
