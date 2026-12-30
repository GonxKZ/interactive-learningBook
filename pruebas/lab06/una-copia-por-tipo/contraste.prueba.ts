/**
 * La mesa frente a los compiladores de verdad. `medir.ts` guarda lo que dan; aquí se calcula lo mismo con
 * el modelo y se compara, sin necesidad de tenerlos instalados.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  COPIAS_DE_CPP,
  COPIAS_DE_RUST,
  DESCRIPTOR_DE_JAVA,
  METODO_DE_JAVA,
} from '#dominio/laboratorios/lab06/una-copia-por-tipo/copias.ts';
import { CASOS, SEMILLA } from './casos.ts';
import { proyectoDe } from './modelo.ts';

const lista = z.array(z.string());
const medidas = z
  .object({
    semilla: z.number(),
    herramientas: lista,
    proyectos: z.array(z.object({ archivos: lista, programa: lista, rust: lista, java: lista })),
    copias: z.record(z.string(), z.object({ bytes: z.number(), instrucciones: lista })),
    metodo: z.object({ bytes: z.number(), descriptor: z.string(), instrucciones: lista }),
  })
  .parse(JSON.parse(readFileSync(new URL('medidas.json', import.meta.url), 'utf8')));

describe('las copias que escriben los compiladores', () => {
  it('son las de la mesa en cuarenta proyectos al azar', () => {
    expect(medidas.semilla).toBe(SEMILLA);
    expect(medidas.proyectos).toEqual(CASOS.map(proyectoDe));
  });

  it.each([...Object.values(COPIAS_DE_CPP), ...Object.values(COPIAS_DE_RUST)])(
    '$simbolo tiene esas instrucciones y ocupa $bytes bytes',
    ({ simbolo, bytes, instrucciones }) => {
      const medida = medidas.copias[simbolo];
      expect(medida?.bytes).toBe(bytes);
      if (instrucciones !== null) expect(medida?.instrucciones).toEqual(instrucciones);
    },
  );

  it('en Java hay un método con ese descriptor y ese bytecode', () => {
    expect(medidas.metodo).toEqual({ ...METODO_DE_JAVA, descriptor: DESCRIPTOR_DE_JAVA });
  });
});
