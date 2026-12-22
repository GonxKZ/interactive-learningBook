/**
 * Lo que se ha medido fuera del motor: las instrucciones que emite Clang (`traducir.ts`) y lo que hacen en
 * una máquina los programas compilados con GCC (`ejecutar.ts`). Aquí se comprueba contra lo guardado.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { explorar } from '#dominio/laboratorios/lab09/intercalar/exploracion.ts';
import { instruccionEn } from '#dominio/laboratorios/lab09/intercalar/traduccion.ts';
import { PUBLICADOS } from './publicados.ts';
import { claveDe, OPERACIONES, PROGRAMA } from './traducir.ts';

const leer = (archivo: string): unknown =>
  JSON.parse(readFileSync(new URL(`resultados/${archivo}`, import.meta.url), 'utf8'));

/** Lo que hay en un dato siguiendo unas claves; `undefined` si se acaba antes. */
const dentro = (dato: unknown, ...claves: readonly string[]): unknown =>
  claves.reduce<unknown>(
    (actual, clave) =>
      typeof actual === 'object' && actual !== null ? new Map(Object.entries(actual)).get(clave) : undefined,
    dato,
  );

/** De `lock xaddl %eax, (%rcx)` a `lock xadd`, y de `ldaxr w9, [x8]; stxr w10, w9, [x8]` a `ldaxr … stxr`. */
const soloNombres = (instrucciones: unknown): string =>
  String(instrucciones)
    .split('; ')
    .map((una) => una.replace(/^(dmb \w+|(?:lock )?[a-z]+?)l?(?: .*)?$/u, '$1'))
    .join(' … ');

describe('la traducción a instrucciones', () => {
  const guardado = leer('instrucciones.json');

  it.each(OPERACIONES.map((operacion) => ({ clave: claveDe(operacion), operacion })))(
    'de «$clave» es la que emite Clang',
    ({ clave, operacion }) => {
      for (const maquina of ['x86', 'armv8'] as const) {
        const emitida = soloNombres(dentro(guardado, 'operaciones', clave, maquina));
        expect(instruccionEn(maquina, PROGRAMA, operacion) ?? '', maquina).toBe(emitida);
      }
    },
  );
});

describe('las ejecuciones en una máquina de verdad', () => {
  const guardado = leer('ejecuciones.json');

  it('no se salen nunca de lo que permiten C++ y x86-TSO', () => {
    expect(guardado).toMatchObject({ fueraDeCpp: [], fueraDeX86: [] });
    expect(dentro(guardado, 'finalesObservados')).toBeGreaterThan(200);
  });

  it('con ThreadSanitizer avisan cuando el motor dice que hay una carrera, y se callan cuando no', () => {
    expect(guardado).toHaveProperty('threadSanitizer.sinCarreraYAvisa', 0);
    expect(guardado).toHaveProperty('threadSanitizer.conCarreraYCalla', 0);
    expect(dentro(guardado, 'threadSanitizer', 'conCarreraYAvisa')).toBeGreaterThan(5);
  });

  it('de las pruebas clásicas, están entre los finales que da hoy el motor', () => {
    const clasicas = dentro(guardado, 'clasicas');
    if (!Array.isArray(clasicas)) throw new Error('no hay pruebas clásicas guardadas');
    for (const una of clasicas) {
      const nombre = dentro(una, 'nombre');
      const programa = PUBLICADOS.find((otro) => otro.nombre === nombre)?.programa;
      if (programa === undefined) throw new Error(`falta el programa de «${String(nombre)}»`);
      const observados = Object.keys(dentro(una, 'observados') ?? {});
      expect(explorar(programa, 'cpp')?.finales, String(nombre)).toEqual(expect.arrayContaining(observados));
      expect(explorar(programa, 'x86')?.finales, String(nombre)).toEqual(expect.arrayContaining(observados));
    }
  });
});
