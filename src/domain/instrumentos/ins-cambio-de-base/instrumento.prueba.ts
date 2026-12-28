import { describe, expect, it } from 'vitest';
import type { EstadoDeBase } from './estado.ts';
import { deCuatroEnCuatro, elMismoByte, instrumento, porRestos } from './instrumento.ts';
import { motor } from './motor.ts';
import { enDecimal, enHexadecimal, leer } from './representacion.ts';

function correr(estado: EstadoDeBase, pasos: number): readonly [EstadoDeBase, number] {
  const accion = pasos === 0 ? null : motor.siguiente(estado);
  if (accion === null) return [estado, 0];
  const [final, dados] = correr(motor.reducir(estado, accion).estado, pasos - 1);
  return [final, dados + 1];
}

describe('las escenas del cambio de base', () => {
  it('son las tres que nombra el capítulo', () => {
    expect(instrumento.escenarios.map(({ id }) => id)).toEqual([
      'por-restos',
      'de-cuatro-en-cuatro',
      'el-mismo-byte',
    ]);
    expect(instrumento.ficha.id).toBe(motor.id);
  });

  it('acaban antes de su horizonte y se imprimen el principio y el final', () => {
    for (const { configuracion, horizonte, fotogramas } of instrumento.escenarios) {
      const [final, pasos] = correr(motor.iniciar(configuracion), horizonte);
      expect(motor.siguiente(final)).toBeNull();
      expect(fotogramas[0]).toBe(0);
      expect(fotogramas.at(-1)).toBe(pasos);
    }
  });

  it('dividiendo, también acaba el número más grande que cabe en un byte', () => {
    const [final] = correr(motor.iniciar({ ...porRestos.configuracion, patron: 255 }), porRestos.horizonte);
    expect(motor.siguiente(final)).toBeNull();
  });

  it('parten de los números de los que habla el texto', () => {
    expect(enDecimal(porRestos.configuracion.patron)).toBe('77');
    const { patron, anchura } = deCuatroEnCuatro.configuracion;
    expect(enHexadecimal(patron, anchura)).toBe('0x0003bd5f');
    expect(leer(elMismoByte.configuracion.patron, 8, false)).toBe(251);
    expect(leer(elMismoByte.comparar.configuracion.patron, 8, true)).toBe(-5);
    expect(elMismoByte.comparar.configuracion).toEqual({ ...elMismoByte.configuracion, conSigno: true });
  });

  it('la primera cifra que sale al dividir es la de la derecha', () => {
    const { prediccion, configuracion, horizonte } = porRestos;
    const [estado] = correr(motor.iniciar(configuracion), horizonte);
    expect(prediccion.opciones[prediccion.correcta([{ estado }])]).toBe('Por la derecha');
    expect(prediccion.explicacion([{ estado }])).toBe(
      'El primer resto dice si 77 es par o impar, y eso solo depende del bit de la derecha, el que pesa 1. Los restos hay que leerlos del último al primero.',
    );
    const alReves = { ...estado, filas: estado.filas.toReversed() };
    expect(prediccion.opciones[prediccion.correcta([{ estado: alReves }])]).toBe('Por la izquierda');
  });
});
