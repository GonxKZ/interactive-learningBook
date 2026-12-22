/** Lo que lee en su sitio quien abre un capítulo cuyas figuras todavía no están dibujadas. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../pruebas/editorial/banco.ts';
import { libroDePrueba } from '../../../pruebas/editorial/libro.ts';
import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const canal: FichaDeMesa = {
  id: 'lab02/canal',
  titulo: 'El canal compartido',
  resumen: 'Una mesa inventada.',
  representa: ['nada'],
  omite: ['nada'],
  fuentes: [{ recurso: 'inventado', lugar: 'p. 1' }],
};
const libro = {
  ...libroDePrueba,
  contenido: {
    ...libroDePrueba.contenido,
    mesas: new Map([[canal.id, canal]]),
    incrustados: new Map([
      ['rayosx:prueba/eco', 'El eco, con `-O2`'],
      ['ejemplo:ambito-y-vida/eco', 'Un eco'],
    ] as const),
  },
};

async function leer(componente: string, props: Record<string, unknown>, conLibro = true): Promise<string> {
  const locals = {};
  if (conLibro) await banco.abrirAlcance(locals, '/libro/ambito-y-vida/', { libro });
  const html = await banco.dibujar(`/src/ui/${componente}.astro`, { locals, props });
  expect(html).toContain('data-en-obras');
  return html
    .replace(/<style\b.*?<\/style>/gsu, '')
    .replace(/<[^>]*>/gu, '')
    .trim();
}

describe('una figura sin dibujar', () => {
  it.each([
    ['evidencia/RayosX', { id: 'prueba/eco' }, 'el programa por dentro: «El eco, con -O2».'],
    ['evidencia/Ejecucion', { id: 'ambito-y-vida/eco' }, 'el programa paso a paso: «Un eco».'],
    [
      'laboratorio/Laboratorio',
      { id: 'lab02', escena: 'canal/libre' },
      'un laboratorio: «El canal compartido».',
    ],
  ])('%s dice su título si sus datos ya están escritos', async (componente, props, esperado) => {
    expect(await leer(componente, props)).toBe(`Aquí irá ${esperado}`);
  });

  it.each([
    [
      'laboratorio/Laboratorio',
      { id: 'lab02', escena: 'otra/libre' },
      'un laboratorio. Todavía se está construyendo.',
    ],
    ['laboratorio/Laboratorio', { id: 'lab02' }, 'un laboratorio. Todavía se está construyendo.'],
    ['laboratorio/Instrumento', { id: 'ins-turno' }, 'un simulador. Todavía se está construyendo.'],
    ['editorial/Mito', { n: 6 }, 'un mito. Todavía se está dibujando.'],
    [
      'editorial/Bytes',
      { valor: 6.5, tipo: 'float32' },
      'el valor 6,5 bit a bit. Todavía se está dibujando.',
    ],
    [
      'editorial/Bytes',
      { valor: 'hola', tipo: 'utf8' },
      'el valor «hola» bit a bit. Todavía se está dibujando.',
    ],
  ])(
    '%s sin título dice qué clase de figura será, sin su identificador',
    async (componente, props, esperado) => {
      expect(await leer(componente, props)).toBe(`Aquí irá ${esperado}`);
    },
  );

  it('fuera de un capítulo también avisa', async () => {
    expect(await leer('evidencia/RayosX', { id: 'prueba/eco' }, false)).toBe(
      'Aquí irá el programa por dentro. Todavía se está preparando.',
    );
  });
});
