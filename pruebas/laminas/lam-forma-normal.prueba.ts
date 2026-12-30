/**
 * En cada situación gana la misma función que al compilarla con GCC y con Clang, y cada ficha sale de la línea del programa
 * en la que está escrita su pregunta. Lo que se cuenta de pedir más y pedir menos se comprueba con condiciones al azar.
 */
import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { LO_QUE_SALE } from '#contenido/laminas/lam-forma-normal/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-forma-normal/relatos.ts';
import {
  loCumple,
  loQuePone,
  manerasDe,
  pideTodoLoDe,
  quienGana,
  SITUACIONES,
} from '#contenido/laminas/lam-forma-normal/situaciones.ts';
import type { Condicion, Situacion } from '#contenido/laminas/lam-forma-normal/situaciones.ts';

const RESULTADOS = z.object({
  pasos: z.array(
    z.object({
      id: z.string(),
      orden: z.string(),
      codigoDeSalida: z.number(),
      salida: z.string(),
      errores: z.string(),
    }),
  ),
});
const lee = (ejemplo: string, archivo: string): string =>
  readFileSync(`ejemplos/subsuncion-de-restricciones/${ejemplo}/${archivo}`, 'utf8');
function grabado(ejemplo: string, id: string) {
  const paso = RESULTADOS.parse(JSON.parse(lee(ejemplo, 'resultados.json'))).pasos.find(
    (uno) => uno.id === id,
  );
  if (paso === undefined) throw new Error(`En «${ejemplo}» no hay ningún paso «${id}»`);
  return paso;
}
const lasDos = (id: string): readonly string[] => [id, `${id}-clang`];
/** La primera solo abre `Corto`, y es el mismo programa que la segunda. */
const programaDe = (cual: string): string => (cual === 'desmontar-corto' ? 'contra-entero' : cual);
const COMPILADAS: readonly (readonly [string, Situacion])[] = Object.entries(SITUACIONES).flatMap(
  ([cual, situacion]) => lasDos(programaDe(cual)).map((id) => [id, situacion] as const),
);

describe('las situaciones de «Lo que pide cada función, desmontado y comparado»', () => {
  it.each(COMPILADAS)('gana la misma que en el paso %s', (id, situacion) => {
    const { codigoDeSalida, salida, errores } = grabado('desmontar', id);
    const gana = quienGana(situacion);
    const enLaPantalla = LO_QUE_SALE[gana].join(' ');
    if (gana === 'corto' || gana === 'otra') {
      expect([codigoDeSalida, salida.trim()]).toEqual([0, enLaPantalla]);
      return;
    }
    expect(codigoDeSalida).not.toBe(0);
    // En la pantalla está lo que dice Clang, y GCC lo dice de otra manera.
    expect(errores).toContain(id.endsWith('-clang') ? enLaPantalla : LO_QUE_SALE[gana].at(-1));
  });

  it.each(COMPILADAS)('en el paso %s, cada ficha sale de la línea que lleva apuntada', (id, situacion) => {
    const { orden } = grabado('desmontar', id);
    const programa = ['CORTO', 'OTRA', 'CON'].reduce(
      (texto, hueco) =>
        texto.replace(new RegExp(`\\b${hueco}\\b`, 'g'), () => {
          const [, puesto = ''] = new RegExp(`-D${hueco}='([^']*)'`).exec(orden) ?? [];
          return puesto;
        }),
      lee('desmontar', 'desmontar.cpp'),
    );
    const lineas = programa.split('\n');
    const ESCRITA = new Map([
      ['entero', 'std::is_integral_v<T>'],
      ['con coma', 'std::is_floating_point_v<T>'],
      ['sin coma', '!ConComa<T>'],
      ['≤ 4 bytes', 'sizeof(T) <= 4'],
      ['≤ 8 bytes', 'sizeof(T) <= 8'],
      ['bool(…)', '= bool('],
    ]);
    const { corto, otra, valor } = situacion;
    const fichas = [corto, ...(otra === null ? [] : [otra])].flatMap((una) => manerasDe(una).flat());
    for (const ficha of fichas) {
      expect(lineas[ficha.linea - 1]).toContain(ESCRITA.get(loQuePone(ficha)));
    }
    expect(programa).toContain(`ver(${valor.dice})`);
  });
});

/** Condiciones al azar, hechas con las preguntas del programa. */
const { condicion } = fc.letrec<{ condicion: Condicion }>((tambien) => ({
  condicion: fc.oneof(
    { maxDepth: 3 },
    fc
      .constantFrom(
        ['entero', 5] as const,
        ['con coma', 7] as const,
        ['≤ 4 bytes', 11] as const,
        ['≤ 8 bytes', 3] as const,
        ['entero', 16] as const,
      )
      .map(([pregunta, linea]) => ({ clase: 'suelta' as const, pregunta, linea })),
    fc.record({
      clase: fc.constantFrom('&&' as const, '||' as const),
      partes: fc.tuple(tambien('condicion'), tambien('condicion')),
    }),
  ),
}));
const une = (clase: '&&' | '||', una: Condicion, otra: Condicion): Condicion => ({
  clase,
  partes: [una, otra],
});
const VALORES = fc.record({
  dice: fc.constant('algo'),
  es: fc.constantFrom('entero' as const, 'con coma' as const, 'texto' as const),
  bytes: fc.constantFrom(1, 4, 8, 16),
});

describe('lo que se cuenta de pedir más y pedir menos', () => {
  test.prop([condicion, condicion])('con `&&` se pide más que cada parte, y con `||`, menos', (una, otra) => {
    expect(pideTodoLoDe(une('&&', una, otra), una)).toBe(true);
    expect(pideTodoLoDe(une('&&', una, otra), otra)).toBe(true);
    expect(pideTodoLoDe(una, une('||', una, otra))).toBe(true);
  });

  test.prop([condicion, condicion, condicion])('da igual en qué orden se escriban', (una, otra, tercera) => {
    for (const clase of ['&&', '||'] as const) {
      const [asi, alReves] = [une(clase, una, otra), une(clase, otra, una)];
      expect(pideTodoLoDe(asi, tercera)).toBe(pideTodoLoDe(alReves, tercera));
      expect(pideTodoLoDe(tercera, asi)).toBe(pideTodoLoDe(tercera, alReves));
    }
  });

  test.prop([condicion, condicion, VALORES])(
    'quien cumple la que pide más cumple la otra',
    (una, otra, valor) => {
      if (pideTodoLoDe(una, otra) && loCumple(valor, una)) expect(loCumple(valor, otra)).toBe(true);
      // Y la que no pide nada no le gana a ninguna.
      expect(pideTodoLoDe(una, null)).toBe(true);
      expect(pideTodoLoDe(null, una)).toBe(false);
    },
  );

  test.prop([condicion, condicion])('dentro de un `bool(…)` ya no se encuentra nada', (una, otra) => {
    const encerrada: Condicion = { clase: 'encerrada', dentro: une('&&', una, otra), linea: 11 };
    expect(pideTodoLoDe(encerrada, una)).toBe(false);
    expect(pideTodoLoDe(encerrada, encerrada)).toBe(true);
  });

  it('una función que pida las dos cosas les gana a las dos', () => {
    const { corto, otra } = SITUACIONES['contra-entero'];
    const lasDosCosas = une('&&', corto, otra);
    for (const una of [corto, otra]) {
      expect([pideTodoLoDe(lasDosCosas, una), pideTodoLoDe(una, lasDosCosas)]).toEqual([true, false]);
    }
    for (const id of lasDos('tercera')) {
      expect(grabado('deshacer', id).salida).toBe('la que pide las dos cosas\nla de Corto\nla de Entero\n');
    }
    for (const id of lasDos('sin-decirlo')) expect(grabado('deshacer', id).codigoDeSalida).not.toBe(0);
    for (const id of lasDos('dicho')) expect(grabado('deshacer', id).salida).toBe('la de Corto\n');
  });

  it('pedir además el tamaño no arregla la que prohíbe los números con coma', () => {
    const { corto, otra } = SITUACIONES['sin-coma'];
    const conElTamano = une('&&', corto, { clase: 'suelta', pregunta: '≤ 4 bytes', linea: 11 });
    expect([pideTodoLoDe(conElTamano, otra), pideTodoLoDe(otra, conElTamano)]).toEqual([false, false]);
    for (const id of lasDos('sin-coma')) expect(grabado('deshacer', id).codigoDeSalida).not.toBe(0);
  });
});

describe('lo que tarda en comparar cuando hay muchas maneras', () => {
  const pareja = une(
    '||',
    { clase: 'suelta', pregunta: 'entero', linea: 5 },
    SITUACIONES['contra-entero'].otra,
  );
  const parejas = (cuantas: number): Condicion =>
    Array.from({ length: cuantas - 1 }).reduce<Condicion>((todas) => une('&&', todas, pareja), pareja);

  it('las maneras se doblan con cada pareja', () => {
    expect([1, 2, 14].map((cuantas) => manerasDe(parejas(cuantas)).length)).toEqual([2, 4, 16_384]);
  });

  it('lo que se cuenta es lo que se ha medido', () => {
    const filas = new Map(
      grabado('maneras', 'maneras')
        .salida.trim()
        .split('\n')
        .slice(1)
        .map((fila) => {
          const [cual = '', ...cifras] = fila.trim().split(/\s+/);
          return [cual, cifras.map(Number)] as const;
        }),
    );
    const [maneras, gcc = 0, clang = 0] = filas.get('con-14') ?? [];
    expect(maneras).toBe(16_384);
    expect(gcc).toBeLessThan(1.5);
    expect(clang).toBeGreaterThan(50);
    expect(filas.get('encerradas')?.at(-1)).toBeLessThan(1.5);
    expect(JSON.stringify(RELATOS['o'])).toContain('más de cincuenta veces');
  });
});
