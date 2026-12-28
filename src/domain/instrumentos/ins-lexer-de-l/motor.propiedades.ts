import { readFileSync } from 'node:fs';
import { fc } from '@fast-check/vitest';
import { expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelLexico, PEGADAS, SUELO } from './instrumento.ts';

probarAccionesDelLector(mesaDelLexico, fc.constant('paso' as const));

const { motor } = mesaDelLexico;
const cortar = (fuente: string): readonly string[] => {
  let estado = motor.iniciar({ fuente });
  while (motor.siguiente(estado) !== null) estado = motor.reducir(estado, 'paso').estado;
  return estado.fichas.map(({ lexema }) => lexema);
};

it('los dos programas son los del capítulo', () => {
  const ejemplo = (nombre: string): string => readFileSync(`ejemplos/gramaticas/de-l/${nombre}`, 'utf8');
  expect(SUELO).toBe(ejemplo('suelo.l'));
  expect(PEGADAS).toBe(ejemplo('pegadas.l').trimEnd());
});

it('la escena de `suelo` empieza en el comentario', () => {
  const [escena] = mesaDelLexico.escenarios;
  const estado = (escena?.preparacion ?? []).reduce(
    (va, accion) => motor.reducir(va, accion).estado,
    motor.iniciar({ fuente: SUELO }),
  );
  expect(estado.texto.slice(estado.cursor.indice).trimStart().startsWith('# rebota')).toBe(true);
});

it('las parejas del ejercicio cambian al quitarles el espacio, y las demás no', () => {
  const cambia = (una: string, otra: string): boolean =>
    cortar(`${una}${otra}`).join(' ') !== cortar(`${una} ${otra}`).join(' ');
  expect(cambia('-', '>')).toBe(true);
  expect(cambia('+', '+')).toBe(true);
  expect(cambia('-', '-')).toBe(false);
  expect(cambia('<', '-')).toBe(false);
});
