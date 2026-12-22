import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { invariantes } from './invariantes.ts';
import { mesaDeOrden } from './mesa.ts';
import { finalDe, finalesAlcanzables, loQueVe, mismoFinal } from './modelo.ts';
import { defectosDe, motorDeOrden } from './motor.ts';
import type { Accion, Configuracion, Instruccion } from './tipos.ts';

const NUCLEOS = 3;
const VARIABLES = ['x', 'y'];

const variable = fc.nat({ max: VARIABLES.length - 1 });
const instruccion: fc.Arbitrary<Instruccion> = fc.oneof(
  {
    weight: 3,
    arbitrary: fc.record({
      tipo: fc.constant('escribir' as const),
      variable,
      valor: fc.integer({ min: 1, max: 3 }),
    }),
  },
  {
    weight: 3,
    arbitrary: fc.record({ tipo: fc.constant('leer' as const), variable, registro: fc.constant('r') }),
  },
  { weight: 1, arbitrary: fc.constant({ tipo: 'barrera' as const }) },
  {
    weight: 1,
    arbitrary: fc.record({
      tipo: fc.constant('intercambiar' as const),
      variable,
      valor: fc.integer({ min: 1, max: 3 }),
      registro: fc.constantFrom('r', null),
    }),
  },
);

/** Programas al azar, con un registro distinto en cada lectura. */
const configuracion: fc.Arbitrary<Configuracion> = fc
  .record({
    modelo: fc.constantFrom('sc' as const, 'tso' as const),
    conCaches: fc.boolean(),
    programas: fc.array(fc.array(instruccion, { maxLength: 3 }), { minLength: 1, maxLength: NUCLEOS }),
  })
  .map(({ modelo, conCaches, programas }) => ({
    modelo,
    conCaches,
    variables: VARIABLES,
    programas: programas.map((programa, nucleo) =>
      programa.map((una, sitio) =>
        'registro' in una && una.registro !== null ? { ...una, registro: `r${nucleo}${sitio}` } : una,
      ),
    ),
    alFinal: [0],
    guion: [],
  }))
  .filter((una) => defectosDe(una).length === 0);

const accion: fc.Arbitrary<Accion> = fc.oneof(
  { weight: 5, arbitrary: fc.record({ tipo: fc.constant('ejecutar' as const), nucleo: fc.nat(NUCLEOS) }) },
  { weight: 4, arbitrary: fc.record({ tipo: fc.constant('vaciar' as const), nucleo: fc.nat(NUCLEOS) }) },
  { weight: 1, arbitrary: fc.constant({ tipo: 'otra-ronda' as const }) },
);
const acciones = fc.array(accion, { maxLength: 40 });

describe('con cualquier programa y en cualquier orden', () => {
  test.prop([configuracion, acciones])(
    'lo que se dice de quién ve cada escritura es verdad',
    (una, lista) => {
      let estado = motorDeOrden.iniciar({ ...una, modelo: 'tso' });
      for (const cual of lista) {
        const { estado: despues, sucesos } = motorDeOrden.reducir(estado, cual);
        const texto = sucesos.map((suceso) => motorDeOrden.narrar(suceso).texto).join(' ');
        const { maquina } = despues;
        const todos = maquina.nucleos.map((_, nucleo) => nucleo);
        const sale =
          /Sale del búfer del núcleo \d `(\w) = (\d)`.*?(?:a la vista de (todos)|menos (?:el|los) núcleos? ([\d y,]+), que|no la lee (nadie))/u.exec(
            texto,
          );
        if (cual.tipo === 'vaciar' && sale !== null) {
          const visible = maquina.visibles[VARIABLES.indexOf(sale[1] ?? '')];
          const laLeen = todos.filter((nucleo) => {
            const lectura = loQueVe(maquina, nucleo, VARIABLES.indexOf(sale[1] ?? ''));
            return lectura.escritura === visible;
          });
          const menos = (sale[4] ?? '').match(/\d/gu)?.map(Number) ?? [];
          expect(laLeen, texto).toEqual(
            sale[5] === undefined ? todos.filter((nucleo) => !menos.includes(nucleo)) : [],
          );
        }
        for (const [donde, visible] of maquina.visibles.entries()) {
          if (visible === null) continue;
          const id = `escritura-${visible.nucleo}-${visible.instruccion}`;
          const valor = motorDeOrden.examinar(despues, id)?.valor ?? '';
          const menos = valor.match(/\d/gu)?.map(Number) ?? [];
          expect(
            todos.filter((nucleo) => loQueVe(maquina, nucleo, donde).escritura === visible),
            `${id}: ${valor}`,
          ).toEqual(
            valor.startsWith('la ven todos') ? todos.filter((nucleo) => !menos.includes(nucleo)) : [],
          );
        }
        const fuera = /(?:En la memoria|Para las cachés), `(\w)` vale (\d)\./u.exec(texto);
        if (fuera !== null)
          expect(maquina.visibles[VARIABLES.indexOf(fuera[1] ?? '')]?.valor ?? 0, texto).toBe(
            Number(fuera[2]),
          );
        estado = despues;
      }
    },
  );

  test.prop([configuracion, acciones])('se cumple todo lo que promete la mesa', (una, lista) => {
    let estado = motorDeOrden.iniciar(una);
    for (const cual of lista) {
      estado = motorDeOrden.reducir(estado, cual).estado;
      expect(invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre)).toEqual([]);
    }
  });

  test.prop([configuracion, acciones], { numRuns: 60 })(
    'todo final conseguido está entre los que se pueden conseguir',
    (una, lista) => {
      const alcanzables = finalesAlcanzables(una);
      let estado = motorDeOrden.iniciar(una);
      for (const cual of lista) {
        estado = motorDeOrden.reducir(estado, cual).estado;
        const final = finalDe(una, estado.maquina);
        if (final !== null) expect(alcanzables.some((otro) => mismoFinal(otro, final))).toBe(true);
      }
    },
  );

  test.prop([configuracion], { numRuns: 60 })(
    'las barreras y los búferes solo quitan o añaden finales',
    (una) => {
      const claves = (cual: Configuracion): readonly string[] =>
        finalesAlcanzables(cual).map((final) => final.join());
      const sinBarreras: Configuracion = {
        ...una,
        programas: una.programas.map((programa) => programa.filter(({ tipo }) => tipo !== 'barrera')),
      };
      const [enFila, conBuferes] = [claves({ ...una, modelo: 'sc' }), claves({ ...una, modelo: 'tso' })];
      expect(enFila.filter((final) => !conBuferes.includes(final))).toEqual([]);
      const libres = claves({ ...sinBarreras, modelo: 'tso' });
      expect(conBuferes.filter((final) => !libres.includes(final))).toEqual([]);
    },
  );

  test.prop([configuracion], { numRuns: 60 })(
    'con una barrera detrás de cada escritura, los finales son los de una máquina sin búferes',
    (una) => {
      const conBarreras: Configuracion = {
        ...una,
        modelo: 'tso',
        programas: una.programas.map((programa) =>
          programa.flatMap((cual): readonly Instruccion[] =>
            cual.tipo === 'escribir' ? [cual, { tipo: 'barrera' }] : [cual],
          ),
        ),
      };
      expect(finalesAlcanzables(conBarreras)).toEqual(finalesAlcanzables({ ...una, modelo: 'sc' }));
    },
  );
});

probarAccionesDelLector(mesaDeOrden, accion);
