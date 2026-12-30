import { describe, expect, test } from 'vitest';
import { probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { costeDeLanzar, cuantas, ventaja } from './instrumento.ts';
import type { Accion, Configuracion, Estado } from './instrumento.ts';

const { motor, escenarios } = costeDeLanzar;
probarMesa(costeDeLanzar);

const SEGUIR: Accion = { tipo: 'seguir' };
const FALLAR: Accion = { tipo: 'fallar' };
const tras = (configuracion: Configuracion, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => motor.reducir(estado, accion).estado, motor.iniciar(configuracion));
const veces = (cuantasVeces: number, accion: Accion): readonly Accion[] =>
  Array.from({ length: cuantasVeces }, () => accion);

describe('cien llamadas por paso', () => {
  test('si falla una de cada mil, la décima tanda trae la primera', () => {
    const { tandas } = tras({ niveles: 4, fallaCada: 1000 }, ...veces(20, SEGUIR));
    expect(tandas.flatMap(({ mal }, i) => (mal > 0 ? [[i + 1, mal]] : []))).toEqual([
      [10, 1],
      [20, 1],
    ]);
  });

  test('si falla una de cada cuarenta, en cada tanda fallan dos o tres', () => {
    const { tandas } = tras({ niveles: 4, fallaCada: 40 }, ...veces(4, SEGUIR));
    expect(tandas.map(({ mal }) => mal)).toEqual([2, 3, 2, 3]);
  });

  test('un fallo que pone el lector no adelanta los que tocan', () => {
    const estado = tras({ niveles: 4, fallaCada: 1000 }, ...veces(5, SEGUIR), FALLAR, ...veces(5, SEGUIR));
    expect(cuantas(estado)).toEqual({ bien: 999, mal: 2 });
    expect(estado.tandas.at(-1)).toEqual({ bien: 99, mal: 1 });
  });
});

describe('la ventaja', () => {
  test('sube 2000 con cada cien llamadas buenas, y con un fallo baja 22 060', () => {
    const configuracion = { niveles: 4, fallaCada: 0 };
    expect(ventaja(tras(configuracion, SEGUIR, SEGUIR))).toBe(4000);
    expect(ventaja(tras(configuracion, SEGUIR, SEGUIR, FALLAR))).toBe(4000 - 22_060);
  });

  test('con una de cada mil casi empatan, y con una de cada dos mil gana la excepción', () => {
    const al = (fallaCada: number): number => ventaja(tras({ niveles: 4, fallaCada }, ...veces(44, SEGUIR)));
    expect(al(1000)).toBe(-320);
    expect(al(2000)).toBe(43_840);
  });
});

describe('lo que se cuenta', () => {
  const contar = (configuracion: Configuracion, ...acciones: readonly Accion[]): string => {
    const ultima = acciones.at(-1) ?? SEGUIR;
    const [suceso] = motor.reducir(tras(configuracion, ...acciones.slice(0, -1)), ultima).sucesos;
    return suceso === undefined ? '' : motor.narrar(suceso).texto;
  };

  test('dice cuánto se ahorra, cuánto se pierde y quién va ganando', () => {
    expect(contar({ niveles: 4, fallaCada: 0 }, SEGUIR)).toBe(
      'Cien llamadas más, y todas van bien. En cada una la excepción se ahorra 20 instrucciones. La excepción lleva 2000 de ventaja.',
    );
    expect(contar({ niveles: 4, fallaCada: 0 }, SEGUIR, FALLAR)).toBe(
      'Ahora falla una. Lanzar cuesta 22\u202F060 instrucciones más que devolver un código, lo que se ahorra en 1103 llamadas buenas. Los códigos llevan 20\u202F060 de ventaja.',
    );
    expect(contar({ niveles: 4, fallaCada: 40 }, SEGUIR)).toMatch(
      /^Cien llamadas más, y fallan 2\. Cada vez/u,
    );
  });
});

test('la respuesta de cada pregunta sale de la cuenta', () => {
  const respuestas = escenarios.flatMap(({ configuracion, prediccion, comparar, horizonte }) => {
    if (prediccion === undefined) return [];
    const final = (cual: Configuracion) => ({
      estado: tras(cual, ...veces(horizonte, SEGUIR)),
      terminada: false,
    });
    const uno = final(configuracion);
    if (prediccion.segun === 'las-dos-historias') {
      return comparar === undefined
        ? []
        : [prediccion.opciones[prediccion.correcta([uno, final(comparar.configuracion)])]];
    }
    return [prediccion.opciones[prediccion.correcta([uno])]];
  });
  expect(respuestas).toEqual(['Casi empatan', 'Solo si está lejos']);
});

test('no se acaba nunca: siempre se puede llamar otra vez', () => {
  expect(motor.siguiente(tras({ niveles: 1, fallaCada: 0 }, SEGUIR, FALLAR))).toEqual(SEGUIR);
});
