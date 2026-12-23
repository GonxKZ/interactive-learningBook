import { describe, expect, it } from 'vitest';
import type { Solido } from '#dominio/montaje/montaje.ts';
import lamina from '#contenido/laminas/lam-memoria-como-cache-de-paginas/lamina.ts';
import {
  DEL_QUE_MUERE,
  RECORRIDOS,
  REPOSO,
  estadoDelPaso,
  MARCOS,
  marcosDe,
  montaje,
} from '#contenido/laminas/lam-memoria-como-cache-de-paginas/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-memoria-como-cache-de-paginas/montaje.ts';
import { hilosSueltos, letrerosQueNoCaben, seSalen } from './sobre-la-hoja.ts';

const pasosDe = (recorrido: string) => lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
const ESTADOS: readonly Estado[] = [
  REPOSO,
  ...RECORRIDOS.flatMap((recorrido) => pasosDe(recorrido).map((_, paso) => estadoDelPaso(recorrido, paso))),
];
const buscar = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((solido) => solido.id === id);
const vacios = (estado: Estado): number => marcosDe(estado).filter(({ lista }) => lista === 'libres').length;

describe('el montaje de la memoria', () => {
  it('cubre los dos recorridos de la lámina', () => {
    expect(lamina.recorridos.map(({ id }) => id)).toEqual(RECORRIDOS);
    expect(() => estadoDelPaso('otro', 0)).toThrow(RangeError);
  });

  it.each(ESTADOS)(
    'no repite sólidos y todos son piezas de la lámina, menos las dos hojas de muestra: %o',
    (estado) => {
      const { solidos } = montaje(estado);
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
      const piezas = new Set(lamina.piezas.map(({ id }) => id));
      const sueltos = solidos.filter(({ pieza }) => pieza === undefined || !piezas.has(pieza));
      expect(sueltos.map(({ id }) => id)).toEqual(['muestra-de-archivo', 'muestra-de-anonima']);
    },
  );

  it.each(ESTADOS)('tiene siempre los mismos marcos, y dos no caen en el mismo sitio: %o', (estado) => {
    const marcos = marcosDe(estado);
    expect(marcos.map(({ numero }) => numero)).toEqual(Array.from({ length: MARCOS }, (_, i) => i));
    expect(new Set(marcos.map(({ lista, lugar }) => `${lista} ${String(lugar)}`)).size).toBe(MARCOS);
    expect(marcos.filter(({ lista, guarda }) => lista === 'libres' && guarda !== null)).toEqual([]);
    expect(marcos.filter(({ lugar }) => lugar > 7)).toEqual([]);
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

  it.each(ESTADOS.slice(1))(
    'el sitio del paso lleva toda la luz, y sus hojas ninguna: %o',
    ({ recorrido, paso }) => {
      const pieza = pasosDe(recorrido)[paso ?? 0]?.pieza;
      const suyos = montaje({ recorrido, paso }).solidos.filter((solido) => solido.pieza === pieza);
      const [hojas, sitios] = [true, false].map((si) =>
        suyos.filter(({ id }) => id.startsWith('hoja-') === si),
      );
      expect(sitios?.length).toBeGreaterThan(0);
      expect(sitios?.every(({ luz }) => luz === 1)).toBe(true);
      expect(hojas?.every(({ luz }) => luz === undefined)).toBe(true);
    },
  );

  it('la hoja de archivo se tira, la anónima va al intercambio y los dos marcos vuelven a la reserva', () => {
    const estado = (paso: number): Estado => ({ recorrido: 'falta-un-marco', paso });
    const pasos = [0, 1, 2, 3, 4, 5];
    expect(pasos.map((paso) => buscar(estado(paso), 'hoja-6') !== undefined)).toEqual([
      true,
      true,
      true,
      false,
      false,
      false,
    ]);
    expect(pasos.map((paso) => buscar(estado(paso), 'hoja-7')?.pieza)).toEqual([
      'ram/inactivas/mas-viejas',
      'ram/inactivas/mas-viejas',
      'ram/inactivas/mas-viejas',
      'ram/inactivas/mas-viejas',
      'intercambio',
      'intercambio',
    ]);
    expect([REPOSO, ...pasos.map(estado)].map(vacios)).toEqual([4, 3, 3, 3, 3, 3, 5]);
  });

  it('cuando no se puede vaciar ninguno, solo aparecen marcos al morir un proceso', () => {
    const estado = (paso: number): Estado => ({ recorrido: 'no-queda-nada', paso });
    expect([0, 1, 2, 3].map((paso) => vacios(estado(paso)))).toEqual([0, 0, 0, DEL_QUE_MUERE.length]);
    expect(marcosDe(estado(0)).every(({ guarda }) => guarda === 'anonima')).toBe(true);
    const negras = montaje(estado(2)).solidos.filter(({ material }) => material === 'resina');
    expect(negras.map(({ id }) => id)).toEqual(DEL_QUE_MUERE.map((numero) => `hoja-${String(numero)}`));
  });
});
