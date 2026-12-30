/**
 * Ninguna estampa puede tener parada la construcción del libro. Se mide el procesador que gasta este hilo, y no el reloj:
 * así da igual lo ocupado que esté el equipo. Son las tres láminas que más cuestan.
 */
import { expect, it } from 'vitest';
import * as cache from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/montaje.ts';
import laminaDeLaCache from '#contenido/laminas/lam-cache-asociativa-por-conjuntos/lamina.ts';
import { guion as dram } from '#contenido/laminas/lam-organizacion-de-la-dram/guion.ts';
import * as edvac from '#contenido/laminas/lam-organos-del-edvac/montaje.ts';
import laminaDelEdvac from '#contenido/laminas/lam-organos-del-edvac/lamina.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { grabar } from '#dominio/grabado/grabar.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { conPoses } from '#dominio/libro/recorrido.ts';
import type { Guion } from '#dominio/libro/recorrido.ts';

/** Segundos de procesador para una estampa. La más lenta gasta hoy la mitad. */
const TOPE = 15;

type EnReposo = Pick<Guion, 'montajeEn' | 'reposo'>;

function sola(lamina: Lamina, modulo: Parameters<typeof leerMontaje>[0]): EnReposo {
  const leido = leerMontaje(modulo, lamina.recorridos);
  if (leido === null) throw new TypeError(`${lamina.id} no exporta \`montaje\``);
  return { montajeEn: () => leido.enReposo, reposo: planoDe(lamina, leido).reposo };
}

const LAS_MAS_CARGADAS: readonly (readonly [string, () => EnReposo])[] = [
  ['la organización de la DRAM', () => dram],
  ['los órganos del EDVAC', () => sola(laminaDelEdvac, edvac)],
  ['la caché asociativa', () => sola(laminaDeLaCache, cache)],
];

it.each(LAS_MAS_CARGADAS)(
  '%s se graba en segundos, en los dos papeles',
  (_, suya) => {
    const { montajeEn, reposo } = suya();
    const gastado = (['ancho', 'estrecho'] as const).map((papel) => {
      const montaje = conPoses(montajeEn(0), [reposo[papel]]);
      const antes = process.threadCpuUsage();
      const { svg } = grabar(montaje, { ...PAPELES[papel], titulo: '' });
      const { user, system } = process.threadCpuUsage(antes);
      expect(svg).toContain('data-pieza');
      return (user + system) / 1e6;
    });
    expect(Math.max(...gastado)).toBeLessThan(TOPE);
  },
  // Si volviera a atascarse, aquí se corta.
  120_000,
);
