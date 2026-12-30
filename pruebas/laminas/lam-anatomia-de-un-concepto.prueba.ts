/** Cada situación de la lámina acaba como el programa con GCC y con Clang. Si no compila, falla en la misma línea. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { RELATOS } from '#contenido/laminas/lam-anatomia-de-un-concepto/relatos.ts';
import {
  comoAcaba,
  CONVERTIBLE,
  CREAR,
  DEL_CAPITULO,
  FIJOS,
  noSeCumple,
  SITUACIONES,
  TIPOS,
} from '#contenido/laminas/lam-anatomia-de-un-concepto/situaciones.ts';
import type { Cual } from '#contenido/laminas/lam-anatomia-de-un-concepto/situaciones.ts';

const EJEMPLO = 'ejemplos/conceptos/entrada';
const { pasos } = z
  .object({
    pasos: z.array(
      z.object({ id: z.string(), codigoDeSalida: z.number(), salida: z.string(), errores: z.string() }),
    ),
  })
  .parse(JSON.parse(readFileSync(`${EJEMPLO}/resultados.json`, 'utf8')));
const PROGRAMA = readFileSync(`${EJEMPLO}/situaciones.cpp`, 'utf8').split('\n');

function grabado(id: string) {
  const paso = pasos.find((uno) => uno.id === id);
  if (paso === undefined) throw new Error(`El ejemplo no tiene ningún paso «${id}»`);
  return paso;
}

/** El paso del ejemplo en el que está compilada cada una. */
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
  ['objetos-fijos', 'botes-fijos'],
];

/** El primer error del compilador, con la línea del programa a la que señala. */
function primerError(errores: string) {
  const [, linea = '', mensaje = ''] = /situaciones\.cpp:(\d+):\d+: error: (.*)/.exec(errores) ?? [];
  return { mensaje, linea: PROGRAMA[Number(linea) - 1] ?? '' };
}

describe('las situaciones de «Un concepto a la entrada de una plantilla»', () => {
  it('están compiladas todas', () => {
    expect(COMPILADA.map(([cual]) => cual)).toEqual(Object.keys(SITUACIONES));
  });

  it.each(COMPILADA.flatMap(([cual, paso]) => [paso, `${paso}-clang`].map((id) => [cual, id] as const)))(
    '«%s» acaba como el paso %s',
    (cual, id) => {
      const final = comoAcaba(SITUACIONES[cual]);
      const { codigoDeSalida, salida, errores } = grabado(id);
      if ('escribe' in final) {
        expect([codigoDeSalida, salida.trim()]).toEqual([0, final.escribe]);
        return;
      }
      expect(codigoDeSalida).not.toBe(0);
      const { mensaje, linea } = primerError(errores);
      const culpable = {
        'la llamada': `total(${SITUACIONES[cual].tipo.vector})`,
        crear: 'T suma{};',
        suma: 'suma = suma + uno;',
      }[final.falla];
      expect(linea).toContain(culpable);
      // En el cartel está lo que dice Clang.
      if (id.endsWith('-clang')) expect(mensaje).toContain(final.dice.join(' '));
    },
  );

  it.each(['tabla', 'tabla-clang'])('cada pregunta contesta lo mismo que en el paso %s', (id) => {
    const filas = grabado(id)
      .salida.trim()
      .split('\n')
      .map((fila) => fila.trim().split(/\s+/));
    const PREGUNTAS = [DEL_CAPITULO, CONVERTIBLE, FIJOS, CREAR];
    expect(filas).toEqual(
      TIPOS.map((tipo) => [
        tipo.nombre,
        ...PREGUNTAS.map((pregunta) => String(noSeCumple(tipo, pregunta) === null)),
      ]),
    );
  });

  it('los mensajes que se citan son los que ha escrito Clang', () => {
    const escrito = pasos.map(({ errores }) => errores).join('\n');
    const citados = RELATOS['error']?.apartados
      .flatMap(({ parrafos }) => parrafos)
      .flatMap((parrafo) => [...parrafo.matchAll(/`([^`]+)`/g)].map(([, mensaje = '']) => mensaje))
      .filter((mensaje) => /[a-z] [a-z]/.test(mensaje));
    expect(citados?.length).toBeGreaterThan(0);
    for (const mensaje of citados ?? []) expect(escrito).toContain(mensaje);
  });
});
