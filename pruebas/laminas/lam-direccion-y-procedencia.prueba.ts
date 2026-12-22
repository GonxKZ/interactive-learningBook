import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-direccion-y-procedencia/lamina.ts';
import {
  INICIAL,
  PASOS,
  deQuienEsR,
  expuestas,
  montaje,
} from '#contenido/laminas/lam-direccion-y-procedencia/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-direccion-y-procedencia/montaje.ts';

const ESTADOS: readonly Estado[] = PASOS.flatMap((paso) =>
  [false, true].flatMap((tambienQ) =>
    (['escribe', 'retrocede'] as const).map((uso) => ({ paso, tambienQ, uso })),
  ),
);
const ids = (estado: Estado): readonly string[] => montaje(estado).solidos.map(({ id }) => id);

describe('el montaje de los dos punteros', () => {
  it.each(ESTADOS)('no repite sólidos y todos son piezas de la lámina: %o', (estado) => {
    const { solidos } = montaje(estado);
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
    const piezas = new Set(lamina.piezas.map(({ id }) => id));
    expect(solidos.filter(({ pieza }) => pieza === undefined || !piezas.has(pieza))).toEqual([]);
  });

  it('cada pieza se ve en algún momento', () => {
    const vistas = new Set(ESTADOS.flatMap((estado) => montaje(estado).solidos.map(({ pieza }) => pieza)));
    expect(lamina.piezas.filter(({ id }) => !vistas.has(id))).toEqual([]);
  });

  it('los hilos de las dos direcciones acaban en el mismo punto y las cuerdas no', () => {
    const { solidos } = montaje(INICIAL);
    const final = (id: string) =>
      solidos.flatMap((s) => (s.id === id && s.forma === 'hilo' ? [s.hasta] : []));
    expect(final('hilo-direccion-p')).toEqual(final('hilo-direccion-q'));
    expect(final('hilo-direccion-p')).toHaveLength(1);
    expect(final('cuerda-p-x')).not.toEqual(final('cuerda-q-y'));
  });

  it.each(ESTADOS)('al separar las piezas no se mueve nada que tenga un hilo atado: %j', (estado) => {
    const { solidos } = montaje(estado);
    const atados = solidos.filter(({ id }) => /^(?:numero|talon|valla|linde)/u.test(id));
    expect(atados.length).toBeGreaterThan(0);
    expect(atados.flatMap(({ id, aparte }) => (aparte === undefined ? [] : [id]))).toEqual([]);
  });

  it('los bytes de la dirección son los de 0x1004', () => {
    const luces = montaje(INICIAL).solidos.flatMap(({ pieza, luz }) => (pieza === 'byte-p' ? [luz] : []));
    expect(luces).toEqual([1 / 8, 1 / 8, 0, 0, 0, 0, 0, 0]);
  });

  it('el entero no tiene talón', () => {
    const solidos = ids({ ...INICIAL, paso: 'entero' });
    expect(solidos).toContain('tarjeta-entero');
    expect(solidos.filter((id) => /^(?:talon|cuerda)-entero/u.test(id))).toEqual([]);
    expect(ids(INICIAL)).not.toContain('tarjeta-entero');
  });
});

describe('de quién es el puntero que vuelve', () => {
  it.each([
    ['punteros', false, 'escribe', [], []],
    ['entero', false, 'escribe', ['x'], []],
    ['entero', true, 'escribe', ['x', 'y'], []],
    ['vuelta', false, 'escribe', ['x'], ['x']],
    ['vuelta', true, 'escribe', ['x', 'y'], ['x', 'y']],
    ['decidido', true, 'escribe', ['x', 'y'], ['y']],
    ['decidido', true, 'retrocede', ['x', 'y'], ['x']],
    ['decidido', false, 'retrocede', ['x'], ['x']],
    ['decidido', false, 'escribe', ['x'], []],
  ] as const)('%s, con q expuesto %s y %s', (paso, tambienQ, uso, lista, duenos) => {
    const estado: Estado = { paso, tambienQ, uso };
    expect(expuestas(estado)).toEqual(lista);
    expect(deQuienEsR(estado)).toEqual(duenos);
    expect(ids(estado).filter((id) => id.startsWith('talon-r-'))).toEqual(
      duenos.map((memoria) => `talon-r-${memoria}`),
    );
    expect(ids(estado).filter((id) => id.startsWith('sello-'))).toEqual(lista.map((m) => `sello-${m}`));
  });
});
