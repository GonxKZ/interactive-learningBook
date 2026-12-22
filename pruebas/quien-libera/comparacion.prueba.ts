import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { cuantasColocaciones, programas, segunElMotor } from './casos.ts';

const Guardado = z.object({ escena: z.string(), falla: z.boolean(), segunElDetector: z.array(z.string()) });

const archivo = join(import.meta.dirname, 'evidencias', 'comparacion.jsonl');
const [, ...lineas] = (await readFile(archivo, 'utf8')).trim().split('\n');
const guardados = lineas.map((linea) => Guardado.parse(JSON.parse(linea)));

describe('el instrumento dice lo mismo que AddressSanitizer y LeakSanitizer', () => {
  it('están todas las escenas por todos sus caminos', () => {
    expect(guardados.map(({ escena, falla }) => [escena, falla])).toEqual(
      programas.map(({ escena, falla }) => [escena, falla]),
    );
  });

  it('entre todas hay de todo: finales limpios, fugas, dobles liberaciones y usos tardíos', () => {
    const clases = new Set(guardados.flatMap(({ segunElDetector }) => segunElDetector));
    expect(clases).toEqual(new Set(['limpio', 'doble', 'uso', 'pierde a', 'pierde b', 'pierde a b']));
  });

  it.each(programas.map((programa, lugar) => [programa.escena, programa.falla, programa, lugar] as const))(
    '%s, si falla: %s, con todas las colocaciones',
    (_, __, programa, lugar) => {
      const motor = Array.from({ length: cuantasColocaciones(programa) }, (___, colocacion) =>
        segunElMotor(programa, colocacion),
      );
      expect(motor).toEqual(guardados[lugar]?.segunElDetector);
    },
  );
});
