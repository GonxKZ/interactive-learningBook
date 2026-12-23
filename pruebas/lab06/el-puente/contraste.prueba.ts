/**
 * La mesa frente a `javac` y la máquina virtual. `medir.ts` guarda lo que dan; aquí se calcula lo mismo con
 * el modelo y se compara, sin necesidad de tener un JDK.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CASOS, LINEAS, SEMILLA } from './casos.ts';
import { ejecucionDelModelo, lineaDelModelo } from './modelo.ts';

const lista = z.array(z.string());
const medidas = z
  .object({ semilla: z.number(), herramienta: z.string(), lineas: lista, ejecuciones: z.array(lista) })
  .parse(JSON.parse(readFileSync(new URL('medidas.json', import.meta.url), 'utf8')));

describe('las líneas de la mesa', () => {
  it('se compilan como lo hace `javac`, o dan su mismo error', () => {
    expect(LINEAS.map(lineaDelModelo)).toEqual(medidas.lineas);
  });

  it('acaban como en la máquina virtual, con puentes y sin ellos', () => {
    expect(medidas.semilla).toBe(SEMILLA);
    expect(CASOS.map(ejecucionDelModelo)).toEqual(medidas.ejecuciones);
  });
});
