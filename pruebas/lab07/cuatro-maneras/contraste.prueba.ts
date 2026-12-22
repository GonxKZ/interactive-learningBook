/**
 * El motor contra los lenguajes de verdad, con los programas de `historias.ts` y lo que `contrastar.ts` guardó
 * en `realidad.json`. Así se comprueba en cualquier máquina, aunque no tenga ningún compilador.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { crearHistoria, SEMILLA } from './historias.ts';
import type { Familia, Historia } from './historias.ts';
import { erroresDelMotor, registroDelMotor, sinOrden } from './registro.ts';

const registros = z.array(z.string());
const realidad = z
  .object({
    semilla: z.literal(SEMILLA),
    cpp: registros,
    java: registros,
    python: registros,
    rust: registros,
    c: registros,
    rechazos: registros,
    bloques: registros,
  })
  .parse(JSON.parse(readFileSync(new URL('realidad.json', import.meta.url), 'utf8')));

/** Los programas en los que el motor y la realidad no dicen lo mismo. */
const distintos = (
  familia: Familia,
  real: readonly string[],
  motor: (historia: Historia) => string,
): readonly number[] =>
  real.flatMap((suyo, numero) => (motor(crearHistoria(familia, numero)) === suyo ? [] : [numero]));

describe('el motor y los lenguajes de verdad', () => {
  it('hay programas de sobra, y de todas las clases', () => {
    const { cpp, java, python, rust, c, rechazos, bloques } = realidad;
    expect([cpp, java, python, rust, rechazos].map(({ length }) => length)).toEqual(Array(5).fill(2000));
    expect(c).toHaveLength(1000);
    expect(bloques).toHaveLength(2000);
    expect(bloques.filter((errores) => errores.includes('E0597')).length).toBeGreaterThan(200);
    expect(new Set(rechazos.join(' ').match(/E\d+/gu))).toEqual(new Set(['E0382', 'E0505', 'E0506']));
    expect(rechazos.filter((errores) => errores === '').length).toBeGreaterThan(200);
    expect(new Set(c.join(' ').match(/![udn]/gu))).toEqual(new Set(['!u', '!d', '!n']));
    expect(new Set(cpp.join(' ').match(/![udn]/gu))).toEqual(new Set(['!u', '!n']));
  });

  it('C++ destruye, devuelve y cuenta lo mismo, en la misma línea y en el mismo orden', () => {
    expect(distintos('comun', realidad.cpp, (historia) => registroDelMotor(historia, 'cpp'))).toEqual([]);
  });

  it('Rust rechaza los mismos programas con los mismos errores, y los demás hacen lo mismo', () => {
    const motor = (historia: Historia): string =>
      erroresDelMotor(historia) || registroDelMotor(historia, 'rust');
    expect(distintos('comun', realidad.rust, motor)).toEqual([]);
    expect(distintos('rust', realidad.rechazos, erroresDelMotor)).toEqual([]);
    expect(distintos('bloques', realidad.bloques, erroresDelMotor)).toEqual([]);
  });

  it.each(['java', 'python'] as const)('%s se lleva los mismos objetos en la misma línea', (lenguaje) => {
    const motor = (historia: Historia): string => sinOrden(registroDelMotor(historia, lenguaje));
    expect(distintos('comun', realidad[lenguaje].map(sinOrden), motor)).toEqual([]);
  });

  it('C devuelve lo mismo, pierde lo mismo y se equivoca en la misma línea', () => {
    expect(distintos('c', realidad.c, (historia) => registroDelMotor(historia, 'c'))).toEqual([]);
  });
});
