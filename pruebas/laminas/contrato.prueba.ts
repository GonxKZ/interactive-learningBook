/**
 * Que toda lámina montada se pueda levantar y contar. Recorre cada paso de cada recorrido y dice qué le falta a cada
 * una. Lo que tiene que exportar un `montaje.ts` está en `src/domain/montaje/contrato.ts`.
 */
import { describe, expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { defectosDelMontaje } from '#dominio/montaje/contrato.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});

const montadas = Object.entries(montajes).map(([ruta, modulo]) => ({
  id: ruta.split('/').at(-2) ?? ruta,
  modulo,
  lamina: laminas[ruta.replace('montaje.ts', 'lamina.ts')],
}));

describe('todas las láminas montadas cumplen su contrato', () => {
  test.each(montadas)('$id', ({ modulo, lamina }) => {
    expect(lamina, 'el montaje no tiene su `lamina.ts` al lado').toBeDefined();
    expect(defectosDelMontaje(modulo, lamina?.recorridos ?? [])).toEqual([]);
  });
});
