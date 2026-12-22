import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-fila-de-bytes/lamina.ts';
import {
  cabeElMarco,
  casillas,
  COSAS,
  estadoDelPaso,
  leer,
  montaje,
  PASOS,
  PRIMERA,
  REPOSO,
  rotuloDeLaLectura,
} from '#contenido/laminas/lam-fila-de-bytes/montaje.ts';
import type { EstadoDeLaFila, Orden } from '#contenido/laminas/lam-fila-de-bytes/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

const conOrden = (orden: Orden): EstadoDeLaFila => ({ ...REPOSO, orden });

/** Los bytes que hay de una dirección en adelante, en hexadecimal. */
const volcar = (orden: Orden, desde: number, cuantos: number): string => {
  const porDireccion = new Map(casillas(orden).map(({ direccion, valor }) => [direccion, valor]));
  return Array.from({ length: cuantos }, (_, i) =>
    (porDireccion.get(desde + i)?.toString(16) ?? '??').padStart(2, '0'),
  ).join(' ');
};

describe('la fila de bytes', () => {
  it('no deja defectos en los datos de la lámina', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('guarda el entero en los dos órdenes, como en los programas del capítulo', () => {
    expect(volcar('little', 1000, 4)).toBe('cd 34 ab 12');
    expect(volcar('big', 1000, 4)).toBe('12 ab 34 cd');
  });

  it('da la vuelta a cada número por separado y deja quietos el texto y los char', () => {
    expect(volcar('little', 1016, 8)).toBe('00 00 00 00 00 00 f0 3f');
    expect(volcar('big', 1016, 8)).toBe('3f f0 00 00 00 00 00 00');
    expect(volcar('little', 1024, 8)).toBe('6d ff ff ff 07 00 00 00');
    expect(volcar('big', 1024, 8)).toBe('6d ff ff ff 00 00 00 07');
    for (const orden of ['little', 'big'] as const)
      expect(volcar(orden, 1004, 12)).toBe('63 61 66 c3 a9 ?? ?? ?? ?? ?? ?? ??');
  });

  it('no pone dos bytes en la misma casilla ni ninguno fuera', () => {
    for (const orden of ['little', 'big'] as const) {
      const direcciones = casillas(orden).map(({ direccion }) => direccion);
      expect(new Set(direcciones).size).toBe(25);
      expect(Math.min(...direcciones)).toBe(PRIMERA);
      expect(Math.max(...direcciones)).toBe(PRIMERA + 31);
    }
  });

  it('lee lo mismo que se guardó con el mismo orden, y un número ajeno donde había texto', () => {
    expect(leer(conOrden('little'), 1000)).toEqual({ numero: 0x12ab34cd });
    expect(leer(conOrden('big'), 1000)).toEqual({ numero: 0x12ab34cd });
    expect(leer(conOrden('little'), 1004)).toEqual({ numero: 3_278_266_723 });
    expect(leer(conOrden('big'), 1004)).toEqual({ numero: 0x636166c3 });
  });

  it('no inventa un valor si alguno de los cuatro bytes no es de nadie', () => {
    expect(leer(REPOSO, 1006)).toEqual({ sinDueno: 1 });
    expect(leer(REPOSO, 1008)).toEqual({ sinDueno: 3 });
    expect(leer(REPOSO, 1009)).toEqual({ sinDueno: 4 });
    expect([1004, 1008, 1009].map((desde) => rotuloDeLaLectura(REPOSO, desde))).toEqual([
      '3\u202F278\u202F266\u202F723',
      '3 sin dueño',
      'no son de nadie',
    ]);
  });

  it('solo posa el marco donde caben cuatro casillas del mismo renglón', () => {
    const caben = Array.from({ length: 40 }, (_, i) => PRIMERA - 4 + i).filter(cabeElMarco);
    expect(caben).toHaveLength(20);
    expect(cabeElMarco(1004)).toBe(true);
    expect(cabeElMarco(1005)).toBe(false);
  });
});

describe('el montaje de la fila', () => {
  const estados: readonly EstadoDeLaFila[] = [
    REPOSO,
    conOrden('big'),
    ...COSAS.map((abierta) => ({ ...REPOSO, abierta })),
    { ...REPOSO, lectura: 1004 },
    { ...REPOSO, lectura: 1008 },
  ];
  const nombres = (estado: EstadoDeLaFila) => montaje(estado).solidos.map(({ id }) => id);

  it('tiene al menos un sólido de cada pieza y ninguno de otra', () => {
    const sinCuerpo = new Set(['entero', 'texto', 'decimal', 'medida']);
    const montadas = new Set(montaje(REPOSO).solidos.map(({ pieza }) => pieza));
    for (const { id } of lamina.piezas) expect([id, montadas.has(id)]).toEqual([id, true]);
    expect(montadas.size).toBe(lamina.piezas.length);
    for (const id of sinCuerpo) expect(montadas).toContain(id);
  });

  it('conserva los mismos sólidos en todos los estados, para que se muevan y no aparezcan', () => {
    for (const estado of estados) expect(nombres(estado).toSorted()).toEqual(nombres(REPOSO).toSorted());
    expect(new Set(nombres(REPOSO)).size).toBe(nombres(REPOSO).length);
  });

  it('cruza los hilos del entero en little-endian y los baja rectos en big-endian', () => {
    const inclinaciones = (orden: Orden) =>
      montaje({ orden, abierta: 'entero', lectura: null }).solidos.flatMap((uno) =>
        uno.forma === 'hilo' && uno.id.startsWith('hilo-entero') ? [uno.hasta[0] - uno.en[0]] : [],
      );
    for (const x of inclinaciones('big')) expect(x).toBeCloseTo(0);
    expect(inclinaciones('little').map(Math.sign)).toEqual([-1, -1, 1, 1]);
  });

  it('enciende los cuatro bytes que está leyendo y ninguno más', () => {
    const encendidos = montaje({ ...REPOSO, lectura: 1004 }).solidos.flatMap(({ id, luz }) =>
      id.startsWith('texto-') && luz === 1 ? [id] : [],
    );
    expect(encendidos).toEqual(['texto-0', 'texto-1', 'texto-2', 'texto-3']);
  });

  it('tiene un estado por cada paso de sus recorridos, y en todos cambia algo', () => {
    expect(Object.keys(PASOS)).toEqual(lamina.recorridos.map(({ id }) => id));
    for (const { id, pasos } of lamina.recorridos) {
      expect([id, PASOS[id]?.length]).toEqual([id, pasos.length]);
      const dibujos = pasos.map((_, paso) => JSON.stringify(montaje(estadoDelPaso(id, paso))));
      expect(new Set(dibujos).size, id).toBeGreaterThan(1);
    }
    expect(() => estadoDelPaso('los-dos-ordenes', 7)).toThrow('No hay un paso 8');
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });

  it('enseña cada byte del entero en la dirección que dice el texto de su paso', () => {
    const enElPaso = (paso: number, direccion: number): string =>
      volcar(estadoDelPaso('los-dos-ordenes', paso).orden, direccion, 1);
    expect(enElPaso(2, 1000)).toBe('cd');
    expect(enElPaso(3, 1001)).toBe('34');
    expect(enElPaso(4, 1001)).toBe('ab');
    expect(enElPaso(5, 1003)).toBe('12');
  });
});
