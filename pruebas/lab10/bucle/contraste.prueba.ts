/**
 * El bucle de Fiedler compilado en C++ contra el motor: mil partidas al azar, cada fotograma, cada paso y
 * cada dibujo, con sus 64 bits. `generar.ts` las juega y guarda sus huellas; aquí las juega el motor.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { sha256Ascii } from '#dominio/particulas/sha256.ts';
import { POLITICAS } from '#dominio/laboratorios/lab10/bucle/estado.ts';
import { contarPartida, sortearPartidas } from './casos.ts';

const esquema = z.object({
  compilador: z.string().startsWith('g++'),
  lineas: z.number().int().positive(),
  partidas: z.array(z.string().length(16)).min(1000),
});
const CARPETA = dirname(fileURLToPath(import.meta.url));
const grabado = esquema.parse(JSON.parse(readFileSync(join(CARPETA, 'resultados.json'), 'utf8')));
const partidas = sortearPartidas(grabado.partidas.length);

describe(`el bucle compilado con ${grabado.compilador}`, () => {
  it.each(POLITICAS)(
    'con el bucle %s juega las mismas partidas que el motor, bit a bit',
    (politica) => {
      const suyas = partidas.flatMap((una, cual) => (una.politica === politica ? [{ una, cual }] : []));
      expect(suyas.length).toBeGreaterThan(100);
      const nuestras = suyas.map(({ una }) => sha256Ascii(contarPartida(una)).slice(0, 16));
      expect(nuestras).toEqual(suyas.map(({ cual }) => grabado.partidas[cual]));
    },
    120_000,
  );

  it('hay partidas con tirones, con teclas, sin tope y con pasos que cuestan más de lo que duran', () => {
    expect(partidas.some(({ tirones }) => tirones.length > 0)).toBe(true);
    expect(partidas.some(({ teclas }) => teclas.length > 1)).toBe(true);
    expect(partidas.some(({ tope }) => tope === null)).toBe(true);
    expect(partidas.some(({ paso, costeDelPaso }) => costeDelPaso / 1e6 > paso)).toBe(true);
  });
});
