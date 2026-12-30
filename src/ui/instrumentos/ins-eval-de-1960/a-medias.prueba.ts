import { describe, expect, it } from 'vitest';
import { mesaDelEval } from '#dominio/instrumentos/ins-eval-de-1960/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-eval-de-1960/motor.ts';
import { pilaDe } from '#dominio/instrumentos/ins-eval-de-1960/piezas.ts';
import { abreviar, aMedias } from './a-medias.ts';

const { motor, escenarios } = mesaDelEval;

/** Todos los estados de una escena, del principio al final. */
function historiaDe(id: string): readonly Estado[] {
  const escena = escenarios.find((una) => una.id === id);
  if (escena === undefined) throw new Error(`no está la escena ${id}`);
  return deConfiguracion(escena.configuracion);
}

function deConfiguracion(configuracion: Parameters<typeof motor.iniciar>[0]): readonly Estado[] {
  const estados = [motor.iniciar(configuracion)];
  for (let ultimo = estados[0]; ultimo !== undefined;) {
    const accion = motor.siguiente(ultimo);
    if (accion === null) break;
    ultimo = motor.reducir(ultimo, accion).estado;
    estados.push(ultimo);
  }
  return estados;
}

/** La pila como se lee, de la primera a la última: los valores entre corchetes y el hueco con un cuadro. */
const leer = (estado: Estado, letras = 60): readonly string[] =>
  pilaDe(estado).map((_, lugar) =>
    aMedias(estado, lugar, letras)
      .map(({ texto, como }) => (como === 'valor' ? `[${texto}]` : como === 'hueco' ? '▢' : texto))
      .join(''),
  );

describe('una expresión a medias', () => {
  it('cambia cada parte por su valor según se va sabiendo', () => {
    const llamada = '((LAMBDA (X Y) (CONS (CAR X) Y))';
    const pasos = historiaDe('una-llamada').map((estado) => leer(estado));
    expect(pasos.slice(1, 5)).toEqual([
      [`${llamada} '(A B) '(C D))`],
      [`${llamada} [(A B)] '(C D))`],
      [`${llamada} [(A B)] [(C D)])`],
      [`${llamada} [(A B)] [(C D)]) = ▢`, '(CONS (CAR X) Y)'],
    ]);
    expect(pasos.slice(5, 9).map((pila) => pila.slice(1))).toEqual([
      ['(CONS ▢ Y)', '(CAR X)'],
      ['(CONS ▢ Y)', '(CAR [(A B)])'],
      ['(CONS [A] Y)'],
      ['(CONS [A] [(C D)])'],
    ]);
    expect(pasos[9]).toEqual([`${llamada} [(A B)] [(C D)]) = [(A C D)]`]);
    expect(pasos[10]).toEqual([]);
  });

  it('de un COND enseña el caso que se mira y lo que ha dicho cada condición', () => {
    const pasos = historiaDe('se-llama-a-si-misma').map((estado) => leer(estado).at(1));
    expect(pasos.slice(4, 12)).toEqual([
      '(COND ((ATOM X) X) (T (FF (CAR X))))',
      '(COND (▢ X) (T (FF (CAR X))))',
      '(COND (▢ X) (T (FF (CAR X))))',
      '(COND ([NIL] X) (T (FF (CAR X))))',
      '(COND ([NIL] X) (T (FF (CAR X))))',
      '(COND ([NIL] X) ([T] (FF (CAR X))))',
      '(COND ([NIL] X) ([T] (FF (CAR X))))',
      '(COND ([NIL] X) ([T] ▢))',
    ]);
  });

  it('quien ha llamado a una función espera lo que dé, y quien no espera nada no tiene hueco', () => {
    for (const { id } of escenarios)
      for (const estado of historiaDe(id)) {
        const huecos = leer(estado).map((una) => una.split('▢').length - 1);
        expect(
          huecos.slice(0, -1).every((cuantos) => cuantos === 1),
          `${id}, paso ${estado.paso}`,
        ).toBe(true);
        expect(huecos.at(-1) ?? 0).toBe(0);
      }
  });

  it('cabe en las letras que se le den, acortando antes lo más largo', () => {
    const [, , , estado] = historiaDe('una-llamada');
    if (estado === undefined) throw new Error('faltan pasos');
    expect(leer(estado, 32)).toEqual(['((LAMBDA (X Y) …) [(A B)] [(C D)])']);
    for (const { id } of escenarios)
      for (const uno of historiaDe(id))
        for (const [lugar] of pilaDe(uno).entries()) {
          const texto = aMedias(uno, lugar, 28)
            .map((trozo) => trozo.texto)
            .join('');
          expect(texto.length, `${id}, paso ${uno.paso}: ${texto}`).toBeLessThanOrEqual(28);
        }
  });

  it('con más casos o más valores de los que caben, enseña solo por el que va', () => {
    const cuatro = "(COND ((EQ 'A 'B) 'UNO) ((EQ 'A 'C) 'DOS) ((EQ 'A 'A) 'TRES) ((EQ 'A 'D) 'CUATRO))";
    const pasos = (programa: string): readonly Estado[] =>
      deConfiguracion({ programa, definiciones: [], regla: 'quien-llama' });
    const vistos = pasos(cuatro).map((estado) => leer(estado, 27).at(0) ?? '');
    expect(vistos).toContain("(COND (▢ 'UNO) …)");
    expect(vistos).toContain("(COND … ([T] 'TRES) …)");
    const muchos = `((LAMBDA (A B C D E F G H I J K L) A) ${"'UNO ".repeat(12)})`;
    for (const estado of [...pasos(cuatro), ...pasos(muchos)])
      for (const [lugar] of pilaDe(estado).entries()) {
        const texto = aMedias(estado, lugar, 27)
          .map((trozo) => trozo.texto)
          .join('');
        expect(texto.length, texto).toBeLessThanOrEqual(27);
      }
  });

  it('una función se resume con sus parámetros', () => {
    const expresion = { car: 'LAMBDA', cdr: { car: 'NIL', cdr: { car: 'EQUIS-LARGA', cdr: 'NIL' } } };
    expect([30, 16, 5].map((letras) => abreviar(expresion, letras))).toEqual([
      '(LAMBDA () EQUIS-LARGA)',
      '(LAMBDA () …)',
      '…',
    ]);
  });
});
