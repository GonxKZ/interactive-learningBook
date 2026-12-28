/** Lo que ponen las tarjetas de `lam-criterios-que-chocan` es lo que dieron los programas del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { LO_QUE_PIDE, PASOS } from '#contenido/laminas/lam-criterios-que-chocan/casos.ts';
import type { Criterio, Estado } from '#contenido/laminas/lam-criterios-que-chocan/casos.ts';
import lamina from '#contenido/laminas/lam-criterios-que-chocan/lamina.ts';

const RESULTADOS = z.object({
  pasos: z.array(z.object({ id: z.string(), salida: z.string(), errores: z.string() })),
});
/** Lo que escribió un programa, por la salida y por la de los errores. */
function dio(ejemplo: string, paso: string): string {
  const { pasos } = RESULTADOS.parse(JSON.parse(readFileSync(`ejemplos/${ejemplo}/resultados.json`, 'utf8')));
  const suyo = pasos.find(({ id }) => id === paso);
  if (suyo === undefined) throw new Error(`En ${ejemplo} no hay ningún paso «${paso}»`);
  return `${suyo.salida}\n${suyo.errores}`;
}
const delCapitulo = (ejemplo: string, paso: string): string =>
  dio(`criterios-de-diseno-de-lenguajes/${ejemplo}`, paso);

/** Lo que pone en la tarjeta de un criterio en un paso, seguido. */
function tarjeta(caso: string, paso: number, criterio: Criterio): string {
  const estado: Estado | undefined = PASOS[caso]?.[paso - 1];
  return (estado?.sube?.[criterio] ?? estado?.baja?.[criterio] ?? []).join(' ');
}

describe('los números de las tarjetas', () => {
  it('lo que cuesta mirar el índice y lo que pasa sin mirarlo', () => {
    const [con, sin] = [...delCapitulo('indices', 'cuenta').matchAll(/([\d.]+) instrucciones/gu)].map(
      ([, cuantas = '']) => cuantas.replace('.', ','),
    );
    expect(tarjeta('el-indice-de-mas', 1, 'hoare/codigo')).toBe(`${con ?? ''} por elemento`);
    expect(tarjeta('el-indice-de-mas', 2, 'hoare/codigo')).toBe(`${sin ?? ''} por elemento`);
    expect(tarjeta('el-indice-de-mas', 2, 'hoare/seguridad')).toBe(
      `contesta ${delCapitulo('indices', 'c').trim()}`,
    );
    const linea = /fuera\.rs:(\d+)/u.exec(delCapitulo('indices', 'rust'))?.[1] ?? '';
    expect(tarjeta('el-indice-de-mas', 1, 'hoare/seguridad')).toBe(`se para en la línea ${linea}`);
    expect(delCapitulo('indices', 'seguido').trim()).toBe('0');
  });

  it('C cree que veinte enteros son dos, y Rust suma los diez y los veinte', () => {
    expect(tarjeta('el-tamano-del-array', 2, 'hoare/seguridad')).toBe(
      `son 20 y cree que ${delCapitulo('tamano-en-el-tipo', 'olvida').split('\n')[0] ?? ''}`,
    );
    const [diez, veinte] = delCapitulo('tamano-en-el-tipo', 'trozo').split('\n');
    expect(tarjeta('el-tamano-del-array', 3, 'despues/crecer')).toBe(
      `suma ${diez ?? ''} y suma ${veinte ?? ''}`,
    );
  });

  it('el cuadrado de 2 + 3i', () => {
    expect(delCapitulo('complejos', 'enteros').trim()).toBe('-5 y 12');
    expect(tarjeta('los-enteros-complejos', 2, 'despues/ortogonalidad')).toBe('(2+3i)² es -5 + 12i');
  });

  it('los pases de LLVM con -O2', () => {
    const pases = /^\d+ pases/mu.exec(dio('optimizacion/niveles', 'cadena'))?.[0];
    expect(tarjeta('el-compilador-que-optimiza', 1, 'hoare/traduccion')).toBe(pases);
  });

  it('la lectura que se repite lee lo que tenía que leer', () => {
    expect(delCapitulo('interrumpida', 'falla')).toContain('read ha fallado');
    expect(delCapitulo('interrumpida', 'sigue')).toContain('«hola»');
    expect(tarjeta('la-senal-a-mitad', 2, 'hoare/sencillez')).toBe('lee «hola»');
  });
});

it('en la tarjeta de cada criterio caben sus renglones', () => {
  const tarjetas = Object.values(PASOS).flatMap((pasos) =>
    pasos.flatMap(({ sube, baja, igual }) =>
      [sube, baja, igual].flatMap((unas) => Object.values(unas ?? {})),
    ),
  );
  // Con más de once la letra sale más pequeña, y en un teléfono no se leería. Esta no se puede partir.
  expect(tarjetas.flat().filter((renglon) => renglon.length > 11)).toEqual(['x.multiply(y)']);
  expect(
    Object.values(LO_QUE_PIDE)
      .flat()
      .filter((renglon) => renglon.length > 10),
  ).toEqual([]);
});

it('en cada paso se mira la pieza de la que habla su texto', () => {
  expect(lamina.recorridos.map(({ id, pasos }) => [id, pasos.map(({ pieza }) => pieza)]).toSorted()).toEqual(
    Object.entries(PASOS)
      .map(([id, pasos]) => [id, pasos.map(({ mira }) => mira)])
      .toSorted(),
  );
});
