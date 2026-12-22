/**
 * El validador de sincronización de Khronos contra las barreras del motor, en mil fotogramas al azar.
 * `generar.ts` los graba en Vulkan y guarda qué parejas de pases se estorban si nadie espera a nadie; aquí se
 * mira que el motor las ordene todas y que no haga esperar a nadie más.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { conBarrera, enOrden, escribirPlan, sortearPlanes } from './casos.ts';

const esquema = z.object({
  validador: z.object({ version: z.string(), sha256: z.string().length(64) }),
  /** La huella de lo que se le dio a grabar. */
  fotogramas: z.string().length(64),
  seEstorban: z.array(z.string().regex(/^(?:[a-m]{2}(?: [a-m]{2})*)?$/u)).min(1000),
});
const CARPETA = dirname(fileURLToPath(import.meta.url));
const grabado = esquema.parse(JSON.parse(readFileSync(join(CARPETA, 'resultados.json'), 'utf8')));
const planes = sortearPlanes(grabado.seEstorban.length);
const seEstorban = grabado.seEstorban.map((una) => new Set(una.split(' ').filter((dos) => dos !== '')));

describe(`el validador de Khronos ${grabado.validador.version}`, () => {
  it('ha mirado estos mismos fotogramas, con la memoria repartida igual', () => {
    const dados = createHash('sha256').update(planes.map(escribirPlan).join('')).digest('hex');
    expect(dados, 'Ha cambiado el reparto o el sorteo: hay que volver a grabar con generar.ts').toBe(
      grabado.fotogramas,
    );
  });

  it('no encuentra dos pases que se estorben y el motor deje coincidir', () => {
    const sinOrden = planes.map((plan, cual) =>
      [...(seEstorban[cual] ?? [])].filter((una) => !enOrden(plan).has(una)),
    );
    expect(sinOrden.flat()).toEqual([]);
  });

  it('le da la razón a cada barrera: esos dos pases se estorban', () => {
    const deMas = planes.map((plan, cual) =>
      [...conBarrera(plan)].filter((una) => seEstorban[cual]?.has(una) !== true),
    );
    expect(deMas.flat()).toEqual([]);
  });

  it('ha visto barreras de las tres clases, y muchas', () => {
    const cuantas = Map.groupBy(
      planes.flatMap(({ barreras }) => barreras),
      ({ motivo }) => motivo,
    );
    for (const motivo of ['leer', 'reescribir', 'sitio'] as const) {
      expect(cuantas.get(motivo)?.length).toBeGreaterThan(1000);
    }
  });
});
