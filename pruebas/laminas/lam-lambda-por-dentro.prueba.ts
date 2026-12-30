/**
 * Lo que se lee en la pizarra y en las variables es lo que escriben los programas grabados con GCC y con Clang, y los dos
 * errores, los que dan ellos. Lo que se cuenta de copiar, de usar por referencia y de `mutable` se comprueba además con llamadas al azar.
 */
import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-lambda-por-dentro/lamina.ts';
import { ERRORES, estadoDelPaso, montaje } from '#contenido/laminas/lam-lambda-por-dentro/montaje.ts';
import {
  compila,
  crear,
  esLlamada,
  loQueDevuelve,
  mundoTras,
  pasaDelTope,
  SITUACIONES,
} from '#contenido/laminas/lam-lambda-por-dentro/situaciones.ts';
import type { Cual, Suceso, Valida } from '#contenido/laminas/lam-lambda-por-dentro/situaciones.ts';

const RESULTADOS = z.object({
  pasos: z.array(
    z.object({
      ...{ id: z.string(), orden: z.string(), codigoDeSalida: z.number() },
      ...{ salida: z.string(), errores: z.string() },
    }),
  ),
});
function grabado(ejemplo: string, id: string) {
  const ruta = `ejemplos/paquetes-y-lambdas/${ejemplo}/resultados.json`;
  const paso = RESULTADOS.parse(JSON.parse(readFileSync(ruta, 'utf8'))).pasos.find((uno) => uno.id === id);
  if (paso === undefined) throw new Error(`En «${ejemplo}» no hay ningún paso «${id}»`);
  return paso;
}
const lasDos = (id: string): readonly string[] => [id, `${id}-clang`];

const pasosDe = (cual: string): number => lamina.recorridos.find(({ id }) => id === cual)?.pasos.length ?? 0;
/** Lo que se lee en una ficha del dibujo, en un paso de un caso. */
const escritoEn = (cual: string, paso: number, ficha: string): readonly string[] =>
  montaje(estadoDelPaso(cual, paso))
    .solidos.filter(({ id }) => id === ficha)
    .flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));
const alAcabar = (cual: Cual, ficha: string): readonly string[] => escritoEn(cual, pasosDe(cual) - 1, ficha);
interface Hecha {
  readonly con: string;
  readonly devuelve: string;
}
const enLaPizarra = (cual: Cual): readonly Hecha[] =>
  alAcabar(cual, 'pizarra').flatMap((renglon) => {
    const [, con, devuelve] = /^\w+\((\d+)\) → (\w+)$/.exec(renglon) ?? [];
    return con === undefined || devuelve === undefined ? [] : [{ con, devuelve }];
  });
/** Lo que escribe el programa de cada llamada, y lo que dice que hay fuera después de la última. */
function enElPrograma(salida: string): { readonly hechas: readonly Hecha[]; readonly fuera?: string } {
  const lineas = Array.from(salida.matchAll(/(\d+)\)?,? devuelve (\d+)(?:, y fuera hay (\d+))?/g));
  const fuera = lineas.at(-1)?.[3];
  return {
    hechas: lineas.map(([, con = '', devuelve = '']) => ({ con, devuelve })),
    ...(fuera === undefined ? {} : { fuera }),
  };
}

describe('lo que se ve en «Una lambda por dentro»', () => {
  const COMPILADAS: readonly (readonly [Cual, ejemplo: string, paso: string])[] = [
    ['llamarla', 'por-dentro', 'base'],
    ['tope-nuevo', 'por-dentro', 'base'],
    ['por-referencia', 'por-dentro', 'referencias'],
    ['con-mutable', 'por-dentro', 'mutable'],
    ['un-valor-nuevo', 'por-dentro', 'un-valor'],
    ['copiarla', 'despues', 'copiar'],
    ['copiar-la-mutable', 'despues', 'copiar-mutable'],
  ];
  it.each(COMPILADAS)('en %s, cada llamada devuelve lo mismo que en %s/%s', (cual, ejemplo, paso) => {
    for (const id of lasDos(paso)) {
      const { hechas, fuera } = enElPrograma(grabado(ejemplo, id).salida);
      const vistas = enLaPizarra(cual);
      expect(vistas.length).toBeGreaterThan(0);
      expect(hechas).toEqual(expect.arrayContaining([...vistas]));
      // La última llamada del programa grabado puede no estar en el caso, y entonces fuera hay otra cosa.
      if (vistas.at(-1)?.con === hechas.at(-1)?.con) {
        expect(alAcabar(cual, 'fuera/total')).toEqual(['total', fuera]);
      }
    }
  });

  const NO_COMPILAN = [
    ['por-copia', 'por-dentro', 'copias'],
    ['olvidada', 'por-dentro', 'olvidada'],
  ] as const;
  it.each([...COMPILADAS, ...NO_COMPILAN])(
    'la lambda de %s se escribe como en %s/%s',
    (cual, ejemplo, paso) => {
      const [tope, total, parametros] = ['copia', 'referencia', 'parametros'].map((parte) =>
        alAcabar(cual, `lambda/${parte}`),
      );
      // Lo último de cada captura no es del programa: dice si es una copia, la de fuera o un valor.
      const corchetes = [...(tope ?? []).slice(0, -1), ...(total ?? []).slice(0, -1)].join(' ');
      const [, detras = ''] = parametros ?? [];
      for (const id of lasDos(paso)) {
        const { orden } = grabado(ejemplo, id);
        expect(orden).toContain(`"-DCORCHETES=${corchetes}" -DDETRAS=${detras} `);
      }
    },
  );

  it('la función dice «pasa» cuando el número que tiene escrito es mayor que el tope que tiene al lado', () => {
    const vistos = lamina.recorridos.flatMap(({ id, pasos }) =>
      pasos.flatMap((_, paso) => {
        const [, tope] = /^tope = (\d+)$/.exec(escritoEn(id, paso, 'leido').join('')) ?? [];
        const numero = [0, 1, 2, 3]
          .flatMap((cual) => escritoEn(id, paso, `numero/${String(cual)}`))
          .find((texto) => texto.startsWith('x = '));
        const contesta = escritoEn(id, paso, 'clase/operador').at(-1);
        if (tope === undefined || numero === undefined) return [];
        return [[contesta, Number(numero.slice(4)) > Number(tope) ? 'pasa' : 'no pasa']];
      }),
    );
    expect(new Set(vistos.map(([contesta]) => contesta))).toEqual(new Set(['pasa', 'no pasa']));
    for (const [contesta, toca] of vistos) expect(contesta).toBe(toca);
    // El programa compara con `>`: un número igual que el tope no pasa.
    expect(pasaDelTope(crear(SITUACIONES.llamarla.lambda), { con: 10, a: 0 })).toBe(false);
  });

  it.each(['base', 'referencias', 'mutable', 'un-valor'])('en %s, el objeto ocupa 16 bytes', (paso) => {
    for (const id of lasDos(paso)) expect(grabado('por-dentro', id).salida).toContain('ocupa 16 bytes');
    expect(alAcabar('tope-nuevo', 'objeto/0')).toEqual(['sumar, 16 bytes']);
  });

  it('sin capturas, el objeto ocupa un byte, y se la puede llamar desde un puntero', () => {
    const [objeto, puntero] = ['objeto/0', 'objeto/1'].map((id) => alAcabar('sin-capturas', id).join(''));
    expect([objeto, puntero]).toEqual(['pasa, 1 byte', 'puntero, 8 bytes']);
    const contesta = enLaPizarra('sin-capturas').map(({ devuelve }) => devuelve);
    for (const id of lasDos('sin-capturas')) {
      expect(grabado('despues', id).salida).toBe(`ocupa 1 byte, y el puntero, 8\n${contesta.join(' ')}\n`);
    }
  });

  it('al copiar `total` sin `mutable`, el error es el de Clang, y GCC tampoco lo compila', () => {
    const { lambda } = SITUACIONES['por-copia'];
    expect([compila(lambda), compila({ ...lambda, mutable: true })]).toEqual([false, true]);
    expect(alAcabar('por-copia', 'pizarra')).toEqual([...ERRORES['por-copia']]);
    expect(grabado('por-dentro', 'copias-clang').errores).toContain(ERRORES['por-copia'].join(' '));
    expect(grabado('por-dentro', 'copias').errores).toContain('assignment of read-only variable');
  });

  it('sin `tope` entre los corchetes, el error es el de GCC, y Clang tampoco lo compila', () => {
    const { lambda } = SITUACIONES.olvidada;
    // Con `mutable` tampoco: lo que le falta no es permiso, es la variable.
    expect([lambda, { ...lambda, total: 'copia', mutable: true } as const].map(compila)).toEqual([
      false,
      false,
    ]);
    expect(alAcabar('olvidada', 'pizarra')).toEqual([...ERRORES.olvidada]);
    expect(grabado('por-dentro', 'olvidada').errores).toContain(ERRORES.olvidada.join(' '));
    expect(grabado('por-dentro', 'olvidada-clang').errores).toContain(
      "variable 'tope' cannot be implicitly captured in a lambda with no capture-default specified",
    );
    // En la clase hay un sitio sin miembro, y la función pregunta por él.
    expect(alAcabar('olvidada', 'clase/miembro-copia')).toEqual([]);
    expect(escritoEn('olvidada', 2, 'numero/0')).toEqual(['x > tope']);
  });

  it('demasiado tarde sale 30 con GCC y `-O2`, y 27 si nadie ha usado el sitio', () => {
    const vistas = enLaPizarra('demasiado-tarde');
    expect(enElPrograma(grabado('despues', 'tarde-o2').salida).hechas).toEqual(vistas);
    const { lambda } = SITUACIONES['demasiado-tarde'];
    const ultima = { con: 15, a: 0 } as const;
    const sinTocar = mundoTras(lambda, [{ con: 12, a: 0 }, 'acaba el bloque', ultima]);
    const sale = String(loQueDevuelve(sinTocar, ultima));
    for (const id of ['tarde', 'tarde-clang', 'tarde-o2-clang']) {
      const { errores, salida } = grabado('despues', id);
      expect([errores, enElPrograma(salida).hechas.at(-1)?.devuelve]).toEqual(['', sale]);
    }
    for (const id of lasDos('tarde-vigilada')) {
      expect(grabado('despues', id).salida).toContain('stack-use-after-scope');
    }
  });
});

const capturas = fc.constantFrom('copia' as const, 'referencia' as const);
const lambdas = fc
  .record({ tope: capturas, total: capturas, mutable: fc.boolean() })
  .filter((lambda) => compila(lambda));
const numeros = fc.integer({ min: 0, max: 40 });
const llamadas = fc.record({ con: numeros, a: fc.constantFrom(0 as const, 1 as const) });
/** Se copia la lambda al empezar, y después se cambia el tope y se llama a cualquiera de las dos. */
const programas = fc
  .array(fc.oneof(llamadas, fc.record({ nuevoTope: numeros })), { maxLength: 12 })
  .map((sucesos): readonly Suceso[] => ['se copia', ...sucesos]);
const loQueDevuelven = (lambda: Valida, sucesos: readonly Suceso[]): readonly number[] =>
  sucesos.flatMap((suceso, i) =>
    esLlamada(suceso) ? [loQueDevuelve(mundoTras(lambda, sucesos.slice(0, i + 1)), suceso)] : [],
  );

describe('lo que se cuenta de las capturas', () => {
  test.prop([lambdas, programas])(
    'a lo que se ha copiado no le llega lo que cambia fuera',
    (una, programa) => {
      const lambda: Valida = { ...una, tope: 'copia' };
      const sinCambios = programa.filter((suceso) => typeof suceso === 'string' || esLlamada(suceso));
      expect(loQueDevuelven(lambda, programa)).toEqual(loQueDevuelven(lambda, sinCambios));
    },
  );

  test.prop([lambdas, programas])('con la cuenta dentro, la de fuera no se mueve', (una, programa) => {
    const mundo = mundoTras({ ...una, total: 'copia', mutable: true }, programa);
    expect(mundo.total).toBe(0);
    expect(mundoTras({ ...una, total: 'referencia' }, programa).total).toBe(
      mundo.objetos.reduce((suma, { total }) => suma + (total === 'fuera' ? 0 : total), 0),
    );
  });

  test.prop([lambdas, programas])('si suman fuera, da igual a cuál de las dos se llame', (una, programa) => {
    const lambda: Valida = { ...una, total: 'referencia' };
    const soloLaPrimera = programa.map((suceso) =>
      esLlamada(suceso) ? { ...suceso, a: 0 as const } : suceso,
    );
    expect(loQueDevuelven(lambda, programa)).toEqual(loQueDevuelven(lambda, soloLaPrimera));
  });

  it('`std::for_each` suma en su copia', () => {
    const alAlgoritmo: readonly Suceso[] = [
      'se copia',
      ...[12, 3, 15].map((con) => ({ con, a: 1 as const })),
    ];
    for (const [paso, total] of [
      ['referencia', 'referencia'],
      ['mutable', 'copia'],
    ] as const) {
      const mundo = mundoTras({ tope: 'copia', total, mutable: total === 'copia' }, alAlgoritmo);
      const [suya, copiada] = ([0, 1] as const).map((a) => loQueDevuelve(mundo, { con: 0, a }));
      for (const id of lasDos(paso)) {
        expect(grabado('a-un-algoritmo', id).salida).toBe(
          `sumar va por ${String(suya)}\nla que ha usado for_each va por ${String(copiada)}\n`,
        );
      }
    }
  });
});

describe('lo que se cuenta y no tiene caso', () => {
  it.each([
    ['despues', 'desde-fuera'],
    ['despues', 'reasignar'],
  ])('%s/%s no compila ni con GCC ni con Clang', (ejemplo, paso) => {
    for (const id of lasDos(paso)) expect(grabado(ejemplo, id).codigoDeSalida).not.toBe(0);
  });

  it('crearla y devolverla es una instrucción', () => {
    for (const id of lasDos('crear')) {
      expect(grabado('despues', id).salida.trim().split(/\n\s*/)).toEqual(['mov\trax, rdi', 'ret']);
    }
  });
});
