import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { estadoDelPaso, montaje, REPOSO } from '../../contenido/laminas/lam-indice-estructural/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-indice-estructural/montaje.ts';
import { claseDe, INDICE, MASCARAS, TEXTO } from '../../contenido/laminas/lam-indice-estructural/mascaras.ts';

const [renglones = []] = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/simd-a-mano/indice/resultados.json', 'utf8')))
  .pasos.flatMap(({ id, salida }) => (id === 'mascaras' ? [salida.split('\n')] : []));

describe('las máscaras del índice estructural', () => {
  it('son las que escribe el programa del capítulo', () => {
    const [texto = '', ...resto] = renglones;
    expect(TEXTO).toBe(texto.slice(0, 64).padEnd(64));
    const escritas = Object.values(MASCARAS).map((mascara) =>
      mascara.map((suya) => (suya ? '1' : '.')).join(''),
    );
    expect(escritas).toEqual(resto.slice(0, 4).map((renglon) => renglon.slice(0, 64)));
    expect(`índice: ${INDICE.join(' ')}`).toBe(resto.find((renglon) => renglon.startsWith('índice')));
  });

  it('las dos tablas dejan pasar los seis que se buscan, y ninguno más', () => {
    const pasan = Array.from({ length: 128 }, (_, byte) => byte).filter((byte) => claseDe(byte) !== 0);
    expect(String.fromCharCode(...pasan)).toBe(',:[]{}');
  });
});

describe('el montaje', () => {
  const alto = (estado: Estado, id: string): number => {
    const suyo = montaje(estado).solidos.find((solido) => solido.id === id);
    return suyo !== undefined && 'mide' in suyo ? suyo.mide[1] : NaN;
  };
  const levantadas = (estado: Estado): readonly number[] =>
    Array.from(TEXTO, (_, i) => i).filter((i) => alto(estado, `baldosa-${String(i)}`) > 1);

  it('en reposo están levantadas las del índice', () => {
    expect(levantadas(REPOSO)).toEqual(INDICE);
  });

  it('en cada paso de las comas se levantan las de la máscara de la que se habla', () => {
    const de = (paso: number): readonly number[] => levantadas(estadoDelPaso('dos-comas', paso));
    const unos = (cual: keyof typeof MASCARAS): readonly number[] =>
      MASCARAS[cual].flatMap((suya, i) => (suya ? [i] : []));
    expect(de(0)).toEqual(unos('puntuacion'));
    expect([de(1), de(2)]).toEqual([unos('comillas'), unos('comillas')]);
    expect(de(4)).toEqual(unos('de-verdad'));
    expect([de(0).includes(16), de(4).includes(16), de(4).includes(7)]).toEqual([true, false, true]);
    expect(de(5)).toEqual(INDICE);
  });

  it('las clavijas de una máscara no salen hasta que se hace', () => {
    const salen = (paso: number): readonly string[] =>
      Object.entries(MASCARAS).flatMap(([cual, suya]) =>
        alto(estadoDelPaso('dos-comas', paso), `${cual}/${String(suya.indexOf(true))}`) > 0.1 ? [cual] : [],
      );
    expect([0, 1, 2, 3, 4].map((paso) => salen(paso).length)).toEqual([1, 2, 3, 3, 4]);
    expect(alto(estadoDelPaso('una-llave', 5), 'puntuacion/0')).toBeLessThan(0.1);
    expect(alto(estadoDelPaso('una-llave', 6), 'puntuacion/0')).toBeGreaterThan(0.1);
  });
});
