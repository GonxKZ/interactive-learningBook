import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { ceroUno, idaYVuelta, sumarUno } from './catalogo.ts';
import type { Ejecucion, Maquina } from './maquina.ts';
import { ejecutar } from './maquina.ts';
import { aLaVista, ALREDEDOR, examinar, idDeCasilla } from './piezas.ts';

function pieza(ejecucion: Ejecucion, id: string): PiezaViva {
  const viva = examinar(ejecucion, id);
  if (viva === null) throw new Error(`no existe ${id}`);
  return viva;
}
const dice = (ejecucion: Ejecucion, id: string): string => pieza(ejecucion, id).explicacion;
const alEmpezar = ejecutar(ceroUno, 0);

describe('la cinta', () => {
  it('cuenta las casillas usadas', () => {
    const usadas = [0, 1, 8].map((pasos) => dice(ejecutar(ceroUno, pasos), 'cinta').split('.')[0]);
    expect(usadas).toEqual([
      'Se ha usado una casilla hasta ahora',
      'Se han usado 2 casillas hasta ahora',
      'Se han usado 9 casillas hasta ahora',
    ]);
  });

  it('se ven las de alrededor de la cabeza y todas por las que ha pasado, y ninguna más', () => {
    const casos: readonly (readonly [Maquina, number, readonly [number, number]])[] = [
      [ceroUno, 0, [-ALREDEDOR, ALREDEDOR]],
      [ceroUno, 20, [0, 20 + ALREDEDOR]],
      // La cabeza empieza en la última cifra de las doce, y a su derecha se ven otras siete.
      [sumarUno('000000000009'), 0, [0, 11 + ALREDEDOR]],
      [sumarUno('9'), 1, [-1 - ALREDEDOR, -1 + ALREDEDOR]],
    ];
    for (const [maquina, pasos, [primera, ultima]] of casos) {
      const ejecucion = ejecutar(maquina, pasos);
      expect(aLaVista(ejecucion)).toEqual([primera, ultima]);
      const { partes } = pieza(ejecucion, 'cinta');
      expect([partes.length, partes[0], partes.at(-1)]).toEqual([
        ultima - primera + 1,
        idDeCasilla(primera),
        idDeCasilla(ultima),
      ]);
      expect(partes.every((id) => examinar(ejecucion, id)?.padre === 'cinta')).toBe(true);
      expect([primera - 1, ultima + 1].map((una) => examinar(ejecucion, idDeCasilla(una)))).toEqual([
        null,
        null,
      ]);
    }
  });

  it('una casilla dice si la cabeza está encima, si está en otra parte o si no ha llegado', () => {
    const ejecucion = ejecutar(ceroUno, 3);
    const encima = 'La cabeza está encima. Es la única casilla que la máquina ve ahora.';
    const fuera = 'La cabeza no está aquí, y la máquina no sabe lo que hay hasta que pase por ella.';
    const sinUsar = 'La cabeza no ha pasado por aquí todavía.';
    expect([-1, 0, 2, 3, 4].map((una) => dice(ejecucion, idDeCasilla(una)))).toEqual([
      sinUsar,
      fuera,
      fuera,
      encima,
      sinUsar,
    ]);
  });

  it('cada casilla tiene un solo nombre', () => {
    const inventadas = ['casilla-menos-0', 'casilla-01', 'casilla-1a', 'la-casilla-1', 'casilla-'];
    expect(inventadas.map((id) => examinar(alEmpezar, id))).toEqual(inventadas.map(() => null));
    expect(pieza(alEmpezar, 'casilla-menos-1').nombre).toBe('Casilla −1');
  });
});

describe('la cabeza', () => {
  it('dice qué fila le toca', () => {
    expect(dice(ejecutar(ceroUno, 2), 'cabeza')).toBe(
      'Está sobre la casilla 2, que está en blanco. Con el estado e, le toca la fila 3.',
    );
    expect(pieza(alEmpezar, 'cabeza').partes).toEqual(['cabeza/estado']);
    expect(pieza(alEmpezar, 'cabeza/estado').termino).toBe('estado');
  });

  it('o que no hay ninguna para lo que ve', () => {
    const conUnSiete = ejecutar({ ...idaYVuelta, entrada: '7' }, 0);
    expect(dice(conUnSiete, 'cabeza')).toBe(
      'Está sobre la casilla 0, que tiene un 7. Ninguna fila dice qué hacer con eso.',
    );
    expect(pieza(conUnSiete, 'cabeza').relaciones).toEqual([]);
  });

  it('y cuando ha acabado, por qué', () => {
    expect(dice(ejecutar(sumarUno('12'), 5), 'cabeza')).toBe(
      'Está sobre la casilla 0, que tiene un 1. Se ha parado porque se lo mandaba la última fila.',
    );
    const repetida = ejecutar(idaYVuelta, 9);
    expect(dice(repetida, 'cabeza')).toContain('Volverá a pasar por aquí una y otra vez.');
    expect(pieza(repetida, 'cabeza').relaciones).toEqual([]);
  });
});

describe('las letras', () => {
  it('son femeninas, y las cifras no', () => {
    const conLetras = ejecutar(
      {
        ...idaYVuelta,
        entrada: 'a',
        tabla: [{ estado: 'a', lee: 'a', escribe: '7', mueve: 1, sigue: 'a' }],
      },
      0,
    );
    expect(dice(conLetras, 'cabeza')).toContain('que tiene una a.');
    expect(dice(conLetras, 'tabla/fila-1')).toContain('si la casilla tiene una a, escribe un 7,');
  });
});

describe('la tabla', () => {
  it('escribe cada fila entera, con lo que está en blanco y lo que se para', () => {
    const filas = (ejecucion: Ejecucion) =>
      pieza(ejecucion, 'tabla').partes.map((id) => pieza(ejecucion, id).valor);
    expect(filas(alEmpezar)).toEqual([
      'b, nada: 0, a la derecha, c',
      'c, nada: nada, a la derecha, e',
      'e, nada: 1, a la derecha, f',
      'f, nada: nada, a la derecha, b',
    ]);
    expect(filas(ejecutar(sumarUno('1'), 0)).slice(0, 2)).toEqual([
      'a, 9: 0, a la izquierda, a',
      'a, 0: 1, a la izquierda, se para',
    ]);
  });

  it('solo la fila que toca manda en la cabeza', () => {
    const mandan = pieza(alEmpezar, 'tabla').partes.filter(
      (id) => pieza(alEmpezar, id).relaciones.length > 0,
    );
    expect(mandan).toEqual(['tabla/fila-1']);
    expect(pieza(alEmpezar, 'tabla/fila-1').relaciones).toMatchObject([
      { tipo: 'controla', hacia: 'cabeza' },
    ]);
  });

  it('cuenta sus filas, y no tiene ninguna más', () => {
    const deUna = ejecutar({ ...idaYVuelta, tabla: idaYVuelta.tabla.slice(0, 1) }, 0);
    expect([pieza(alEmpezar, 'tabla').valor, pieza(deUna, 'tabla').valor]).toEqual(['4 filas', '1 fila']);
    const inventadas = ['tabla/fila-5', 'tabla/fila-0', 'tabla/fila-1a', 'la-tabla/fila-1', 'otra'];
    expect(inventadas.map((id) => examinar(alEmpezar, id))).toEqual(inventadas.map(() => null));
  });
});
