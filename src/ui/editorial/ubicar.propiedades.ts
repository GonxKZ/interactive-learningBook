import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { lineasDe, masParecidos } from './ubicar.ts';

const identificador = fc.stringMatching(/^[a-z][a-z0-9]{0,6}(-[a-z0-9]{1,6}){0,2}$/u);
/** Texto corriente: puede llevar signos, comillas y llaves, pero no abre etiquetas. */
const prosa = fc.string({ maxLength: 40 }).map((texto) => texto.replaceAll('<', '‹').replaceAll('\n', ' '));

/** La misma etiqueta escrita de varias maneras válidas. */
const etiqueta = (id: string): fc.Arbitrary<string> =>
  fc
    .record({
      comillas: fc.constantFrom('"', "'", '{"', "{'"),
      antes: fc.constantFrom('', ' adelanto="lo justo"', '\n  clase="x"'),
      despues: fc.constantFrom('', ' en="§1 > §2"', '\n'),
      cierre: fc.constantFrom('>texto</T>', ' />', '/>'),
    })
    .map(({ comillas, antes, despues, cierre }) => {
      const abre = comillas;
      const cierra = comillas.startsWith('{') ? `${comillas.slice(1)}}` : comillas;
      return `<T${antes} id=${abre}${id}${cierra}${despues}${cierre}`;
    });

describe('ubicar componentes en el texto', () => {
  const documento = identificador.chain((id) =>
    fc.record({
      id: fc.constant(id),
      filas: fc.array(fc.tuple(prosa, fc.option(etiqueta(id), { nil: null }), prosa), {
        minLength: 1,
        maxLength: 30,
      }),
    }),
  );

  test.prop([documento])(
    'encuentra exactamente las líneas en las que se escribió la etiqueta',
    ({ id, filas }) => {
      const lineas = filas.map(([antes, una, despues]) => `${antes}${una ?? ''}${despues}`);
      // Una etiqueta de varias líneas empuja hacia abajo las que vienen detrás.
      const esperadas = filas.flatMap(([, una], fila) =>
        una === null
          ? []
          : [lineas.slice(0, fila).reduce((total, previa) => total + previa.split('\n').length, 1)],
      );
      expect(lineasDe(lineas.join('\n'), 'T', 'id', id)).toEqual(esperadas);
    },
  );

  test.prop([fc.array(identificador, { minLength: 1, maxLength: 20 }), identificador])(
    'lo sugerido siempre está entre los candidatos y nunca es lo que ya se escribió',
    (candidatos, valor) => {
      const sugeridos = masParecidos(valor, candidatos);
      expect(sugeridos.length).toBeLessThanOrEqual(3);
      for (const sugerido of sugeridos) {
        expect(candidatos).toContain(sugerido);
        expect(sugerido).not.toBe(valor);
      }
    },
  );

  test.prop([identificador, fc.nat(), fc.constantFrom('a', 'z', '-', '0')])(
    'una sola letra de más siempre se reconoce',
    (id, donde, letra) => {
      const lugar = donde % (id.length + 1);
      const errata = `${id.slice(0, lugar)}${letra}${id.slice(lugar)}`;
      expect(masParecidos(errata, ['zzzzzzzzzzzzzzzzzzzz', id])).toContain(id);
    },
  );
});
