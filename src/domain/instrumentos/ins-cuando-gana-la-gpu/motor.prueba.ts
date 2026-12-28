import { describe, expect, it } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeQuienGana } from './instrumento.ts';
import { corteVisto, motor, numerosDe, PASOS, tiempoEscrito } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const DIEZ: Configuracion = { senos: 10, hilos: 8, viajan: true };
function dar(configuracion: Configuracion, pasos: number): { estado: Estado; dicho: readonly string[] } {
  let estado = motor.iniciar(configuracion);
  const dicho: string[] = [];
  for (let i = 0; i < pasos; i += 1) {
    const { estado: despues, sucesos } = motor.reducir(estado, { tipo: 'seguir' });
    estado = despues;
    dicho.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, dicho };
}
const valorDe = (estado: Estado, id: string): string | undefined => motor.examinar(estado, id)?.valor;

describe('cada vez más números', () => {
  it('va de uno a cien millones', () => {
    expect([1, 2, 5, PASOS].map((pasos) => numerosDe(dar(DIEZ, pasos).estado))).toEqual([1, 10, 10_000, 1e8]);
    expect(motor.siguiente(dar(DIEZ, PASOS).estado)).toBeNull();
  });

  it('con uno solo, la GPU tarda lo que cuesta llegar', () => {
    const { estado, dicho } = dar({ ...DIEZ, senos: 1 }, 1);
    expect(dicho).toEqual(['Con 1 número, la CPU tarda 0,25 ns y la GPU, 25,5 µs.']);
    expect(valorDe(estado, 'gana')).toMatch(/^la CPU, /);
  });

  it('dice cuándo la GPU adelanta a la CPU, y solo una vez', () => {
    const { estado, dicho } = dar(DIEZ, PASOS);
    expect(dicho.filter((frase) => frase.includes('ha adelantado'))).toEqual([
      expect.stringMatching(/^Con 100\u202F000 números, .* en los 75\u202F500\.$/),
    ]);
    expect(valorDe(estado, 'corte')).toBe('desde unos 75\u202F500 números');
    expect(valorDe(estado, 'gana')).toMatch(/^la GPU, /);
  });

  it('no adelanta el corte antes de llegar', () => {
    expect(corteVisto(dar(DIEZ, 5).estado)).toBeNull();
    expect(valorDe(dar(DIEZ, 5).estado, 'corte')).toBe('todavía no');
  });

  it('con un seno y los viajes, la GPU no gana nunca', () => {
    const { estado } = dar({ ...DIEZ, senos: 1 }, PASOS);
    expect(valorDe(estado, 'corte')).toBe('nunca');
    expect(motor.examinar(estado, 'corte')?.explicacion).toMatch(/pierde más\.$/);
  });
});

it.each([
  [0.25, '0,25 ns'],
  [999.7, '1 µs'],
  [25_500, '25,5 µs'],
  [47.5e6, '47,5 ms'],
  [1.234e9, '1,23 s'],
])('%s ns se escriben %s', (ns, escrito) => {
  expect(tiempoEscrito(ns)).toBe(escrito);
});

probarMesa(mesaDeQuienGana);
