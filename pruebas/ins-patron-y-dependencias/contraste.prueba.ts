/** Las dos tuberías acaban cuando dice `tuberia.py`, y los saltos van de foto en foto como en `saltos.cpp`. */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  acabaEn,
  GRAFOS,
  NOCHE,
  TARDA,
  unoSolo,
} from '#dominio/instrumentos/ins-patron-y-dependencias/patrones.ts';

const resultados = (cual: string): string =>
  readFileSync(`ejemplos/patrones-paralelos/${cual}/resultados.json`, 'utf8').replaceAll('\\n', '\n');

it('un hilo en cada etapa acaba en 39, y con tres buscando, en 19', () => {
  const [una, tres] = [...resultados('tuberia').matchAll(/acaba en (\d+), y uno solo tardaría (\d+)/gu)].map(
    ([, acaba, solo]) => ({ acaba: Number(acaba), solo: Number(solo) }),
  );
  expect({ acaba: acabaEn('tuberia', 3), solo: unoSolo('tuberia') }).toEqual(una);
  expect({ acaba: acabaEn('tuberia-ancha', 5), solo: unoSolo('tuberia-ancha') }).toEqual(tres);
});

it('cada etapa tarda lo que dice el programa', () => {
  const programa = readFileSync('ejemplos/patrones-paralelos/tuberia/tuberia.py', 'utf8');
  expect(programa).toContain(
    `TARDA = {"leer": ${TARDA.leer}, "buscar": ${TARDA.buscar}, "guardar": ${TARDA.guardar}}`,
  );
});

it('en cada vuelta, cada foto pregunta a la que tenía apuntada en la anterior', () => {
  // La primera es «al empezar», y la de después de cada salto es la que se usa en el siguiente.
  const vueltas = [...resultados('saltos').matchAll(/(?:al empezar|salto \d) +(.*)$/gmu)].map(
    ([, fila = '']) =>
      new Map([...fila.matchAll(/([A-H])→([A-H-])/gu)].map(([, de = '', a = '']) => [de, a])),
  );
  GRAFOS.saltos.forEach(({ dice, fila, necesita }) => {
    if (fila === 0) return;
    const pregunta = necesita.map((antes) => GRAFOS.saltos[antes]?.dice).filter((otra) => otra !== dice);
    const apunta = vueltas[fila]?.get(dice);
    expect(pregunta, `${dice} en el salto ${fila + 1}`).toEqual(apunta === '-' ? [] : [apunta]);
  });
  expect(vueltas).toHaveLength(4);
  expect(NOCHE).toHaveLength(8);
});
