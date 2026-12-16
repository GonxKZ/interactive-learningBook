import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { indexarAnatomia } from './anatomia.ts';
import type { Anatomia } from './anatomia.ts';
import { defectosDeAnatomia } from './defectos.ts';
import { TIPOS_DE_RELACION } from './relacion.ts';
import type { Relacion } from './relacion.ts';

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

const necesidades = (anatomia: Anatomia): readonly Relacion[] =>
  anatomia.relaciones.filter((relacion) => relacion.tipo === 'necesita');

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

  test.prop([anatomias])('quitar una pieza arrastra sus partes y nunca la cuenta a ella', (anatomia) => {
    const indice = indexarAnatomia(anatomia);
    for (const pieza of anatomia.piezas) {
      const caidas = indice.sin(pieza.id);
      expect(caidas.has(pieza.id)).toBe(false);
      for (const { id } of anatomia.piezas) {
        if (indice.ancestros(id).includes(pieza)) expect(caidas.has(id)).toBe(true);
      }
    }
  });

  test.prop([anatomias])('lo que queda en pie se sostiene, y lo que cae tiene un motivo', (anatomia) => {
    const indice = indexarAnatomia(anatomia);
    for (const { id } of anatomia.piezas) {
      const fuera = new Set([id, ...indice.sin(id)]);
      for (const pieza of anatomia.piezas) {
        if (pieza.id === id) continue;
        const sinContenedor = pieza.padre !== null && fuera.has(pieza.padre);
        const sinApoyo = necesidades(anatomia).some(
          ({ desde, hacia }) => desde === pieza.id && fuera.has(hacia),
        );
        expect(fuera.has(pieza.id)).toBe(sinContenedor || sinApoyo);
      }
    }
  });

  test.prop([anatomias])(
    'exigir el grupo entero equivale a necesitar cada pieza por separado',
    (anatomia) => {
      const porOrigen = Map.groupBy(necesidades(anatomia), ({ desde }) => desde);
      const agrupada: Anatomia = {
        ...anatomia,
        relaciones: anatomia.relaciones.map((relacion) =>
          relacion.tipo === 'necesita'
            ? { ...relacion, quorum: { grupo: 'g', minimo: porOrigen.get(relacion.desde)?.length ?? 1 } }
            : relacion,
        ),
      };
      const [suelta, junta] = [indexarAnatomia(anatomia), indexarAnatomia(agrupada)];
      for (const { id } of anatomia.piezas) {
        expect([...junta.sin(id)].sort()).toEqual([...suelta.sin(id)].sort());
      }
    },
  );

  test.prop([anatomias])('cuanto menos se exige a un grupo, menos cae', (anatomia) => {
    const conMinimo = (minimo: number) =>
      indexarAnatomia({
        ...anatomia,
        relaciones: anatomia.relaciones.map((relacion) =>
          relacion.tipo === 'necesita' ? { ...relacion, quorum: { grupo: 'g', minimo } } : relacion,
        ),
      });
    const [laxa, exigente] = [conMinimo(1), conMinimo(2)];
    for (const { id } of anatomia.piezas) {
      for (const caida of laxa.sin(id)) expect(exigente.sin(id).has(caida)).toBe(true);
    }
  });

  test.prop([anatomias, fc.array(fc.nat(), { maxLength: 4 })])(
    'quitar varias tumba al menos lo que tumba cada una',
    (anatomia, elegidas) => {
      const indice = indexarAnatomia(anatomia);
      const quitadas = elegidas.map((una) => `p${una % anatomia.piezas.length}`);
      const juntas = new Set([...quitadas, ...indice.sin(...quitadas)]);
      for (const una of quitadas) for (const caida of indice.sin(una)) expect(juntas.has(caida)).toBe(true);
      for (const una of quitadas) expect(indice.sin(...quitadas).has(una)).toBe(false);
    },
  );

  test('una caché de dieciséis mil líneas se apaga en menos de 50 ms', () => {
    const lineas = Array.from({ length: 16_384 }, (_, indice) => `linea-${indice}`);
    const base = { categoria: 'ilustracion', queEs: 'x', porQue: 'y' } as const;
    const indice = indexarAnatomia({
      piezas: [
        { ...base, id: 'l1', padre: null, nombre: 'L1' },
        { ...base, id: 'l2', padre: null, nombre: 'L2' },
        ...lineas.map((id) => ({ ...base, id, padre: 'l1', nombre: id })),
      ],
      relaciones: lineas.map((id) => ({ tipo: 'necesita', desde: id, hacia: 'l2', explicacion: 'z' })),
      recorridos: [],
    });
    const inicio = performance.now();
    expect(indice.sin('l1').size).toBe(16_384);
    expect(indice.sin('l2').size).toBe(16_384);
    expect(performance.now() - inicio).toBeLessThan(50);
  });
});
