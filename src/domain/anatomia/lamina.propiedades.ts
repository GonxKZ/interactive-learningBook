import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import type { IdLamina } from '../compartido/identificadores.ts';
import { vinculosQueLlegan } from './lamina.ts';
import type { Lamina } from './lamina.ts';
import { TIPOS_DE_RELACION } from './relacion.ts';

const IDS: readonly IdLamina[] = ['lam-a', 'lam-b', 'lam-c', 'lam-d'];
const pieza = fc.constantFrom('p0', 'p1', 'p2', 'p3', 'p4');

/** Hasta cuatro láminas con piezas cualesquiera y vínculos hacia piezas de otras, existan o no. */
const conjuntos = fc
  .array(
    fc.record({
      piezas: fc.uniqueArray(pieza, { minLength: 1, maxLength: 5 }),
      remotas: fc.array(
        fc.record({
          tipo: fc.constantFrom(...TIPOS_DE_RELACION),
          desde: pieza,
          hacia: pieza,
          enLamina: fc.constantFrom(...IDS),
        }),
        { maxLength: 8 },
      ),
    }),
    { minLength: 1, maxLength: IDS.length },
  )
  .map((crudas) =>
    crudas.map(({ piezas, remotas }, i): Lamina => ({
      id: IDS[i] ?? 'lam-a',
      titulo: 't',
      pregunta: 'p',
      omite: ['o'],
      fuentes: [{ recurso: 'r', lugar: 'l' }],
      piezas: piezas.map((id) => ({
        id,
        padre: null,
        nombre: id,
        categoria: 'ilustracion',
        queEs: 'q',
        porQue: 'p',
      })),
      relaciones: remotas.map((relacion) => ({ ...relacion, explicacion: 'e' })),
      recorridos: [],
    })),
  );

describe('leyes de los vínculos que llegan', () => {
  test.prop([conjuntos, fc.constantFrom(...IDS)])(
    'llega exactamente cada vínculo de otra lámina que apunta a una pieza que existe aquí',
    (laminas, destino) => {
      const aqui = new Set(laminas.find(({ id }) => id === destino)?.piezas.map(({ id }) => id));
      const esperados = laminas
        .filter(({ id }) => id !== destino)
        .flatMap(({ relaciones }) => relaciones)
        .filter(({ enLamina, hacia }) => enLamina === destino && aqui.has(hacia));
      const llegan = [...vinculosQueLlegan(laminas, destino).entries()];
      expect(llegan.flatMap(([, vinculos]) => vinculos)).toHaveLength(esperados.length);
      for (const [pieza, vinculos] of llegan) {
        expect(aqui.has(pieza)).toBe(true);
        for (const { relacion, otra, lamina, sentido } of vinculos) {
          expect([relacion.hacia, relacion.enLamina, otra, sentido]).toEqual([
            pieza,
            destino,
            relacion.desde,
            'llega',
          ]);
          expect(lamina).not.toBe(destino);
        }
      }
    },
  );
});
