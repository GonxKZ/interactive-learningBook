/** Las cifras de la lámina y los puntos del instrumento son los de las medidas guardadas. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { MEDIDOS } from '#dominio/instrumentos/ins-escalabilidad/escenarios.ts';
import lamina from '../contenido/laminas/lam-techo-de-esta-maquina/lamina.ts';

const Guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });

const salida = (ejemplo: string, paso: string): string => {
  const guardado = Guardado.parse(
    JSON.parse(readFileSync(`ejemplos/leyes-del-rendimiento/${ejemplo}/resultados.json`, 'utf8')),
  );
  return guardado.pasos.find(({ id }) => id === paso)?.salida ?? '';
};
/** El último número del primer renglón que empieza por eso. */
const ultimo = (texto: string, empieza: string): string =>
  (
    /[\d.]+$/u.exec(texto.split('\n').find((renglon) => renglon.startsWith(empieza)) ?? '')?.[0] ?? ''
  ).replace('.', ',');
const pieza = (id: string): string => JSON.stringify(lamina.piezas.find((una) => una.id === id));

describe('el tejado dibujado es el medido', () => {
  const colocar = salida('tejado', 'colocar');

  it.each([
    ['bucles/triada', 'triada  '],
    ['bucles/directa', 'triada directa'],
    ['bucles/escalar', 'producto escalar'],
    ['bucles/grado-16', 'grado 16'],
  ])('%s', (id, renglon) => {
    expect(pieza(id)).toContain(`${ultimo(colocar, renglon)} por ciclo`);
  });

  it('lo que lee un núcleo', () => {
    const lee = /lee ([\d.]+) bytes/u.exec(colocar)?.[1]?.replace('.', ',') ?? '';
    expect(pieza('tejado/memoria')).toContain(`${lee} bytes por ciclo`);
  });

  it.each([
    ['techos/de-uno', 'de uno en uno'],
    ['techos/de-cuatro', 'de 4 en 4'],
  ])('%s', (id, renglon) => {
    expect(pieza(id)).toContain(`${ultimo(salida('tejado', 'techos'), renglon)} cuentas por ciclo`);
  });
});

it('los puntos del instrumento son los de los totales compartidos', () => {
  const puntos = salida('hilos', 'totales').trim().split('\n');
  expect(MEDIDOS).toEqual(puntos.map((renglon) => Number(renglon.split(' ')[1])));
});
