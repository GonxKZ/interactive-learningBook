import { describe, expect, test } from 'vitest';
import { reunir } from './reunir.ts';

describe('reunir', () => {
  const termino = {
    elementos: ['termino:pila'],
    conexiones: [{ desde: 'termino:pila', hacia: 'termino:memoria', motivo: 'requiere' }],
  } as const;
  const capitulo = {
    elementos: ['capitulo:ambito', 'termino:memoria'],
    conexiones: [
      { desde: 'capitulo:ambito', hacia: 'termino:pila', motivo: 'explica' },
      { desde: 'capitulo:ambito', hacia: 'termino:pila', motivo: 'explica' },
      { desde: 'capitulo:ambito', hacia: 'lamina:lam-pila', motivo: 'muestra' },
      { desde: 'pieza:lam-pila#marco', hacia: 'termino:pila', motivo: 'muestra' },
    ],
  } as const;

  test('el índice tiene todos los elementos y solo las conexiones cuyos dos extremos existen', () => {
    const { indice } = reunir([termino, capitulo]);
    expect([...indice.elementos].sort()).toEqual(['capitulo:ambito', 'termino:memoria', 'termino:pila']);
    expect(indice.llegan('termino:pila')).toEqual([
      { desde: 'capitulo:ambito', hacia: 'termino:pila', motivo: 'explica' },
    ]);
    expect(indice.salen('termino:pila')).toEqual([
      { desde: 'termino:pila', hacia: 'termino:memoria', motivo: 'requiere' },
    ]);
    expect(indice.salen('capitulo:ambito')).toHaveLength(1);
  });

  test('aparta las conexiones rotas, una vez cada una, sea cual sea el extremo que falta', () => {
    const { rotas } = reunir([termino, capitulo, capitulo]);
    expect(rotas).toEqual([
      { desde: 'capitulo:ambito', hacia: 'lamina:lam-pila', motivo: 'muestra' },
      { desde: 'pieza:lam-pila#marco', hacia: 'termino:pila', motivo: 'muestra' },
    ]);
  });
});
