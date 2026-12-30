import { describe, expect, it } from 'vitest';
import { PROGRAMAS } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/programas.ts';
import type { IdPrograma } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/programas.ts';
import { funcionesDe } from './codigo.ts';
import type { Funcion, Parte } from './codigo.ts';

const CUALES = ['suma', 'suma-y-sigue', 'par-o-impar'] as const satisfies readonly IdPrograma[];

const escrito = ({ renglones }: Funcion): string =>
  renglones
    .map((trozos) => trozos.map(({ texto }) => texto).join(''))
    .join(' ')
    .replaceAll(/\s+/gu, ' ');

const suyo = ({ renglones }: Funcion, cual: Parte): string =>
  renglones
    .flat()
    .filter(({ parte }) => parte === cual)
    .map(({ texto }) => texto)
    .join(' ');

describe('el programa que se dibuja', () => {
  it.each(CUALES)('es, palabra por palabra, el que ejecuta el motor: %s', (cual) => {
    const { funciones } = PROGRAMAS[cual];
    expect(funcionesDe(cual).map((funcion) => [funcion.nombre, escrito(funcion)])).toEqual(
      Object.entries(funciones).map(([nombre, { codigo }]) => [nombre, codigo]),
    );
  });

  it('rodea la llamada de algo solo cuando el motor deja algo pendiente', () => {
    for (const cual of CUALES)
      for (const funcion of funcionesDe(cual)) {
        const paso = PROGRAMAS[cual].funciones[funcion.nombre]?.da(5, 0);
        const pendiente = paso?.tipo === 'llama' && paso.pendiente !== null;
        expect(suyo(funcion, 'queda') !== '', funcion.nombre).toBe(pendiente);
        expect(suyo(funcion, 'llama')).toMatch(/^\(.*\)$/u);
        expect(suyo(funcion, 'acaba')).not.toBe('');
      }
  });
});
