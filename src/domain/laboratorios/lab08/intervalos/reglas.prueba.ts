/** Las dos reglas de la mesa, con estructuras rotas a propósito: cada una tiene que notar lo suyo. */
import { describe, expect, it } from 'vitest';
import { escribirMemoria, leerMemoria } from '../comun/grabadora.ts';
import { rango } from '../comun/numeros.ts';
import { mesaDeIntervalos } from './mesa.ts';
import { NOTA, casillasDe, cubre, direccionDe } from './modelo.ts';
import type { Estrategia, Operacion } from './modelo.ts';
import { motivoParaNoHacer } from './planes.ts';
import type { Estado } from './tipos.ts';

const { motor, escenarios } = mesaDeIntervalos;
const [{ configuracion }] = escenarios;
const TODAS = ['array', 'prefijos', 'fenwick', 'segmentos', 'notas'] as const;
const RESPUESTA = 'cada respuesta es la suma de los elementos que se piden';
const CASILLA = 'cada casilla guarda la suma de sus elementos, contando las notas de encima';

const PROGRAMA: readonly Operacion[] = [
  { tipo: 'anadir', desde: 1, hasta: 8, cuanto: 5 },
  { tipo: 'preguntar', desde: 2, hasta: 7, cuanto: 0 },
];

/** La estructura con ocho números, después de añadir 5 a todos y de preguntar por seis. */
const acabada = (estrategia: Estrategia): Estado =>
  motor.reducir(
    motor.reducir(
      motor.iniciar({
        ...configuracion,
        estrategia,
        inicial: [3, 1, 4, 1, 5, 9, 2, 6],
        programa: PROGRAMA,
      }),
      { tipo: 'terminar' },
    ).estado,
    { tipo: 'terminar' },
  ).estado;

const conMas = (estado: Estado, direccion: number): Estado => {
  const memoria = leerMemoria(estado.datos.memoria);
  const cambiada = { ...memoria, [direccion]: (memoria[direccion] ?? 0) + 1 };
  return { ...estado, datos: { ...estado.datos, memoria: escribirMemoria(cambiada) } };
};

const rotas = (estado: Estado): readonly string[] =>
  motor.invariantes.flatMap(({ nombre, seCumple }) => (seCumple(estado) ? [] : [nombre]));

describe.each(TODAS)('las reglas en %s', (estrategia) => {
  const estado = acabada(estrategia);
  const { forma } = estado.datos;

  it('se cumplen cuando está bien hecha', () => {
    expect(estado.terminadas).toHaveLength(2);
    expect(rotas(estado)).toEqual([]);
  });

  it('notan un uno de más en cualquier casilla que sume algo', () => {
    for (const casilla of rango(0, casillasDe(forma)).filter((una) => cubre(forma, una) !== null))
      expect(rotas(conMas(estado, direccionDe(forma, casilla)))).toEqual([CASILLA]);
  });

  it('notan una respuesta que no es', () => {
    const terminadas = estado.terminadas.map((una) =>
      una.resultado.tipo === 'suma'
        ? { ...una, resultado: { ...una.resultado, valor: una.resultado.valor + 1 } }
        : una,
    );
    expect(rotas({ ...estado, terminadas })).toEqual([RESPUESTA]);
  });
});

it('una nota de más se nota si tiene a alguien debajo', () => {
  const estado = acabada('notas');
  const { forma } = estado.datos;
  for (const casilla of [1, 2, 3, 4, 5, 6, 7])
    expect(rotas(conMas(estado, direccionDe(forma, casilla) + NOTA))).toEqual([CASILLA]);
});

describe('lo que no se puede pedir', () => {
  const { datos } = acabada('fenwick');
  it.each([
    [{ tipo: 'preguntar', desde: 0, hasta: 3, cuanto: 0 }, 'no-existe'],
    [{ tipo: 'preguntar', desde: 1, hasta: 9, cuanto: 0 }, 'no-existe'],
    [{ tipo: 'preguntar', desde: 1.5, hasta: 3, cuanto: 0 }, 'no-existe'],
    [{ tipo: 'preguntar', desde: 4, hasta: 3, cuanto: 0 }, 'al-reves'],
    [{ tipo: 'preguntar', desde: 8, hasta: 8, cuanto: 0 }, null],
    [{ tipo: 'preguntar', desde: 1, hasta: 8, cuanto: 0.5 }, null],
    [{ tipo: 'anadir', desde: 1, hasta: 8, cuanto: 0 }, 'nada-que-anadir'],
    [{ tipo: 'anadir', desde: 1, hasta: 8, cuanto: 0.5 }, 'cuanto-raro'],
    [{ tipo: 'anadir', desde: 1, hasta: 8, cuanto: -3 }, null],
  ] as const)('%o: %s', (operacion, motivo) => {
    expect(motivoParaNoHacer(datos, operacion)).toBe(motivo);
  });
});
