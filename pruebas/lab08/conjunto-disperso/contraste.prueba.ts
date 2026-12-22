/**
 * El motor hace los mismos accesos que el programa en C++, en el mismo orden y a los mismos bytes.
 *
 * `resultados.json` guarda la huella de lo que grabó lackey en cada caso (ver `generar.ts`). Aquí se
 * repiten los casos con el motor, sin compilador ni Valgrind.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { esquemaDeContraste } from '../comun/esquema.ts';
import { huella } from '../comun/huella.ts';
import { SEMILLA, generarCasos } from './casos.ts';
import { observarMotor } from './observar.ts';

const guardado = esquemaDeContraste.parse(
  JSON.parse(readFileSync(new URL('resultados.json', import.meta.url), 'utf8')),
);

describe(`el conjunto disperso contra ${guardado.compilador} y ${guardado.herramienta}`, () => {
  it('coincide acceso por acceso en todos los casos', () => {
    expect(guardado.semilla).toBe(SEMILLA);
    const casos = generarCasos(guardado.casos);
    const observados = casos.map(observarMotor);
    expect(observados.flat()).toHaveLength(guardado.operaciones);
    expect(observados.flat().reduce((suma, { accesos }) => suma + accesos.length, 0)).toBe(guardado.accesos);
    const distintos = observados.flatMap((observado, caso) =>
      huella(observado) === guardado.huellas[caso] ? [] : [caso],
    );
    expect(distintos).toEqual([]);
  });
});
