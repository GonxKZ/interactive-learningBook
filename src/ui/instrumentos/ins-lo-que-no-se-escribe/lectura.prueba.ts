import { describe, expect, it } from 'vitest';
import {
  LENGUAJES,
  OPERACIONES,
  PROGRAMAS,
} from '#dominio/instrumentos/ins-lo-que-no-se-escribe/programas.ts';
import { calladasDe, tramosDe } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/texto.ts';
import { leer, renglonDe } from './lectura.ts';

const cada = LENGUAJES.map((lenguaje) => [lenguaje, PROGRAMAS[lenguaje]] as const);

describe.each(cada)('el programa en %s', (_, programa) => {
  it('se lee entero, sin perder ni añadir una letra, sea cual sea la operación', () => {
    for (const operacion of [null, ...OPERACIONES]) {
      const texto = leer(programa, operacion, true)
        .map(({ trozos }) => trozos.map((trozo) => trozo.texto).join(''))
        .join('\n');
      expect(texto).toBe(programa.texto.trimEnd());
    }
  });

  it('marca lo que se ejecuta donde dice el motor', () => {
    for (const operacion of OPERACIONES) {
      const tramos = tramosDe(programa, operacion);
      const marcados = leer(programa, operacion, false).filter(({ trozos }) =>
        trozos.some(({ ahora }) => ahora),
      );
      for (const { linea, lineaFinal } of tramos)
        expect(marcados.some(({ numero }) => numero >= linea && numero <= lineaFinal)).toBe(true);
      for (const { numero } of marcados)
        expect(tramos.some(({ linea, lineaFinal }) => numero >= linea && numero <= lineaFinal)).toBe(true);
    }
  });

  it('cada operación tiene su seña en un renglón y en ninguno más', () => {
    const senas = leer(programa, null, false).flatMap(({ operaciones }) => operaciones);
    expect(senas.toSorted()).toEqual([...OPERACIONES].toSorted());
    for (const operacion of OPERACIONES)
      expect(
        leer(programa, null, false).find(({ operaciones }) => operaciones.includes(operacion))?.numero,
      ).toBe(renglonDe(programa, operacion));
  });

  it('escribe todo lo que calla, y nada si no se le pide', () => {
    const calladas = leer(programa, null, true).flatMap((renglon) => renglon.calladas);
    const deVerdad = OPERACIONES.flatMap((una) => calladasDe(programa, una).map(({ id }) => `${una}/${id}`));
    expect(calladas.map(({ id }) => id).toSorted()).toEqual(deVerdad.toSorted());
    expect(calladas.every(({ dice }) => dice !== '' && !dice.includes('\n'))).toBe(true);
    expect(leer(programa, null, false).flatMap((renglon) => renglon.calladas)).toEqual([]);
  });
});

describe('una apostilla', () => {
  it('se enciende cuando le toca a su operación', () => {
    const encendidas = leer(PROGRAMAS.cpp, 'sumar', true)
      .flatMap(({ calladas }) => calladas)
      .filter(({ ahora }) => ahora);
    expect(encendidas).toHaveLength(calladasDe(PROGRAMAS.cpp, 'sumar').length);
    expect(encendidas[0]?.dice).toContain('this->');
  });
});
