/** Los anchos de la lámina de los gráficos de llamas salen de las pilas que se guardaron. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '../contenido/laminas/lam-grafico-de-llamas/lamina.ts';

const guardado = readFileSync('ejemplos/perfilar/perfilador/resultados.json', 'utf8');
const veces = (pila: string): number => {
  const [, cuantas] = new RegExp(String.raw`"main;${pila} (\d+)\\n`, 'u').exec(guardado) ??
    new RegExp(String.raw`\\nmain;${pila} (\d+)\\n`, 'u').exec(guardado) ?? ['', 'NaN'];
  return Number(cuantas);
};
const queEs = (id: string): string => lamina.piezas.find((pieza) => pieza.id === id)?.queEs ?? '';

describe('los dos gráficos de llamas', () => {
  const partes = ['avisos', 'cartas', 'noticias'] as const;
  const suyas = partes.map((cual) => veces(`leer_${cual};contar_palabras`));
  const total = suyas.reduce((suma, una) => suma + una, 0);

  it.each(partes.map((cual, i) => [cual, suyas[i] ?? NaN] as const))('el ancho de %s', (cual, cuantas) => {
    expect(queEs(`enteras/${cual}`)).toBe(`El ${Math.round((100 * cuantas) / total)} % de las muestras.`);
  });

  it('con -O2 a secas solo queda una pila', () => {
    expect(veces('contar_palabras')).toBeGreaterThan(1000);
  });
});
