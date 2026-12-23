import { describe, expect, it } from 'vitest';
import { SALTOS_COMO_MUCHO, grabar } from './tira.ts';
import type { Tira } from './tipos.ts';

const programa = (...lineas: readonly string[]): Tira => ({ tipo: 'programa', programa: lineas.join('\n') });
const letras = ({ tira }: ReturnType<typeof grabar>): string =>
  tira.map(({ sitio, tomado }) => `${String(sitio)}${tomado ? 'S' : 'N'}`).join(' ');

describe('los saltos de un programa', () => {
  it('se graban ejecutándolo', () => {
    const grabada = grabar(programa('li t0, 3', 'bucle:', 'addi t0, t0, -1', 'bnez t0, bucle'));
    expect(grabada.sitios).toEqual([{ pc: 0x1008, clase: 'condicional', texto: 'bnez t0, bucle' }]);
    expect(letras(grabada)).toBe('0S 0S 0N');
    expect(grabada.tira[2]).toEqual({ sitio: 0, tomado: false, destino: 0x1004 });
    expect(grabada).toMatchObject({ errores: [], cortada: false });
  });

  it('los sitios van en el orden del programa, aunque se ejecuten en otro', () => {
    const grabada = grabar(
      programa('call f', 'beqz zero, fin', 'f:', 'bnez zero, f', 'la_vuelta: ret', 'fin:'),
    );
    expect(grabada.sitios.map(({ texto, clase }) => [texto, clase])).toEqual([
      ['jalr ra, 12(ra)', 'llamada'],
      ['beqz zero, fin', 'condicional'],
      ['bnez zero, f', 'condicional'],
      ['ret', 'vuelta'],
    ]);
    expect(letras(grabada)).toBe('0S 2N 3S 1S');
  });

  it('distingue una llamada, una vuelta y un salto indirecto por los registros de enlace', () => {
    const { sitios } = grabar(
      programa('jal ra, a', 'a: li t0, 0x1010', 'jalr t0, t0, 0', 'nop', 'jr t0', 'j fin', 'nop', 'fin:'),
    );
    // 0x1010 es `jr t0`: t0 también es registro de enlace, así que `jr t0` es una vuelta.
    expect(sitios.map(({ clase }) => clase)).toEqual(['llamada', 'llamada-indirecta', 'vuelta']);
    const otro = grabar(programa('li a0, 0x100c', 'jr a0', 'nop', 'nop'));
    expect(otro.sitios).toEqual([{ pc: 0x1008, clase: 'indirecto', texto: 'jr a0' }]);
    // Un `auipc` delante solo hace directa la llamada si es de su mismo registro.
    const ajeno = grabar(programa('li a0, 0x1010', 'auipc a1, 0', 'jalr ra, 0(a0)', 'nop', 'nop'));
    expect(ajeno.sitios.map(({ clase }) => clase)).toEqual(['llamada-indirecta']);
    const suyo = grabar(programa('auipc a0, 0', 'jalr ra, 12(a0)', 'nop', 'nop'));
    expect(suyo.sitios.map(({ clase }) => clase)).toEqual(['llamada-indirecta']);
    expect(otro.tira).toEqual([{ sitio: 0, tomado: true, destino: 0x100c }]);
  });

  it('usa los datos y los registros que se le dan', () => {
    const grabada = grabar({
      tipo: 'programa',
      programa: 'lw t0, 0(s0)\nbltz t0, fin\nfin:',
      datos: [-5],
      registros: [{ banco: 'x', numero: 8, valor: 0x2000 }],
    });
    expect(letras(grabada)).toBe('0S');
  });

  it('un bucle infinito se corta, y se dice', () => {
    const grabada = grabar(programa('bucle:', 'beqz zero, bucle'));
    expect(grabada.tira).toHaveLength(SALTOS_COMO_MUCHO);
    expect(grabada.cortada).toBe(true);
    expect(grabar(programa('bucle:', 'j bucle'))).toMatchObject({ tira: [], cortada: true });
  });

  it('un programa mal escrito da sus errores y ningún salto', () => {
    const grabada = grabar(programa('salta'));
    expect(grabada.errores).toHaveLength(1);
    expect(grabada).toMatchObject({ sitios: [], tira: [], cortada: false });
  });
});

describe('una tira escrita a mano', () => {
  it('turna las filas y las repite', () => {
    const grabada = grabar({ tipo: 'escrita', filas: 'SN s\nN n S', repeticiones: 2 });
    expect(letras(grabada)).toBe('0S 1N 0N 1N 0S 1S 0S 1N 0N 1N 0S 1S');
    expect(grabada.sitios).toEqual([
      { pc: 0x1000, clase: 'condicional', texto: 'salto A' },
      { pc: 0x1004, clase: 'condicional', texto: 'salto B' },
    ]);
  });

  it('una fila más corta deja de saltar antes, y las filas vacías no cuentan', () => {
    expect(letras(grabar({ tipo: 'escrita', filas: '\nSSS\n\nN\n', repeticiones: 1 }))).toBe('0S 1N 0S 0S');
  });

  it('no se alarga sin fin', () => {
    const grabada = grabar({ tipo: 'escrita', filas: 'SN', repeticiones: 1e9 });
    expect(grabada.tira).toHaveLength(SALTOS_COMO_MUCHO);
    expect(grabada.cortada).toBe(true);
    expect(grabar({ tipo: 'escrita', filas: 'SN', repeticiones: Number.NaN }).tira).toHaveLength(2);
  });

  it('se corta en el último salto que cabe, y solo lo dice si faltan', () => {
    const justa = grabar({ tipo: 'escrita', filas: 'SN', repeticiones: SALTOS_COMO_MUCHO / 2 });
    expect([justa.tira.length, justa.cortada]).toEqual([SALTOS_COMO_MUCHO, false]);
    // Con tres saltos por vuelta, la última vuelta no cabe entera.
    const vueltas = Math.ceil(SALTOS_COMO_MUCHO / 3);
    expect(vueltas * 3).toBeGreaterThan(SALTOS_COMO_MUCHO);
    const partida = grabar({ tipo: 'escrita', filas: 'SNS', repeticiones: vueltas });
    expect([partida.tira.length, partida.cortada]).toEqual([SALTOS_COMO_MUCHO, true]);
  });

  it('avisa de las letras que no son S ni N, y de una tira vacía', () => {
    expect(grabar({ tipo: 'escrita', filas: 'SN\nSXN', repeticiones: 1 })).toMatchObject({
      tira: [],
      cortada: false,
      errores: [{ linea: 2, mensaje: 'Aquí solo valen S, si el salto se toma, y N, si no. Hay una «X».' }],
    });
    expect(grabar({ tipo: 'escrita', filas: ' ', repeticiones: 1 }).errores).toEqual([
      {
        linea: 1,
        mensaje:
          'La tira está vacía. Escribe una S por cada vez que se toma el salto y una N por cada vez que no.',
      },
    ]);
  });
});

it('la tira del lector empieza vacía, con un salto hacia atrás', () => {
  expect(grabar({ tipo: 'lector' })).toEqual({
    sitios: [{ pc: 0x1010, clase: 'condicional', texto: 'tu salto' }],
    tira: [],
    errores: [],
    cortada: false,
  });
});
