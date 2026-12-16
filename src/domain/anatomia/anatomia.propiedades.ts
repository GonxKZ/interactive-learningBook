import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { afectadasSinEstaPieza, ancestrosDe, defectosDeAnatomia, padreDe, vinculosDe } from './anatomia.ts';
import type { Anatomia } from './anatomia.ts';
import { LECTURAS, TIPOS_DE_RELACION } from './relacion.ts';

/** Anatomías válidas: cada pieza nueva cuelga de una ya existente o de la raíz. */
const anatomias = fc.array(fc.option(fc.nat()), { minLength: 1, maxLength: 12 }).chain((padres) => {
  const ids: string[] = [];
  padres.forEach((padre, indice) => {
    const base = padre === null ? undefined : ids[padre % Math.max(1, ids.length)];
    ids.push(base === undefined ? `p${indice}` : `${base}/p${indice}`);
  });
  const id = fc.constantFrom(...ids);
  return fc
    .uniqueArray(fc.record({ tipo: fc.constantFrom(...TIPOS_DE_RELACION), desde: id, hacia: id }), {
      maxLength: 20,
      selector: ({ tipo, desde, hacia }) => `${tipo} ${desde} ${hacia}`,
    })
    .map((relaciones): Anatomia => ({
      piezas: ids.map((nombre) => ({ id: nombre, nombre, queEs: 'x', porQue: 'y' })),
      relaciones: relaciones
        .filter(({ desde, hacia }) => desde !== hacia)
        .map((relacion) => ({ ...relacion, explicacion: 'z' })),
      recorridos: [],
    }));
});

describe('leyes de la anatomía', () => {
  test.prop([anatomias])('una anatomía bien construida no tiene defectos', (anatomia) => {
    expect(defectosDeAnatomia(anatomia)).toEqual([]);
  });

  test.prop([anatomias])('cada vínculo se ve exactamente desde sus dos extremos', (anatomia) => {
    const vistos = anatomia.piezas.flatMap(({ id }) => vinculosDe(anatomia, id));
    expect(vistos).toHaveLength(anatomia.relaciones.length * 2);
    expect(vistos.filter((vinculo) => vinculo.sentido === 'sale')).toHaveLength(anatomia.relaciones.length);
  });

  test.prop([anatomias])(
    'quitar una pieza nunca la cuenta entre las afectadas, y sus partes siempre caen',
    (anatomia) => {
      for (const { id } of anatomia.piezas) {
        const caidas = afectadasSinEstaPieza(anatomia, id);
        expect(caidas.has(id)).toBe(false);
        for (const { id: otra } of anatomia.piezas) {
          if (ancestrosDe(otra).includes(id)) expect(caidas.has(otra)).toBe(true);
        }
      }
    },
  );

  test.prop([anatomias])('lo que cae es cerrado: nada en pie necesita algo caído', (anatomia) => {
    for (const { id } of anatomia.piezas) {
      const caidas = afectadasSinEstaPieza(anatomia, id);
      for (const { tipo, desde, hacia } of anatomia.relaciones) {
        if (tipo === 'necesita' && (caidas.has(hacia) || hacia === id) && desde !== id) {
          expect(caidas.has(desde)).toBe(true);
        }
      }
    }
  });

  test.prop([anatomias])('subir de padre en padre acaba siempre en la raíz', (anatomia) => {
    for (const { id } of anatomia.piezas) {
      const ancestros = ancestrosDe(id);
      expect(ancestros).toHaveLength(id.split('/').length - 1);
      const raiz = ancestros.at(-1) ?? id;
      expect(padreDe(raiz)).toBeNull();
    }
  });

  test('toda relación simétrica se lee igual en ambos sentidos, y ninguna otra', () => {
    for (const lectura of Object.values(LECTURAS)) {
      expect(lectura.directa === lectura.inversa).toBe(lectura.simetrica);
    }
  });
});
