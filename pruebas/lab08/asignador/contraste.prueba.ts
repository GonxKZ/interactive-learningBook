/** El modelo del asignador deja cada trozo donde lo dejó el `malloc` de la máquina (ver `generar.ts`). */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { huellaDeTexto } from '../comun/huella.ts';
import { SEMILLA, generarCasos, posicionesDelMotor } from './casos.ts';

const guardado = z
  .object({
    biblioteca: z.string().includes('GLIBC'),
    compilador: z.string().startsWith('g++'),
    semilla: z.literal(SEMILLA),
    casos: z.number().int().min(1000),
    ordenes: z.number().int().positive(),
    distintos: z.literal(0),
    huellas: z.array(z.string()),
  })
  .parse(JSON.parse(readFileSync(new URL('resultados.json', import.meta.url), 'utf8')));

describe(`el asignador contra ${guardado.biblioteca}`, () => {
  it('deja cada trozo en el mismo sitio, petición a petición', () => {
    const casos = generarCasos(guardado.casos);
    expect(casos.reduce((suma, caso) => suma + caso.length, 0)).toBe(guardado.ordenes);
    const distintos = casos.flatMap((caso, orden) =>
      huellaDeTexto(posicionesDelMotor(caso).join(' ')) === guardado.huellas[orden] ? [] : [orden],
    );
    expect(distintos).toEqual([]);
  });
});
