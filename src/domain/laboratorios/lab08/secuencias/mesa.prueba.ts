/** El contrato lo comprueba `pruebas/laboratorio`; aquí está lo que se lee en la mesa. */
import { describe, expect, it } from 'vitest';
import {
  guionDeEnsayos,
  guionDeMesa,
  guionDeOtrosFinales,
  guionDePiezas,
  idsQueSobran,
} from '../comun/_pruebas/guion.ts';
import { probarDeUnaVez } from '../comun/_pruebas/deUnaVez.ts';
import { lineasTocadas } from '../comun/memoria.ts';
import { rango } from '../comun/numeros.ts';
import { ensayos } from './_pruebas/ensayos.ts';
import { mesaDeSecuencias } from './mesa.ts';
import { LINEA, normalizar } from './modelo.ts';
import type { Forma, Operacion } from './modelo.ts';
import { montar, planear } from './planes.ts';

describe('lo que se lee en la mesa', () => {
  it('es lo que dice su guion', async () => {
    await expect(guionDeMesa(mesaDeSecuencias)).toMatchFileSnapshot('_pruebas/guion.txt');
  });

  it('cada pieza cuenta cómo está', async () => {
    await expect(guionDePiezas(mesaDeSecuencias)).toMatchFileSnapshot('_pruebas/piezas.txt');
  });

  it('las operaciones que no salen en ninguna escena también se cuentan', async () => {
    await expect(guionDeEnsayos(mesaDeSecuencias, ensayos)).toMatchFileSnapshot('_pruebas/ensayos.txt');
  });

  it('las respuestas cambian si las historias acaban de otra manera', async () => {
    await expect(guionDeOtrosFinales(mesaDeSecuencias)).toMatchFileSnapshot('_pruebas/otros-finales.txt');
  });

  it('solo existen las piezas que se enseñan', () => {
    expect(idsQueSobran(mesaDeSecuencias)).toEqual([]);
  });
});

probarDeUnaVez(mesaDeSecuencias, [
  { tipo: 'apuntar', posicion: 1 },
  { tipo: 'apuntar', posicion: 1 },
  { tipo: 'recorrer' },
  { tipo: 'recorrer' },
  { tipo: 'meter', valor: 4, posicion: 1 },
  { tipo: 'meter', valor: 4, posicion: 1 },
  { tipo: 'quitar', posicion: 1 },
  { tipo: 'anadir', valor: 3, cuantos: 1 },
  { tipo: 'anadir', valor: 3, cuantos: 9 },
]);

const secuencia = (forma: Partial<Forma>, n: number): Forma =>
  normalizar({
    estrategia: 'vector',
    crecimiento: 'doble',
    reserva: 0,
    barajada: false,
    principio: 32,
    inicial: rango(0, n),
    ...forma,
  });

/** Las líneas distintas que toca una operación sobre los números que hay al empezar. */
function lineasDe(forma: Forma, operacion: Operacion): number {
  const { pasos } = planear(montar(forma), operacion);
  return lineasTocadas(
    pasos.flatMap(({ accesos }) => accesos),
    LINEA,
  ).length;
}

/** Cuántos números se copian al añadir `cuantos` a un vector vacío, y si algún bloque reutiliza memoria. */
function alAnadir(crecimiento: Forma['crecimiento'], cuantos: number) {
  const { pasos, resultado } = planear(montar(secuencia({ crecimiento }, 0)), {
    tipo: 'anadir',
    valor: 0,
    cuantos,
  });
  return {
    copias: resultado.tipo === 'anadido' ? resultado.copias : 0,
    reutiliza: pasos.flatMap(({ hecho }) =>
      hecho.tipo === 'se-muda' && hecho.reutiliza ? [hecho.capacidad] : [],
    ),
  };
}

describe('lo que concluyen las escenas vale para algo más que sus números', () => {
  it.each([64, 256, 1024, 2048])('con %i números, la lista toca unas cuatro veces más líneas', (n) => {
    const vector = lineasDe(secuencia({ reserva: n }, n), { tipo: 'recorrer' });
    const seguida = lineasDe(secuencia({ estrategia: 'lista' }, n), { tipo: 'recorrer' });
    const barajada = lineasDe(secuencia({ estrategia: 'lista', barajada: true }, n), { tipo: 'recorrer' });
    // Sin la línea del propio objeto, que las dos tienen aparte.
    expect((seguida - 1) / (vector - 1)).toBeCloseTo(4, 0);
    expect(barajada).toBe(seguida);
  });

  it('al doblar se copia menos de dos veces lo que se añade, y sumando, cuatro veces más con el doble', () => {
    for (const cuantos of rango(1, 2049))
      if (
        cuantos % 97 === 0 ||
        Number.isInteger(Math.log2(cuantos)) ||
        Number.isInteger(Math.log2(cuantos - 1))
      )
        expect(alAnadir('doble', cuantos).copias).toBeLessThan(2 * cuantos);
    expect(alAnadir('doble', 2000).copias / alAnadir('doble', 1000).copias).toBeCloseTo(2, 1);
    expect(alAnadir('sumando', 2000).copias / alAnadir('sumando', 1000).copias).toBeCloseTo(4, 1);
  });

  it('al doblar ningún bloque cae sobre los anteriores; creciendo la mitad, sí', () => {
    expect(alAnadir('doble', 2048).reutiliza).toEqual([]);
    expect(alAnadir('medio', 2048).reutiliza).toEqual([3, 1066, 1599]);
  });

  it('al meter uno, la lista gana cerca del principio y el vector en todo lo demás', () => {
    const vector = secuencia({ reserva: 1024 }, 1000);
    const lista = secuencia({ estrategia: 'lista' }, 1000);
    const gana = (posicion: number): 'vector' | 'lista' =>
      lineasDe(vector, { tipo: 'meter', valor: 0, posicion }) <
      lineasDe(lista, { tipo: 'meter', valor: 0, posicion })
        ? 'vector'
        : 'lista';
    expect([0, 50, 100, 150].map(gana)).toEqual(['lista', 'lista', 'lista', 'lista']);
    expect([250, 400, 500, 750, 999].map(gana)).toEqual(['vector', 'vector', 'vector', 'vector', 'vector']);
  });
});
