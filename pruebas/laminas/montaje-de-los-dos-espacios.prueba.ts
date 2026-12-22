import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-dos-espacios-una-memoria/lamina.ts';
import { DESPUES_DE_ESCRIBIR, dosEspacios } from '#contenido/laminas/lam-dos-espacios-una-memoria/montaje.ts';

const TURNOS = ['padre', 'hijo'] as const;
const PASOS = [0, 1, 2, 3] as const;

const estados = TURNOS.flatMap((turno) =>
  [true, false].flatMap((copiada) => PASOS.map((paso) => ({ turno, copiada, paso }))),
);

describe('el montaje de los dos espacios', () => {
  // Recién hecha la copia del proceso, los dos usan el mismo marco y el del hijo todavía no existe.
  it.each(estados)('dibuja todas las piezas y ninguna otra: %o', (estado) => {
    const { solidos } = dosEspacios(estado);
    const dibujadas = new Set(solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
    const descritas = new Set(lamina.piezas.map(({ id }) => id));
    expect([...descritas].filter((id) => !dibujadas.has(id))).toEqual(
      estado.copiada ? [] : ['ram/marco-x-hijo'],
    );
    expect([...dibujadas].filter((id) => !descritas.has(id))).toEqual([]);
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('lo que no cambia es el mismo objeto, y así el motor no lo toca', () => {
    const antes = dosEspacios(DESPUES_DE_ESCRIBIR).solidos;
    const despues = dosEspacios({ ...DESPUES_DE_ESCRIBIR, paso: 1 }).solidos;
    expect(despues.filter((solido) => antes.includes(solido)).length).toBeGreaterThan(20);
  });
});
