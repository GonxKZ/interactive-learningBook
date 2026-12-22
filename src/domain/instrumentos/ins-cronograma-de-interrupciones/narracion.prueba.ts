import { describe, expect, it } from 'vitest';
import { conFuentes, fuente } from './_pruebas/historias.ts';
import { iniciar } from './cronograma.ts';
import type { Suceso } from './cronograma.ts';
import { contar, deQuienHabla, describir, unidades } from './narracion.ts';

const A = { fuente: 0, nombre: 'Botón' } as const;
const B = { fuente: 1, nombre: 'Reloj' } as const;

const CASOS: readonly (readonly [Suceso, string, readonly string[]])[] = [
  [{ tipo: 'pide', quien: A, ahora: 3 }, '«Botón» pide paso.', ['controlador/fuente-0', 'controlador']],
  [
    { tipo: 'se-pierde', quien: B, ahora: 3 },
    '«Reloj» vuelve a pedir paso y la vez anterior sigue sin atender. Solo hay un bit para apuntarlo, así que las dos quedan en una.',
    ['controlador/fuente-1', 'controlador'],
  ],
  [
    { tipo: 'espera', quien: A, porque: 'cerrado' },
    'Las interrupciones están cerradas, así que se queda apuntada.',
    ['controlador/fuente-0'],
  ],
  [
    { tipo: 'espera', quien: A, porque: 'menos-urgente' },
    'No es más urgente que el manejador que corre, así que se queda apuntada.',
    ['controlador/fuente-0'],
  ],
  [
    { tipo: 'espera', quien: A, porque: 'ocupado' },
    'El procesador está a medio cambiar, así que se queda apuntada.',
    ['controlador/fuente-0'],
  ],
  [
    { tipo: 'apila', quien: A, deja: null },
    'El procesador deja a medias el programa y apila sus ocho palabras.',
    ['pila', 'procesador', 'programa'],
  ],
  [
    { tipo: 'apila', quien: A, deja: B },
    'El procesador deja a medias el manejador de «Reloj» y apila sus ocho palabras.',
    ['pila', 'procesador', 'programa'],
  ],
  [
    { tipo: 'empieza', quien: A, espera: 1, adelantaA: null, durante: 'apila' },
    'Empieza el manejador de «Botón», 1 unidad después de que lo pidiera.',
    ['procesador', 'controlador/fuente-0'],
  ],
  [
    { tipo: 'empieza', quien: A, espera: 1, adelantaA: B, durante: 'encadena' },
    'Empieza el manejador de «Botón», 1 unidad después de que lo pidiera. Se cuela por delante de «Reloj», que iba a entrar y sigue esperando.',
    ['procesador', 'controlador/fuente-0'],
  ],
  [
    { tipo: 'espera', quien: A, porque: 'otra-antes' },
    'Han pedido paso a la vez y la otra va delante, así que esta se queda apuntada.',
    ['controlador/fuente-0'],
  ],
  [
    { tipo: 'espera', quien: A, porque: 'ya-corre' },
    'Su manejador está sin terminar con la petición anterior. Esta se queda apuntada y entrará cuando acabe.',
    ['controlador/fuente-0'],
  ],
  [
    { tipo: 'empieza', quien: A, espera: 2, adelantaA: B, durante: 'apila' },
    'Empieza el manejador de «Botón», 2 unidades después de que lo pidiera. Aprovecha el apilado que se había empezado para «Reloj», que sigue esperando.',
    ['procesador', 'controlador/fuente-0'],
  ],
  [
    { tipo: 'encadena', quien: A, acaba: B },
    'Acaba el manejador de «Reloj» y «Botón» está esperando. Las ocho palabras se quedan en la pila, y el procesador pasa de uno a otro.',
    ['procesador', 'controlador/fuente-0'],
  ],
  [
    { tipo: 'desapila', acaba: B },
    'Acaba el manejador de «Reloj». El procesador saca las ocho palabras de la pila.',
    ['procesador', 'controlador/fuente-1'],
  ],
  [{ tipo: 'vuelve', a: null }, 'Sigue el programa por donde iba.', ['pila', 'procesador', 'programa']],
  [
    { tipo: 'vuelve', a: B },
    'Sigue el manejador de «Reloj» por donde iba.',
    ['pila', 'procesador', 'controlador/fuente-1'],
  ],
  [{ tipo: 'cierra' }, 'El programa cierra las interrupciones.', ['mascara', 'programa']],
  [{ tipo: 'abre' }, 'El programa vuelve a abrir las interrupciones.', ['mascara', 'programa']],
  [{ tipo: 'no-existe' }, 'Esa fuente no está conectada.', []],
  [{ tipo: 'nada-que-hacer' }, 'Nadie va a pedir nada más y el programa sigue solo.', []],
];

describe('lo que se cuenta', () => {
  it.each(CASOS)('%j', (suceso, texto, piezas) => {
    expect(contar(suceso)).toBe(texto);
    expect(deQuienHabla(suceso)).toEqual(piezas);
  });

  it('una unidad y varias', () => {
    expect([0, 1, 2].map(unidades)).toEqual(['0 unidades', '1 unidad', '2 unidades']);
  });
});

describe('lo que haría cada botón', () => {
  const estado = iniciar(conFuentes([fuente('Botón', { primera: 7 })]));
  it.each([
    [{ tipo: 'pedir', fuente: 0 } as const, '«Botón» pide paso ahora'],
    [{ tipo: 'pedir', fuente: 4 } as const, 'Pide paso una fuente que no está conectada'],
    [{ tipo: 'seguir' } as const, 'Pasa el tiempo hasta el instante 7'],
  ])('%j', (accion, texto) => {
    expect(describir(accion, estado)).toBe(texto);
  });

  it('cuando no queda nada', () => {
    expect(describir({ tipo: 'seguir' }, iniciar(conFuentes([])))).toBe('El programa sigue solo');
  });
});
