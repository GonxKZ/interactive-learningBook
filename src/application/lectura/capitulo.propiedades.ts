import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { VOLUMENES } from '#dominio/compartido/identificadores.ts';
import { capitulo, volumen } from '#dominio/curriculo/_pruebas/plan.ts';
import { capitulosDe, numerar } from '#dominio/curriculo/capitulo.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { fichaDeCapitulo } from './capitulo.ts';

/** Un libro de hasta ocho volúmenes con capítulos de nombres distintos; alguno puede quedar vacío. */
const planArbitrario: fc.Arbitrary<readonly PlanDeVolumen[]> = fc
  .uniqueArray(fc.stringMatching(/^[a-z]{1,8}$/u), { minLength: 1, maxLength: 24 })
  .chain((ids) =>
    fc
      .array(fc.nat({ max: VOLUMENES.length - 1 }), { minLength: ids.length, maxLength: ids.length })
      .map((destinos) =>
        VOLUMENES.map((numero, indice) =>
          volumen(numero, ...ids.filter((_, i) => destinos[i] === indice).map((id) => capitulo(id))),
        ),
      ),
  );

const NINGUNO: ReadonlySet<string> = new Set();

describe('ficha de cualquier capítulo de cualquier plan', () => {
  test.prop([planArbitrario])('lleva el mismo número que le da numerar', (plan) => {
    const numeros = numerar(plan);
    for (const { id } of capitulosDe(plan))
      expect(fichaDeCapitulo(plan, id, NINGUNO)?.numeracion).toEqual(numeros.get(id));
  });

  test.prop([planArbitrario])('ir al siguiente y volver al anterior deja donde se estaba', (plan) => {
    for (const { id } of capitulosDe(plan)) {
      const siguiente = fichaDeCapitulo(plan, id, NINGUNO)?.siguiente;
      if (siguiente) expect(fichaDeCapitulo(plan, siguiente.id, NINGUNO)?.anterior?.id).toBe(id);
    }
  });

  test.prop([planArbitrario])(
    'recorriendo los siguientes desde el primero se lee el libro entero, en orden',
    (plan) => {
      const orden = capitulosDe(plan).map(({ id }) => id);
      const leidos: string[] = [];
      for (
        let actual = orden[0];
        actual !== undefined;
        actual = fichaDeCapitulo(plan, actual, NINGUNO)?.siguiente?.id
      ) {
        leidos.push(actual);
      }
      expect(leidos).toEqual(orden);
    },
  );
});
