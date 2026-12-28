/** Lo que se aparta un reloj y lo que se equivoca cada pregunta, contra lo que imprimen los programas del capítulo. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  ENTRE_MENSAJES,
  PREGUNTAS,
  seAparta,
  seEquivoca,
} from '#dominio/instrumentos/ins-relojes-que-derivan/relojes.ts';

const RESULTADOS = readFileSync('ejemplos/relojes-logicos/hora/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);
const numero = (texto = ''): number => Number(texto.replace(',', '.').replace('−', '-'));

it.each([1, 20, 50, 100])('%i ppm: lo que se aparta en una hora es lo de la tabla', (deriva) => {
  const [, enUnaHora] = new RegExp(`${deriva} ppm +([\\d,]+) ms`, 'u').exec(RESULTADOS) ?? [];
  expect(seAparta(deriva, 60)).toBeCloseTo(numero(enUnaHora));
});

it('las ocho preguntas son las de `ntp.py`, con sus errores', () => {
  const filas = [
    ...RESULTADOS.matchAll(/([\d,]+) +([\d,]+) \| +([\d,]+) +([\d,]+) +([+-][\d,]+) +([\d,]+)/gu),
  ];
  expect(filas).toHaveLength(PREGUNTAS.length);
  filas.forEach(([, ida, vuelta, , , error], i) => {
    const pregunta = PREGUNTAS[i] ?? { ida: NaN, vuelta: NaN };
    expect([pregunta.ida, pregunta.vuelta]).toEqual([numero(ida), numero(vuelta)]);
    // Aquí se parte de lo impreso, que ya está redondeado.
    expect(Math.abs(seEquivoca(pregunta) - numero(error))).toBeLessThan(0.11);
  });
});

it('en el foro, entre una cosa y la siguiente pasa lo que dice el capítulo', () => {
  const capitulo = readFileSync('contenido/v7/relojes-logicos.mdx', 'utf8');
  expect(ENTRE_MENSAJES).toBe(10);
  expect(capitulo).toContain('Los sucesos del foro estaban a diez milésimas unos de otros.');
});
