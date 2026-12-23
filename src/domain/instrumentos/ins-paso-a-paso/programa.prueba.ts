import { describe, expect, it } from 'vitest';
import { registro64 } from '../ins-decodificador/x86-nombres.ts';
import {
  BASE_DEL_CODIGO,
  comoSeLlama,
  funcionesDe,
  lineaEn,
  prepararPrograma,
  registrosEnJuego,
  zonaDeCodigo,
} from './programa.ts';

const enJuego = (texto: string, ademas: readonly string[] = []): readonly string[] =>
  registrosEnJuego(prepararPrograma(texto), ademas).map(registro64);

describe('los registros en juego', () => {
  it.each([
    ['push %rbx', ['rbx', 'rsp']],
    ['pop %rbx', ['rbx', 'rsp']],
    ['f: call f', ['rsp']],
    ['leave', ['rsp', 'rbp']],
    ['mulq %rsi', ['rax', 'rdx', 'rsi']],
    ['divq %rsi', ['rax', 'rdx', 'rsi']],
    ['idivq %rsi', ['rax', 'rdx', 'rsi']],
    ['cltq', ['rax']],
    ['cqto', ['rax', 'rdx']],
    ['syscall', ['rax', 'rcx', 'rdx', 'rsi', 'rdi', 'r11']],
  ])('en `%s` están también los que no se nombran', (texto, esperados) => {
    expect(enJuego(texto)).toEqual(esperados);
  });
  it('`imul` solo usa `rax` y `rdx` a escondidas si lleva un operando', () => {
    expect(enJuego('imulq %rsi')).toEqual(['rax', 'rdx', 'rsi']);
    expect(enJuego('imulq %rsi, %rdi')).toEqual(['rsi', 'rdi']);
    expect(enJuego('addq $1, %rdi')).toEqual(['rdi']);
    expect(enJuego('incq %rdi')).toEqual(['rdi']);
  });
  it('los de una dirección de memoria cuentan, y la mitad alta de `bx` es de `rbx`', () => {
    expect(enJuego('movq (%rdi,%rcx,8), %r8')).toEqual(['rcx', 'rdi', 'r8']);
    expect(enJuego('movb %bh, %cl')).toEqual(['rcx', 'rbx']);
  });
  it('unos datos que se podrían leer como una instrucción no cuentan', () => {
    // 48 89 d8 es `movq %rbx, %rax`.
    expect(enJuego('  nop\nv: .byte 0x48, 0x89, 0xd8')).toEqual([]);
  });
  it('`ret` no saca `rsp`, y si el programa usa la pila ya está', () => {
    expect(enJuego('ret')).toEqual([]);
    expect(enJuego('pushq %rbx\nret')).toEqual(['rbx', 'rsp']);
  });
  it('se pueden pedir otros, y salen por el orden de la codificación', () => {
    expect(enJuego('movq %rdi, %rax', ['rsp'])).toEqual(['rax', 'rsp', 'rdi']);
  });
});

describe('un programa en la memoria', () => {
  const programa = prepararPrograma('  leaq v(%rip), %rax\n  ret\nv: .quad 7');
  it('se puede leer y ejecutar, y no se puede escribir', () => {
    expect(zonaDeCodigo(programa)).toEqual({
      id: 'programa',
      nombre: 'El programa',
      base: BASE_DEL_CODIGO,
      bytes: [...[0x48, 0x8d, 0x05, 1, 0, 0, 0], 0xc3, ...[7, 0, 0, 0, 0, 0, 0, 0]],
      escribir: false,
      ejecutar: true,
    });
  });
  it('una dirección relativa a `rip` se cuenta desde la instrucción siguiente', () => {
    expect(comoSeLlama(programa, 0x401008n)).toBe('`v`');
    expect(programa.lineas[0]?.explicacion).toContain('0x401008');
    expect(programa.lineas[2]?.explicacion).toBe('Son datos que acompañan al programa.');
  });
  it('en la dirección de unos datos no hay ninguna instrucción', () => {
    expect(lineaEn(programa, 0x401007n)?.texto).toBe('ret');
    expect(lineaEn(programa, 0x401008n)).toBeNull();
    expect(comoSeLlama(programa, 0x401007n)).toBe('0x401007');
  });
});

describe('las funciones de un programa', () => {
  it('empiezan en una etiqueta a la que no se salta, aunque se la llame', () => {
    const texto = 'a:\n  call b\n  ret\nb:\n  decq %rdi\notra:\n  jne otra\n  ret';
    expect(
      funcionesDe(prepararPrograma(texto)).map(({ nombre, lineas }) => [
        nombre,
        lineas.map((linea) => linea.texto),
      ]),
    ).toEqual([
      ['a', ['call b', 'ret']],
      ['b', ['decq %rdi', 'jne otra', 'ret']],
    ]);
  });
});
