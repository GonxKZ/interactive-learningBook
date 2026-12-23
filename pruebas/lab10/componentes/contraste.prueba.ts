/**
 * EnTT y Flecs contra el motor: mil series de órdenes al azar y, después de cada orden, dónde ha quedado
 * cada cosa y cuánto se ha copiado. `generar.ts` se las da a las bibliotecas y guarda las huellas; aquí las cumple el motor.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { contarCaso, sortearCasos } from './casos.ts';

const deUna = z.object({ version: z.string(), sha256: z.string().length(64) });
const esquema = z.object({
  bibliotecas: z.object({ entt: deUna, flecs: deUna }),
  ordenes: z.number().int().positive(),
  entt: z.array(z.string().length(16)).min(1000),
  flecs: z.array(z.string().length(16)).min(1000),
});
const CARPETA = dirname(fileURLToPath(import.meta.url));
const grabado = esquema.parse(JSON.parse(readFileSync(join(CARPETA, 'resultados.json'), 'utf8')));
const casos = sortearCasos(grabado.entt.length);

describe('las mismas órdenes', () => {
  it.each(['entt', 'flecs'] as const)(
    'dejan cada cosa en el mismo sitio en %s y en el motor',
    (biblioteca) => {
      const nuestras = casos.map((caso) =>
        createHash('sha256').update(contarCaso(caso, biblioteca)).digest('hex').slice(0, 16),
      );
      expect(nuestras).toEqual(grabado[biblioteca]);
    },
    120_000,
  );

  it('se han dado a las versiones que dice la mesa', () => {
    expect(grabado.bibliotecas.entt.version).toBe('4.0.0');
    expect(grabado.bibliotecas.flecs.version).toBe('4.2.0');
  });

  it('hay de todo: con grupo y sin él, índices reciclados y entidades sin nada', () => {
    expect(casos.reduce((suma, { ordenes }) => suma + ordenes.length, 0)).toBe(grabado.ordenes);
    expect(casos.some(({ configuracion }) => configuracion.grupo)).toBe(true);
    const ordenes = casos.flatMap(({ ordenes: suyas }) => suyas);
    expect(ordenes.filter(({ tipo }) => tipo === 'destruir').length).toBeGreaterThan(1000);
    expect(ordenes.some((una) => una.tipo === 'crear' && una.componentes.length === 0)).toBe(true);
  });
});
