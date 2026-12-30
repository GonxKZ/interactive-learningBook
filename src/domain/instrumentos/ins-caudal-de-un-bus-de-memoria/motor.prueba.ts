import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelBus } from './instrumento.ts';
import { caudalDe, MEMORIAS, parecidaA, porCable } from './memorias.ts';
import { llegados, motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function hastaElFinal(configuracion: Configuracion): { estado: Estado; dicho: readonly string[] } {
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

describe('las memorias de la tabla', () => {
  it.each([
    ['portatil', '16'],
    ['rtx4090', '21'],
    ['rtx5090', '28'],
    ['v100', '1.8'],
    ['a100', '2.4'],
    ['mi300x', '5.2'],
  ] as const)('por un cable de %s pasa lo que dice su fila', (cual, dice) => {
    expect(Number(porCable(MEMORIAS[cual]).toPrecision(2))).toBe(Number(dice));
  });

  it('multiplicando se vuelve a lo que publican', () => {
    for (const una of Object.values(MEMORIAS))
      expect(caudalDe(una.cables, porCable(una))).toBeCloseTo(una.gigabytes, 9);
  });

  it('encuentra la que más se parece, contando en veces', () => {
    expect(parecidaA(300).nombre).toBe('RTX 4070 de portátil');
    expect(parecidaA(945).nombre).toBe('V100');
    expect(parecidaA(20_000).nombre).toBe('MI300X');
  });
});

describe('ocho nanosegundos', () => {
  const corre = (cual: keyof typeof MEMORIAS): Configuracion => ({
    modo: 'corre',
    cables: MEMORIAS[cual].cables,
    bits: porCable(MEMORIAS[cual]),
  });

  it('en cada uno llegan tantos bytes como gigabytes por segundo', () => {
    const { estado, dicho } = hastaElFinal(corre('rtx4090'));
    expect(llegados(estado)).toBeCloseTo(8 * 1008, 6);
    expect(valorDe(estado, 'llegado')).toBe('8064 bytes');
    expect(dicho).toHaveLength(8);
    expect(dicho[0]).toBe('En un nanosegundo pasan 21 bits por cada cable, y entre todos traen 1008 bytes.');
    expect(dicho[1]).toBe('Pasan otros 21 por cada cable. Ya son 2016 bytes.');
  });

  it('por un cable de la ancha pasa doce veces menos, y entre todos casi lo mismo', () => {
    const [estrecha, ancha] = [hastaElFinal(corre('rtx4090')).estado, hastaElFinal(corre('v100')).estado];
    expect(valorDe(estrecha, 'bus')).toBe('384, con 168 bits cada uno');
    expect(valorDe(ancha, 'bus')).toBe('4096, con 14,1 bits cada uno');
    expect(llegados(estrecha) / llegados(ancha)).toBeCloseTo(1.12, 2);
  });
});

describe('poner el doble de cables', () => {
  it('se para en cuanto pasa de la MI300X', () => {
    const { estado, dicho } = hastaElFinal({ modo: 'dobla', cables: 128, bits: 16 });
    expect(estado.cables).toBe(4096);
    expect(dicho).toHaveLength(5);
    expect(dicho[0]).toBe('Con 256 cables igual de rápidos son 512 GB/s.');
    expect(dicho.at(-1)).toBe(
      'Con 4096 cables igual de rápidos son 8192 GB/s. Ya pasa de los 5300 de la MI300X.',
    );
    expect(valorDe(estado, 'meta')).toBe('5300 GB/s, pasados');
  });
});

probarMesa(mesaDelBus);
