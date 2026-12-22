import { readFileSync } from 'node:fs';
import { z } from 'zod';

const resultados = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });

/** Lo que escribió un programa del capítulo cuando se ejecutó de verdad. */
export function salidaDe(ejemplo: string, paso: string): string {
  const archivo = readFileSync(`ejemplos/formas-de-llegar-a-un-objeto/${ejemplo}/resultados.json`, 'utf8');
  const encontrado = resultados.parse(JSON.parse(archivo)).pasos.find(({ id }) => id === paso);
  if (encontrado === undefined) throw new Error(`«${ejemplo}» no tiene ningún paso «${paso}»`);
  return encontrado.salida;
}
