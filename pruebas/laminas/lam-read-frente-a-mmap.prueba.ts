import { describe, expect, it } from 'vitest';
import type { Solido } from '#dominio/montaje/montaje.ts';
import lamina from '#contenido/laminas/lam-read-frente-a-mmap/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  RECORRIDOS,
  REPOSO,
} from '#contenido/laminas/lam-read-frente-a-mmap/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-read-frente-a-mmap/montaje.ts';
import { hilosSueltos, letrerosQueNoCaben, seSalen } from './sobre-la-hoja.ts';

const pasosDe = (recorrido: string) => lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
const ESTADOS: readonly Estado[] = [
  REPOSO,
  ...RECORRIDOS.flatMap((recorrido) => pasosDe(recorrido).map((_, paso) => estadoDelPaso(recorrido, paso))),
];
const buscar = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((solido) => solido.id === id);
const texto = (solido: Solido | undefined): readonly string[] => (solido?.impresos ?? []).map((i) => i.texto);

describe('el montaje de `read` frente a `mmap`', () => {
  it('cubre los tres recorridos de la lámina', () => {
    expect(lamina.recorridos.map(({ id }) => id)).toEqual(RECORRIDOS);
    expect(() => estadoDelPaso('otro', 0)).toThrow(RangeError);
  });

  it.each(ESTADOS)('no repite sólidos y todos son piezas de la lámina: %o', (estado) => {
    const { solidos } = montaje(estado);
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
    const piezas = new Set(lamina.piezas.map(({ id }) => id));
    expect(solidos.filter(({ pieza }) => pieza === undefined || !piezas.has(pieza))).toEqual([]);
  });

  it.each(ESTADOS)('cabe en su hoja, sin hilos sueltos ni letreros cortados: %o', (estado) => {
    const dibujo = montaje(estado);
    expect(seSalen(dibujo)).toEqual([]);
    expect(hilosSueltos(dibujo)).toEqual([]);
    expect(letrerosQueNoCaben(dibujo)).toEqual([]);
  });

  it('en reposo se ven todas las piezas, y ninguna lleva luz', () => {
    const { solidos } = montaje(REPOSO);
    const vistas = new Set(solidos.map(({ pieza }) => pieza));
    expect(lamina.piezas.filter(({ id }) => !vistas.has(id))).toEqual([]);
    expect(solidos.filter(({ luz }) => luz !== undefined)).toEqual([]);
  });

  it.each(ESTADOS.slice(1))('la pieza del paso está y lleva toda la luz: %o', ({ recorrido, paso }) => {
    const pieza = pasosDe(recorrido)[paso ?? 0]?.pieza;
    const suyos = montaje({ recorrido, paso }).solidos.filter((solido) => solido.pieza === pieza);
    expect(suyos.length).toBeGreaterThan(0);
    expect(suyos.every(({ luz }) => luz === 1)).toBe(true);
  });

  it('con `read`, la página acaba dos veces en la memoria, y la hoja viaja', () => {
    const veces = (paso: number): number =>
      ['cache-0', 'copia-de-read'].filter((id) => buscar({ recorrido: 'con-read', paso }, id) !== undefined)
        .length;
    expect([0, 1, 2, 3, 4].map(veces)).toEqual([0, 0, 1, 2, 2]);
    const sitio = (paso: number) => buscar({ recorrido: 'con-read', paso }, 'copia-de-read')?.en;
    expect(sitio(3)).not.toEqual(sitio(4));
  });

  it('con `mmap` hay una sola hoja, y lo que aparece es un hilo hasta ella', () => {
    const estado = (paso: number): Estado => ({ recorrido: 'con-mmap', paso });
    for (const paso of [0, 1, 2, 3]) expect(buscar(estado(paso), 'copia-de-read')).toBeUndefined();
    expect(buscar(estado(1), 'hilo-de-la-entrada-0')).toBeUndefined();
    const hilo = buscar(estado(2), 'hilo-de-la-entrada-0');
    const hoja = buscar(estado(2), 'cache-0');
    // El hilo se coge a la bandeja, en la columna de la hoja y por delante de ella.
    const punta = hilo?.forma === 'hilo' ? hilo.hasta : null;
    expect(Math.abs((punta?.[0] ?? 99) - (hoja?.en[0] ?? 0))).toBeLessThan(2.2);
    expect((punta?.[2] ?? 0) - (hoja?.en[2] ?? 0)).toBeCloseTo(2.75);
  });

  it('al escribir, el permiso dura lo que la página está sucia, y el 7 llega al disco el último', () => {
    const estado = (paso: number): Estado => ({ recorrido: 'escribir', paso });
    const pasos = [0, 1, 2, 3, 4];
    expect(pasos.map((paso) => texto(buscar(estado(paso), 'entrada-1')).join(' '))).toEqual([
      'leer',
      'leer y escribir',
      'leer y escribir',
      'leer y escribir',
      'leer',
    ]);
    expect(pasos.map((paso) => buscar(estado(paso), 'cache-1')?.pieza)).toEqual([
      'cache/limpia',
      'cache/sucia',
      'cache/sucia',
      'cache/sucia',
      'cache/limpia',
    ]);
    expect(pasos.map((paso) => texto(buscar(estado(paso), 'cache-1')).includes('sucia'))).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
    expect(pasos.map((paso) => texto(buscar(estado(paso), 'cache-1')).includes('7'))).toEqual([
      false,
      false,
      true,
      true,
      true,
    ]);
    expect(pasos.map((paso) => texto(buscar(estado(paso), 'disco-1')).includes('7'))).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]);
  });
});
