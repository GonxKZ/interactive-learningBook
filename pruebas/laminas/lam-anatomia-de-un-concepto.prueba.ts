/** Cada situación de la lámina acaba como el programa con GCC y con Clang. Si no compila, falla en la misma línea. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { RELATOS } from '#contenido/laminas/lam-anatomia-de-un-concepto/relatos.ts';
import {
  comoAcaba,
  COMO_EL_CUERPO,
  CONVERTIBLE,
  CREAR,
  DEL_CAPITULO,
  JARRA,
  LAS_TRES,
  LOS_DOS_FIJOS,
  noSeCumple,
  SITUACIONES,
  TIPOS,
} from '#contenido/laminas/lam-anatomia-de-un-concepto/situaciones.ts';
import type { Cual, Situacion } from '#contenido/laminas/lam-anatomia-de-un-concepto/situaciones.ts';

const RESULTADOS = z.object({
  pasos: z.array(
    z.object({ id: z.string(), codigoDeSalida: z.number(), salida: z.string(), errores: z.string() }),
  ),
});
/** Los de un ejemplo, cada uno con el programa del que ha salido. */
function losDe(ejemplo: string, archivo: string) {
  const lee = (cual: string) => readFileSync(`ejemplos/conceptos/${ejemplo}/${cual}`, 'utf8');
  const programa = lee(archivo).split('\n');
  return RESULTADOS.parse(JSON.parse(lee('resultados.json'))).pasos.map((paso) => ({ ...paso, programa }));
}
/** Lo que pasa al preguntar, y lo que pasa al corregir la pregunta. */
const PASOS = [...losDe('entrada', 'situaciones.cpp'), ...losDe('corregir', 'corregir.cpp')];

function grabado(id: string) {
  const paso = PASOS.find((uno) => uno.id === id);
  if (paso === undefined) throw new Error(`Los ejemplos no tienen ningún paso «${id}»`);
  return paso;
}

/** El paso en el que está compilada cada una. */
const COMPILADA: readonly (readonly [Cual, paso: string])[] = [
  ['preguntar-por-compra', 'compras'],
  ['preguntar-por-int', 'enteros'],
  ['dos-nombres', 'textos'],
  ['dos-punteros', 'punteros'],
  ['un-short', 'cortos'],
  ['con-convertible', 'cortos-convertible'],
  ['sin-concepto', 'sin-concepto'],
  ['no-pide-nada', 'nada'],
  ['hay-otra', 'otra'],
  ['no-se-puede-crear', 'medidas'],
  ['pedir-que-se-cree', 'medidas-crear'],
  ['hay-que-cambiarlos', 'botes'],
  ['como-el-cuerpo', 'botes-como-el-cuerpo'],
  ['no-se-puede-guardar', 'bonos-las-tres'],
];

/** El primer error del compilador, con la línea del programa a la que señala. */
function primerError({ errores, programa }: ReturnType<typeof grabado>) {
  const [, linea = '', mensaje = ''] = /\.cpp:(\d+):\d+: error: (.*)/.exec(errores) ?? [];
  return { mensaje, linea: programa[Number(linea) - 1] ?? '' };
}

/** Lo mismo que ha hecho el programa grabado: lo que escribe o, si no compila, la línea a la que culpa. */
function acabaComo(situacion: Situacion, id: string): void {
  const final = comoAcaba(situacion);
  const paso = grabado(id);
  if ('escribe' in final) {
    expect([paso.codigoDeSalida, paso.salida.trim()]).toEqual([0, final.escribe]);
    return;
  }
  expect(paso.codigoDeSalida).not.toBe(0);
  const { mensaje, linea } = primerError(paso);
  const culpable = {
    'la llamada': `total(${situacion.tipo.vector})`,
    crear: 'T suma{};',
    suma: 'suma = suma + uno;',
  }[final.falla];
  expect(linea).toContain(culpable);
  // En el cartel está lo que dice Clang.
  if (id.endsWith('-clang')) expect(mensaje).toContain(final.dice.join(' '));
}
const conLosDos = (paso: string): readonly string[] => [paso, `${paso}-clang`];

describe('las situaciones de «Un concepto a la entrada de una plantilla»', () => {
  it('están compiladas todas', () => {
    expect(COMPILADA.map(([cual]) => cual)).toEqual(Object.keys(SITUACIONES));
  });

  it.each(COMPILADA.flatMap(([cual, paso]) => conLosDos(paso).map((id) => [cual, id] as const)))(
    '«%s» acaba como el paso %s',
    (cual, id) => {
      acabaComo(SITUACIONES[cual], id);
    },
  );

  it.each(conLosDos('jarras'))('la jarra, que solo se cuenta, acaba como el paso %s', (id) => {
    acabaComo({ tipo: JARRA, pide: COMO_EL_CUERPO }, id);
  });

  it.each(conLosDos('cortos-no-cabe'))('la suma que no cabe sale como se cuenta, sin avisos, en %s', (id) => {
    const { salida, errores } = grabado(id);
    expect([salida.trim(), errores]).toEqual(['-30536', '']);
    expect(JSON.stringify(RELATOS['concepto/resultado'])).toContain('sale −30\u202F536');
  });

  it.each(['tabla', 'tabla-clang'])('cada pregunta contesta lo mismo que en el paso %s', (id) => {
    const filas = grabado(id)
      .salida.trim()
      .split('\n')
      .map((fila) => fila.trim().split(/\s+/));
    const PREGUNTAS = [DEL_CAPITULO, CONVERTIBLE, COMO_EL_CUERPO, LOS_DOS_FIJOS, CREAR, LAS_TRES];
    expect(filas).toEqual(
      TIPOS.map((tipo) => [
        tipo.nombre,
        ...PREGUNTAS.map((pregunta) => String(noSeCumple(tipo, pregunta) === null)),
      ]),
    );
  });

  it('los mensajes que se citan son los que ha escrito Clang', () => {
    const escrito = PASOS.map(({ errores }) => errores).join('\n');
    const citados = RELATOS['error']?.apartados
      .flatMap(({ parrafos }) => parrafos)
      .flatMap((parrafo) => [...parrafo.matchAll(/`([^`]+)`/g)].map(([, mensaje = '']) => mensaje))
      .filter((mensaje) => /[a-z] [a-z]/.test(mensaje));
    expect(citados?.length).toBeGreaterThan(0);
    for (const mensaje of citados ?? []) expect(escrito).toContain(mensaje);
  });
});
