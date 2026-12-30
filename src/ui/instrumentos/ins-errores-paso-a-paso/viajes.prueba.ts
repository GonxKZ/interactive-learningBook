import { describe, expect, it } from 'vitest';
import { ESCENAS, escena } from '#dominio/instrumentos/ins-errores-paso-a-paso/escenas.ts';
import { mesaDeErrores } from '#dominio/instrumentos/ins-errores-paso-a-paso/instrumento.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { estadoEn, viajesDe } from './viajes.ts';

function viajesEn(programa: Programa, linea: number) {
  const [antes, ahora] = [estadoEn(programa, linea - 1), estadoEn(programa, linea)];
  if (antes === null || ahora === null) throw new Error(`No se llega a la línea ${String(linea)}`);
  return viajesDe(programa, antes, ahora);
}

const enCorto = (programa: Programa, linea: number): readonly string[] =>
  viajesEn(programa, linea).map(({ desde, que, hacia }) => `${desde} -${que}-> ${hacia}`);

describe('lo que se mueve en cada línea', () => {
  it('las letras salen en orden, y las que no caben caen las últimas en la cabecera de al lado', () => {
    expect(enCorto(escena('saldo-ajeno').programa, 5)).toEqual([
      'programa/linea-5 -Reinas d-> bloque-10/0',
      'programa/linea-5 -e los Si-> bloque-10/8',
      'programa/linea-5 -ete Mare-> bloque-10/16',
      'programa/linea-5 -s·-> bloque-30/cabecera',
    ]);
    const tramos = viajesEn(escena('saldo-ajeno').programa, 5).map(({ tramo }) => tramo);
    expect(tramos).toEqual([
      [0, 0.25],
      [0.25, 0.5],
      [0.5, 0.75],
      [0.75, 1],
    ]);
  });

  it('`free` se cree el tamaño de la cabecera y `malloc` se lleva lo que hay en esa lista', () => {
    expect(enCorto(escena('saldo-ajeno').programa, 6)).toEqual(['bloque-30/cabecera -112-> lista-112']);
    expect(enCorto(escena('saldo-ajeno').programa, 7)).toEqual(['lista-112 -30-> bloque-30']);
  });

  it('el primer bloque no viene de ningún sitio dibujado, y el segundo, de la cima', () => {
    expect(enCorto(escena('libre').programa, 1)).toEqual([]);
    expect(enCorto(escena('libre').programa, 3)).toEqual(['cima -30-> bloque-30']);
  });

  it('`puts` lee del bloque', () => {
    expect(enCorto(escena('otro-dueno').programa, 10)).toEqual(['bloque-10/0 -ups-> programa/linea-10']);
  });

  it('si glibc para el programa, el tamaño malo llega a la línea', () => {
    expect(enCorto(escena('el-apodo').programa, 5)).toEqual(['bloque-30/cabecera -0-> programa/linea-5']);
  });

  it('copiar un puntero no toca la memoria', () => {
    expect(enCorto(escena('otro-dueno').programa, 3)).toEqual([]);
  });

  it('todo sale de una pieza que estaba y llega a una que está', () => {
    const { motor } = mesaDeErrores;
    for (const { programa, contra } of ESCENAS) {
      for (const uno of [programa, ...(contra === undefined ? [] : [contra.programa])]) {
        for (let linea = 1; estadoEn(uno, linea) !== null; linea++) {
          for (const { desde, hacia, que } of viajesEn(uno, linea)) {
            expect(motor.examinar({ programa: uno, hechas: linea - 1 }, desde)).not.toBeNull();
            expect(motor.examinar({ programa: uno, hechas: linea }, hacia)).not.toBeNull();
            expect(que).not.toBe('');
          }
        }
      }
    }
  });
});
