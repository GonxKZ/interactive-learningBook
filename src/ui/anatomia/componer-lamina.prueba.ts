import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { Bloque, Lienzo } from '../dibujo/primitivas.tsx';
import { componerLamina } from './componer-lamina.ts';

const base = { categoria: 'implementacion', queEs: 'Qué es.', porQue: 'Por qué.' } as const;

function laminaMinima(id: `lam-${string}`, destinoAjeno?: `lam-${string}`): Lamina {
  return {
    id,
    titulo: 'Lámina de prueba',
    pregunta: '¿Cómo encajan las dos piezas?',
    omite: ['Solo es una prueba.'],
    fuentes: [{ recurso: 'amd-2023-sog-zen4-57647', lugar: '§1' }],
    piezas: [
      { ...base, id: 'a', padre: null, nombre: 'Pieza A' },
      { ...base, id: 'b', padre: null, nombre: 'Pieza B' },
    ],
    relaciones: [
      { tipo: 'alimenta', desde: 'a', hacia: 'b', explicacion: 'A entrega datos a B.' },
      ...(destinoAjeno === undefined
        ? []
        : [
            {
              tipo: 'apunta' as const,
              desde: 'b',
              hacia: 'a',
              enLamina: destinoAjeno,
              explicacion: 'Entra.',
            },
          ]),
    ],
    recorridos: [
      {
        id: 'flujo',
        titulo: 'De A a B',
        pasos: [
          { pieza: 'a', texto: 'Empieza en A.' },
          { pieza: 'b', texto: 'Llega a B.' },
        ],
      },
    ],
  };
}

describe('componer una lámina', () => {
  it('numera las piezas, recoge los vínculos entrantes de otras láminas y pasa sin problemas', () => {
    const destino = laminaMinima('lam-destino');
    const origen = laminaMinima('lam-origen', 'lam-destino');
    const dibujo = createElement(
      Lienzo,
      { ancho: 560, alto: 200, titulo: 'Dos piezas', descripcion: 'A y B' },
      createElement(Bloque, { pieza: 'a', x: 20, y: 40, ancho: 160, alto: 100, rotulo: 'Pieza A' }),
      createElement(Bloque, { pieza: 'b', x: 360, y: 40, ancho: 160, alto: 100, rotulo: 'Pieza B' }),
    );
    const { compuesta, problemas } = componerLamina(destino, dibujo, [destino, origen]);
    expect(problemas).toEqual([]);
    expect(compuesta.numeros.get('a')).toBe(1);
    expect(compuesta.numeros.get('b')).toBe(2);
    expect(compuesta.entrantes.get('a')).toHaveLength(1);
    expect(compuesta.entrantes.get('a')?.[0]?.lamina).toBe('lam-origen');
  });

  it('señala cuando falta dibujar una pieza declarada', () => {
    const lamina = laminaMinima('lam-incompleta');
    const dibujo = createElement(
      Lienzo,
      { ancho: 560, alto: 200, titulo: 'Falta B', descripcion: 'Solo A' },
      createElement(Bloque, { pieza: 'a', x: 20, y: 40, ancho: 160, alto: 100, rotulo: 'Pieza A' }),
    );
    const { problemas } = componerLamina(lamina, dibujo, [lamina]);
    expect(problemas.some((mensaje) => mensaje.includes('b'))).toBe(true);
  });

  it('sin dibujo comprueba los datos y no inventa una estampa', () => {
    const lamina = laminaMinima('lam-sin-dibujo');
    expect(componerLamina(lamina, null, [lamina])).toMatchObject({
      compuesta: { estampa: null },
      problemas: [],
    });
    const rota = { ...lamina, recorridos: [] };
    expect(componerLamina(rota, null, [rota]).problemas).toEqual(['No cuenta ningún recorrido']);
  });
});
