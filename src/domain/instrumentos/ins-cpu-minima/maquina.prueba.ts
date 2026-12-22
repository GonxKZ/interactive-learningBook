import { describe, expect, it } from 'vitest';
import { arrancar, ciclo, codificar, desensamblar, ensamblar, mandosDe } from './maquina.ts';
import type { Maquina, Mandos } from './maquina.ts';

/** Deja trabajar a la unidad de control hasta que se pare, con un tope por si no se para nunca. */
function hastaPararse(memoria: readonly number[], tope = 1000): Maquina {
  let maquina = arrancar(memoria);
  for (let i = 0; i < tope && maquina.fase !== 'parada'; i += 1) maquina = ciclo(maquina).maquina;
  return maquina;
}

const LISTA = ensamblar([
  'LOAD 10',
  'JZ 15',
  'ADD 9',
  'STORE 9',
  'LOAD 0',
  'ADD 8',
  'STORE 0',
  'JUMP 0',
  1,
  0,
  5,
  3,
  1,
  4,
  2,
  0,
]);

describe('las órdenes son números', () => {
  it('una orden lleva el código en las cuatro cifras altas y la dirección en las bajas', () => {
    expect(codificar('LOAD', 10)).toBe(0x1a);
    expect(ensamblar(['LOAD 14', 'ADD 15', 'STORE 13', 'HALT'])).toEqual([0x1e, 0x3f, 0x2d, 0]);
  });

  it('cualquier número se puede leer como orden, aunque no haya ninguna con ese código', () => {
    expect(desensamblar(0x1a)).toBe('LOAD 10');
    expect(desensamblar(5)).toBe('HALT');
    expect(desensamblar(0xff)).toBe('ninguna orden');
  });
});

describe('la máquina con la unidad de control', () => {
  it('tarda tres ciclos por orden y guarda la suma', () => {
    const fin = hastaPararse(ensamblar(['LOAD 10', 'ADD 11', 'STORE 12', 'HALT', 0, 0, 0, 0, 0, 0, 5, 3]));
    expect(fin.memoria[12]).toBe(8);
    expect(fin.ciclo).toBe(12);
    expect(fin.motivo).toBe('orden');
  });

  it('suma una lista reescribiendo su primera orden', () => {
    const fin = hastaPararse(LISTA);
    expect(fin.memoria[9]).toBe(15);
    expect(desensamblar(fin.memoria[0] ?? 0)).toBe('LOAD 15');
    expect(fin.viajes).toEqual({ ordenes: 43, datos: 31 });
    expect(fin.ciclo).toBe(43 * 3);
  });

  it('si la lista no acaba en cero, el programa se escribe encima y no se para', () => {
    const fin = hastaPararse([...LISTA.slice(0, 15), 7], 3000);
    expect(fin.fase).not.toBe('parada');
    expect(fin.memoria.slice(0, 8).map(desensamblar)).toEqual([
      'STORE 5',
      'STORE 2',
      'STORE 5',
      'STORE 4',
      'STORE 5',
      'STORE 5',
      'STORE 0',
      'JUMP 0',
    ]);
  });

  it('salta solo si el acumulador es cero', () => {
    const programa = (dato: number) => ensamblar(['LOAD 5', 'JZ 3', 'STORE 6', 'HALT', 0, dato, 9]);
    expect(hastaPararse(programa(0)).memoria[6]).toBe(9);
    expect(hastaPararse(programa(4)).memoria[6]).toBe(4);
  });

  it('hace la Y cifra a cifra y da la vuelta al pasar de 255', () => {
    expect(
      hastaPararse(ensamblar(['LOAD 5', 'AND 6', 'STORE 7', 'HALT', 0, 0b1100, 0b1010])).memoria[7],
    ).toBe(0b1000);
    expect(hastaPararse(ensamblar(['LOAD 5', 'ADD 6', 'STORE 7', 'HALT', 0, 255, 2])).memoria[7]).toBe(1);
  });

  it('se para, y dice por qué, si el código no existe', () => {
    const fin = hastaPararse([0xff]);
    expect(fin.motivo).toBe('codigo');
  });

  it('después de la celda 15 vuelve a la 0', () => {
    const fin = hastaPararse(ensamblar(['JUMP 15', 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 'LOAD 0']), 6);
    expect(fin.contador).toBe(0);
  });
});

describe('los mandos', () => {
  const quietos: Mandos = {
    direccion: null,
    memoria: null,
    instruccion: false,
    dato: false,
    alu: null,
    contador: null,
  };
  const maquina = arrancar(ensamblar(['LOAD 10', 'HALT', 0, 0, 0, 0, 0, 0, 0, 0, 5]));

  it('la unidad de control es una tabla: fase y código dentro, mandos fuera', () => {
    expect(mandosDe(maquina)).toEqual({
      ...quietos,
      direccion: 'contador',
      memoria: 'lee',
      instruccion: true,
      contador: 'sube',
    });
  });

  it('se pueden mover a mano, y hacen lo mismo', () => {
    const { maquina: buscada } = ciclo(maquina, {
      ...quietos,
      direccion: 'contador',
      memoria: 'lee',
      instruccion: true,
      contador: 'sube',
    });
    expect([buscada.instruccion, buscada.contador]).toEqual([0x1a, 1]);
    const { maquina: leida } = ciclo(buscada, {
      ...quietos,
      direccion: 'instruccion',
      memoria: 'lee',
      dato: true,
    });
    const { maquina: cargada } = ciclo(leida, { ...quietos, alu: 'pasa' });
    expect(cargada.acumulador).toBe(5);
    expect(cargada.fase).toBe('buscar');
  });

  it('la celda también se puede elegir con los interruptores del panel', () => {
    const { maquina: leida } = ciclo(maquina, { ...quietos, direccion: 10, memoria: 'lee', dato: true });
    expect(leida.dato).toBe(5);
    const { maquina: escrita } = ciclo(leida, { ...quietos, direccion: 12, memoria: 'escribe' });
    expect(escrita.memoria[12]).toBe(0);
    expect(ciclo(maquina, { ...quietos, direccion: 16, memoria: 'lee' }).problema).toBe('no-hay-celda');
  });

  it.each([
    [{ ...quietos }, 'nada'],
    [{ ...quietos, memoria: 'lee' }, 'sin-direccion'],
    [{ ...quietos, instruccion: true }, 'sin-leer'],
    [{ ...quietos, direccion: 'contador', memoria: 'escribe', dato: true }, 'sin-leer'],
  ] as const)('%j no se puede, y la máquina se queda como estaba', (mandos, problema) => {
    expect(ciclo(maquina, mandos)).toEqual({ maquina, problema });
  });
});
