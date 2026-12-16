import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia } from './anatomia.ts';
import { defectosDeAnatomia } from './defectos.ts';
import { TIPOS_DE_RELACION } from './relacion.ts';

/** Anatomías con cualquier jerarquía: cada pieza nueva cuelga de una anterior o de nadie. */
const anatomias = fc.array(fc.option(fc.nat()), { minLength: 2, maxLength: 12 }).chain((padres) => {
  const ids = padres.map((_, indice) => `p${indice}`);
  const id = fc.constantFrom(...ids);
  return fc
    .uniqueArray(
      fc.record({ tipo: fc.constantFrom(...TIPOS_DE_RELACION, 'necesita'), desde: id, hacia: id }),
      {
        maxLength: 24,
        selector: ({ tipo, desde, hacia }) => [tipo, ...[desde, hacia].sort()].join(' '),
      },
    )
    .map((relaciones): Anatomia => ({
      piezas: ids.map((nombre, indice) => ({
        id: nombre,
        padre: indice === 0 || padres[indice] === null ? null : `p${(padres[indice] ?? 0) % indice}`,
        nombre,
        categoria: 'ilustracion',
        queEs: 'x',
        porQue: 'y',
        sinElla: 'z',
      })),
      relaciones: relaciones
        .filter(({ desde, hacia }) => desde !== hacia)
        .map((relacion) => ({ ...relacion, explicacion: 'z' })),
      recorridos: [
        {
          id: 'r',
          titulo: 'R',
          pasos: [
            { pieza: 'p0', texto: 'a' },
            { pieza: 'p1', texto: 'b' },
          ],
        },
      ],
    }));
});

describe('leyes de la anatomía', () => {
  test.prop([anatomias])('bien construida, el único defecto posible es una pieza suelta', (anatomia) => {
    for (const defecto of defectosDeAnatomia(anatomia)) expect(defecto).toMatch(/no se relaciona con nada$/u);
  });

  test.prop([anatomias])('cada vínculo se ve exactamente desde sus dos extremos', (anatomia) => {
    const indice = indexarAnatomia(anatomia);
    const vistos = anatomia.piezas.flatMap(({ id }) => indice.vinculos(id));
    expect(vistos).toHaveLength(anatomia.relaciones.length * 2);
    expect(vistos.filter((vinculo) => vinculo.sentido === 'sale')).toHaveLength(anatomia.relaciones.length);
  });

  test.prop([anatomias])('partes y ancestros dicen lo mismo desde los dos lados', (anatomia) => {
    const indice = indexarAnatomia(anatomia);
    for (const pieza of anatomia.piezas) {
      for (const parte of indice.partes(pieza.id)) expect(indice.ancestros(parte.id)[0]).toBe(pieza);
      const raiz = indice.ancestros(pieza.id).at(-1) ?? pieza;
      expect(raiz.padre).toBeNull();
    }
  });
});
