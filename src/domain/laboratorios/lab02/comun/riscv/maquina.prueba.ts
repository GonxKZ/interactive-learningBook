import { describe, expect, it } from 'vitest';
import { ensamblar } from './ensamblador.ts';
import type { Programa } from './ensamblador.ts';
import { crearMaquina, ejecutar, paso } from './maquina.ts';
import type { Ejecucion, EstadoDeMaquina, OpcionesDeMaquina } from './maquina.ts';
import { DIRECCION_DE_LOS_DATOS, palabraEn } from './memoria.ts';

function programa(...lineas: string[]): Programa {
  const ensamblado = ensamblar(lineas.join('\n'));
  if (!ensamblado.correcto) throw new Error(ensamblado.errores.map(({ mensaje }) => mensaje).join(' '));
  return ensamblado.programa;
}

const correr = (dado: Programa, opciones: OpcionesDeMaquina = {}): EstadoDeMaquina =>
  ejecutar(dado, crearMaquina(dado, opciones), 10_000);

describe('la máquina que ejecuta de una en una', () => {
  it('suma de 10 a 1 en un bucle y se para al salirse del código', () => {
    const suma = programa(
      'li a0, 0',
      'li a1, 10',
      'bucle: add a0, a0, a1',
      'addi a1, a1, -1',
      'bnez a1, bucle',
    );
    const final = correr(suma);
    expect(final.x[10]).toBe(55);
    expect(final.x[11]).toBe(0);
    expect(final.retiradas).toBe(32);
    expect(final.pc).toBe(0x1014);
    expect(final.parada).toEqual({ causa: 'fin', pc: 0x1014, direccion: 0x1014 });
  });

  it('empieza con la pila en lo alto de los datos y los registros que se le dan', () => {
    const vacio = programa('nop');
    const inicial = crearMaquina(vacio, {
      bytesDeDatos: 256,
      registros: [
        { banco: 'x', numero: 10, valor: 7 },
        { banco: 'x', numero: 0, valor: 9 },
        { banco: 'f', numero: 1, valor: 0x3f800000 },
      ],
    });
    expect(inicial.pc).toBe(0x1000);
    expect(inicial.x[2]).toBe(DIRECCION_DE_LOS_DATOS + 256);
    expect(inicial.x[10]).toBe(7);
    expect(inicial.x[0]).toBe(0);
    expect(inicial.f[1]).toBe(0x3f800000);
    expect(inicial.memoria.bytes).toBe(256);
    expect(crearMaquina(vacio).memoria.bytes).toBe(4096);
  });

  it('un programa vacío ya está terminado', () => {
    const inicial = crearMaquina(programa(''));
    expect(inicial.parada).toEqual({ causa: 'fin', pc: 0x1000, direccion: 0x1000 });
    expect(paso(programa(''), inicial)).toEqual({ maquina: inicial, ejecucion: null });
  });

  it('x0 vale siempre cero', () => {
    expect(correr(programa('addi zero, zero, 5', 'add a0, zero, zero')).x[0]).toBe(0);
  });

  it('guarda y lee la memoria de datos con su ancho y su signo', () => {
    const final = correr(
      programa(
        'li t0, 0x2000',
        'li t1, -128',
        'sw t1, 4(t0)',
        'lb a0, 4(t0)',
        'lbu a1, 4(t0)',
        'sh t1, 8(t0)',
        'lhu a2, 8(t0)',
      ),
      { datos: [11] },
    );
    expect(final.x[10]).toBe(-128);
    expect(final.x[11]).toBe(0x80);
    expect(final.x[12]).toBe(0xff80);
    expect(palabraEn(final.memoria, DIRECCION_DE_LOS_DATOS)).toBe(11);
    expect(palabraEn(final.memoria, DIRECCION_DE_LOS_DATOS + 4)).toBe(-128);
  });

  it('llama a una función y vuelve', () => {
    const final = correr(
      programa('li a0, 21', 'call doble', 'j fin', 'doble: add a0, a0, a0', 'ret', 'fin: nop'),
    );
    expect(final.x[10]).toBe(42);
    expect(final.x[1]).toBe(0x100c);
    expect(final.parada?.causa).toBe('fin');
  });

  it('pasa por la coma flotante y vuelve a los enteros', () => {
    const final = correr(
      programa(
        'li t0, 0x2000',
        'li a0, 3',
        'fcvt.s.w fa0, a0',
        'fadd.s fa1, fa0, fa0',
        'fsw fa1, 0(t0)',
        'flw fa2, 0(t0)',
        'fcvt.w.s a1, fa2',
        'lw a2, 0(t0)',
      ),
    );
    expect(final.f[12]).toBe(0x40c00000);
    expect(final.x[11]).toBe(6);
    expect(final.x[12]).toBe(0x40c00000);
  });

  it('cuenta lo que hace cada paso', () => {
    const dado = programa('li a0, 5', 'beqz a0, fin', 'sw a0, -4(sp)', 'fin: nop');
    let maquina = crearMaquina(dado, { bytesDeDatos: 64 });
    const vistos: (Ejecucion | null)[] = [];
    for (let vuelta = 0; vuelta < 4; vuelta += 1) {
      const resultado = paso(dado, maquina);
      maquina = resultado.maquina;
      vistos.push(resultado.ejecucion);
    }
    expect(vistos[0]).toEqual({
      indice: 0,
      pc: 0x1000,
      siguiente: 0x1004,
      efecto: { tipo: 'valor', valor: 5 },
      escritura: { banco: 'x', numero: 10, valor: 5 },
    });
    expect(vistos[1]).toMatchObject({
      siguiente: 0x1008,
      efecto: { tipo: 'bifurcacion', tomada: false },
      escritura: null,
    });
    expect(vistos[2]).toMatchObject({
      efecto: { tipo: 'almacenamiento', direccion: 0x203c },
      escritura: null,
    });
    expect(vistos[3]).toMatchObject({ indice: 3, siguiente: 0x1010 });
  });

  it('detiene una carga desalineada sin escribir nada', () => {
    const final = correr(programa('li t0, 0x2002', 'li a0, 1', 'lw a0, 0(t0)', 'li a1, 1'));
    // li t0, 0x2002 ocupa dos instrucciones: lui y addi.
    expect(final.parada).toEqual({ causa: 'carga-desalineada', pc: 0x100c, direccion: 0x2002 });
    expect(final.x[10]).toBe(1);
    expect(final.x[11]).toBe(0);
    expect(final.retiradas).toBe(3);
    expect(paso(programa('nop'), final).maquina).toBe(final);
  });

  it('detiene los accesos que se salen de la memoria de datos', () => {
    expect(correr(programa('lw a0, 0(zero)')).parada).toEqual({
      causa: 'carga-fuera-de-memoria',
      pc: 0x1000,
      direccion: 0,
    });
    expect(correr(programa('sw a0, 2(sp)')).parada).toEqual({
      causa: 'almacenamiento-desalineado',
      pc: 0x1000,
      direccion: 0x3002,
    });
    expect(correr(programa('sw a0, 0(sp)')).parada).toEqual({
      causa: 'almacenamiento-fuera-de-memoria',
      pc: 0x1000,
      direccion: 0x3000,
    });
  });

  it('detiene un salto a una dirección que no es múltiplo de 4 sin escribir el enlace', () => {
    const final = correr(programa('li t0, 0x1006', 'jalr ra, 0(t0)'));
    expect(final.parada).toEqual({ causa: 'salto-desalineado', pc: 0x1008, direccion: 0x1006 });
    expect(final.x[1]).toBe(0);
    expect(correr(programa('beq zero, zero, 6')).parada).toEqual({
      causa: 'salto-desalineado',
      pc: 0x1000,
      direccion: 0x1006,
    });
  });

  it('una bifurcación que no se toma no mira si su destino está alineado', () => {
    expect(correr(programa('bne zero, zero, 6', 'li a0, 1')).x[10]).toBe(1);
  });

  it('detiene un salto fuera del código en la dirección de destino', () => {
    expect(correr(programa('ret')).parada).toEqual({ causa: 'fuera-del-codigo', pc: 0, direccion: 0 });
    expect(correr(programa('j 12', 'nop')).parada).toEqual({
      causa: 'fuera-del-codigo',
      pc: 0x100c,
      direccion: 0x100c,
    });
    expect(correr(programa('j 8', 'nop')).parada?.causa).toBe('fin');
  });

  it('deja de ejecutar al llegar al límite de pasos, sin pararse', () => {
    const bucle = programa('bucle: j bucle');
    const tras = ejecutar(bucle, crearMaquina(bucle), 7);
    expect(tras.retiradas).toBe(7);
    expect(tras.parada).toBeNull();
  });
});
