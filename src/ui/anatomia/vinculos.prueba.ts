import { createElement } from 'react';
import { describe, expect, it } from 'vitest';
import type { Anatomia } from '#dominio/anatomia/anatomia.ts';
import { componer } from '../dibujo/componer.ts';
import { Bloque, Lienzo } from '../dibujo/primitivas.tsx';
import { rotulosDeVinculos, trazarVinculos } from './vinculos.ts';

const base = { categoria: 'implementacion', queEs: 'Qué es.', porQue: 'Por qué.' } as const;

describe('trazado de vínculos por vista', () => {
  it('traza los vínculos entre piezas visibles y coloca sus verbos sin pisar obstáculos', () => {
    const { escena } = componer(
      createElement(
        Lienzo,
        { ancho: 600, alto: 220, titulo: 'Dos bloques', descripcion: 'Prueba' },
        createElement(Bloque, { pieza: 'a', x: 20, y: 40, ancho: 160, alto: 120, rotulo: 'Origen' }),
        createElement(Bloque, { pieza: 'b', x: 400, y: 40, ancho: 160, alto: 120, rotulo: 'Destino' }),
      ),
    );
    const anatomia: Anatomia = {
      piezas: [
        { ...base, id: 'a', padre: null, nombre: 'Origen' },
        { ...base, id: 'b', padre: null, nombre: 'Destino' },
      ],
      relaciones: [
        { tipo: 'alimenta', desde: 'a', hacia: 'b', explicacion: 'Envía datos.' },
        { tipo: 'apunta', desde: 'a', hacia: 'remota', enLamina: 'lam-otra', explicacion: 'En otra lámina.' },
      ],
      recorridos: [],
    };
    const { vinculos, problemas } = trazarVinculos(escena, anatomia);
    expect(problemas).toEqual([]);
    expect(vinculos).toHaveLength(1);
    const [vinculo] = vinculos;
    expect(vinculo?.vista).toBeNull();
    expect(vinculo).toMatchObject({ desde: 'a', hacia: 'b' });
    expect(vinculo?.verbo?.renglones[0]?.texto).toBe('entrega datos a');
    expect(rotulosDeVinculos(vinculos)).toHaveLength(1);
  });

  it('cuando una pieza está abierta, traza vínculos hacia fuera hasta el borde de la vista', () => {
    const { escena } = componer(
      createElement(
        Lienzo,
        { ancho: 700, alto: 300, titulo: 'Anidado', descripcion: 'Prueba' },
        createElement(
          Bloque,
          { pieza: 'caja', x: 20, y: 30, ancho: 420, alto: 220, rotulo: 'Contenedor' },
          createElement(Bloque, { pieza: 'p1', x: 20, y: 60, ancho: 140, alto: 120, rotulo: 'Parte 1' }),
          createElement(Bloque, { pieza: 'p2', x: 240, y: 60, ancho: 140, alto: 120, rotulo: 'Parte 2' }),
        ),
        createElement(Bloque, { pieza: 'fuera', x: 520, y: 30, ancho: 150, alto: 220, rotulo: 'Afuera' }),
      ),
    );
    const anatomia: Anatomia = {
      piezas: [
        { ...base, id: 'caja', padre: null, nombre: 'Contenedor' },
        { ...base, id: 'p1', padre: 'caja', nombre: 'Parte 1' },
        { ...base, id: 'p2', padre: 'caja', nombre: 'Parte 2' },
        { ...base, id: 'fuera', padre: null, nombre: 'Afuera' },
      ],
      relaciones: [
        { tipo: 'describe', desde: 'p1', hacia: 'p2', explicacion: 'Interna.' },
        { tipo: 'apunta', desde: 'p2', hacia: 'fuera', explicacion: 'Sale de la caja.' },
      ],
      recorridos: [],
    };
    const { vinculos, problemas } = trazarVinculos(escena, anatomia);
    expect(problemas).toEqual([]);
    const enVistaAbierta = vinculos.filter(({ vista }) => vista === 'caja');
    expect(enVistaAbierta).toHaveLength(2);
    const haciaFuera = enVistaAbierta.find(({ tipo }) => tipo === 'apunta');
    // El extremo sale hacia el lado derecho del contenedor (x = 20 + 420 = 440).
    expect(haciaFuera?.puntos.at(-1)?.x).toBe(440);
  });

  it('no escribe un verbo encima de otra línea de la misma pieza', () => {
    const destinos = ['b', 'c', 'd'] as const;
    const { escena } = componer(
      createElement(
        Lienzo,
        { ancho: 700, alto: 220, titulo: 'Tres destinos', descripcion: 'Prueba' },
        createElement(Bloque, { pieza: 'a', x: 20, y: 40, ancho: 160, alto: 120, rotulo: 'Origen' }),
        ...destinos.map((pieza, i) =>
          createElement(Bloque, { key: pieza, pieza, x: 520, y: 80 + 8 * i, ancho: 160, alto: 6 }),
        ),
      ),
    );
    const { vinculos } = trazarVinculos(escena, {
      piezas: ['a', ...destinos].map((id) => ({ ...base, id, padre: null, nombre: id })),
      relaciones: destinos.map((hacia) => ({
        tipo: 'alimenta',
        desde: 'a',
        hacia,
        explicacion: 'Envía datos.',
      })),
      recorridos: [],
    });
    expect(vinculos).toHaveLength(3);
    const pisadas = vinculos.flatMap(({ verbo, hacia }) =>
      vinculos
        .filter((otro) => otro.hacia !== hacia)
        .flatMap(({ puntos }) => puntos.slice(1).map((b, i) => [puntos[i] ?? b, b] as const))
        .filter(
          ([{ x, y }, b]) =>
            verbo !== null &&
            Math.min(x, b.x) < verbo.caja.x + verbo.caja.ancho &&
            Math.max(x, b.x) > verbo.caja.x &&
            Math.min(y, b.y) < verbo.caja.y + verbo.caja.alto &&
            Math.max(y, b.y) > verbo.caja.y,
        ),
    );
    expect(pisadas).toEqual([]);
  });

  it('avisa cuando no queda ningún pasillo para trazar un vínculo', () => {
    const { escena } = componer(
      createElement(
        Lienzo,
        { ancho: 420, alto: 160, titulo: 'Sin paso', descripcion: 'Prueba' },
        createElement(Bloque, { pieza: 'a', x: 10, y: 20, ancho: 120, alto: 120, rotulo: 'A' }),
        createElement(Bloque, { pieza: 'muro', x: 140, y: 0, ancho: 140, alto: 160, rotulo: 'Muro' }),
        createElement(Bloque, { pieza: 'b', x: 290, y: 20, ancho: 120, alto: 120, rotulo: 'B' }),
      ),
    );
    const anatomia: Anatomia = {
      piezas: [
        { ...base, id: 'a', padre: null, nombre: 'A' },
        { ...base, id: 'muro', padre: null, nombre: 'Muro' },
        { ...base, id: 'b', padre: null, nombre: 'B' },
      ],
      relaciones: [{ tipo: 'alimenta', desde: 'a', hacia: 'b', explicacion: 'Bloqueada por el muro.' }],
      recorridos: [],
    };
    const { problemas } = trazarVinculos(escena, anatomia);
    expect(problemas).toHaveLength(1);
    expect(problemas[0]).toMatch(/pasillo/u);
  });
});
