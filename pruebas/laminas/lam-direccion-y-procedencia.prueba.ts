import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-direccion-y-procedencia/lamina.ts';
import {
  REPOSO,
  PASOS,
  deQuienEsR,
  estadoDelPaso,
  expuestas,
  montaje,
  valorDe,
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
    const { solidos } = montaje(REPOSO);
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
    const luces = montaje(REPOSO).solidos.flatMap(({ pieza, luz }) => (pieza === 'byte-p' ? [luz] : []));
    expect(luces).toEqual([1 / 8, 1 / 8, 0, 0, 0, 0, 0, 0]);
  });

  it('el entero no tiene talón', () => {
    const solidos = ids({ ...REPOSO, paso: 'entero' });
    expect(solidos).toContain('tarjeta-entero');
    expect(solidos.filter((id) => /^(?:talon|cuerda)-entero/u.test(id))).toEqual([]);
    expect(ids(REPOSO)).not.toContain('tarjeta-entero');
  });
});

describe('cada paso enseña lo que cuenta', () => {
  const hay = (recorrido: string, forma: RegExp) =>
    (lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map(
      (_, paso) => ids(estadoDelPaso(recorrido, paso)).filter((id) => forma.test(id)).length,
    );

  it('pieza a pieza, los punteros son iguales hasta que sale el talón', () => {
    expect(hay('desmontar', /^numero-/u)).toEqual([0, 0, 0, 1, 2, 2, 2]);
    expect(hay('desmontar', /^talon-/u)).toEqual([0, 0, 0, 0, 0, 1, 2]);
  });

  it('cuando se nombra una pieza, ya está puesta', () => {
    const faltan = lamina.recorridos.flatMap(({ id, pasos }) =>
      pasos.flatMap(({ pieza }, paso) =>
        montaje(estadoDelPaso(id, paso)).solidos.some((solido) => solido.pieza === pieza)
          ? []
          : [`${id}, paso ${String(paso + 1)}: ${pieza}`],
      ),
    );
    expect(faltan).toEqual([]);
  });

  it('al pasar por un entero sale su sello, y el puntero que vuelve lleva los de la lista', () => {
    expect(hay('ida-y-vuelta', /^sello-/u)).toEqual([0, 1, 1, 1, 1]);
    expect(hay('ida-y-vuelta', /^talon-r-/u)).toEqual([0, 0, 0, 1, 1]);
    expect(hay('dos-duenos', /^talon-r-/u)).toEqual([0, 0, 2, 1]);
  });

  it('escribir por `r` deja un 11 en `y`, y retroceder o no poder escribir no cambia nada', () => {
    expect(valorDe('y', estadoDelPaso('dos-duenos', 2))).toBe(2);
    expect(valorDe('y', estadoDelPaso('dos-duenos', 3))).toBe(11);
    expect(valorDe('y', { paso: 'decidido', tambienQ: true, uso: 'retrocede' })).toBe(2);
    expect(valorDe('y', { paso: 'decidido', tambienQ: false, uso: 'escribe' })).toBe(2);
    expect(ESTADOS.every((estado) => valorDe('x', estado) === 1)).toBe(true);
  });

  it('un recorrido o un paso que no existen son un error', () => {
    expect(() => estadoDelPaso('otro', 0)).toThrow(RangeError);
    expect(() => estadoDelPaso('desmontar', 7)).toThrow(RangeError);
  });
});

describe('de quién es el puntero que vuelve', () => {
  it.each([
    ['memoria', true, 'escribe', [], []],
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
