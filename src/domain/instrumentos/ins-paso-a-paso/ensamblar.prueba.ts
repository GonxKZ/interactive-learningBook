import { describe, expect, it } from 'vitest';
import { ensamblar } from './ensamblar.ts';

const enHex = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' ');
const bytesDe = (texto: string): readonly string[] => {
  const ensamblado = ensamblar(texto, 0x401000);
  return ensamblado.tipo === 'listo'
    ? ensamblado.lineas.map(({ bytes }) => enHex(bytes))
    : ensamblado.errores.map(({ numero, motivo }) => `${numero}: ${motivo}`);
};

describe('ensamblar', () => {
  it('traduce el primer programa del capítulo', () => {
    expect(bytesDe('_start:\n  movq $60, %rax  # terminar\n  movq $42, %rdi\n  syscall')).toEqual([
      '48 c7 c0 3c 00 00 00',
      '48 c7 c7 2a 00 00 00',
      '0f 05',
    ]);
  });

  it('da a cada línea su dirección y su número en el texto', () => {
    const ensamblado = ensamblar('uno:\n\n  nop\ndos: ret', 16);
    expect(ensamblado).toEqual({
      tipo: 'listo',
      lineas: [
        { numero: 3, texto: 'nop', direccion: 16, bytes: [0x90], esInstruccion: true },
        { numero: 4, texto: 'ret', direccion: 17, bytes: [0xc3], esInstruccion: true },
      ],
      etiquetas: [
        { nombre: 'uno', direccion: 16 },
        { nombre: 'dos', direccion: 17 },
      ],
    });
  });

  it('escribe corto un salto cercano, y largo el que no llega con un byte', () => {
    expect(bytesDe('otra: decq %rsi\n jne otra')).toEqual(['48 ff ce', '75 fb']);
    const [salto] = bytesDe(`jmp lejos\n${'  nop\n'.repeat(128)}lejos: ret`);
    expect(salto).toBe('e9 80 00 00 00');
    const [justo] = bytesDe(`jmp lejos\n${'  nop\n'.repeat(127)}lejos: ret`);
    expect(justo).toBe('eb 7f');
  });

  it('alarga un salto que se queda corto porque ha crecido otro', () => {
    const texto = `a: jmp c\n${'  nop\n'.repeat(125)}  jmp a\nc: ret`;
    expect(bytesDe(texto)[0]).toBe('e9 82 00 00 00');
  });

  it('llega a los datos contando desde la instrucción siguiente', () => {
    expect(bytesDe('  leaq texto(%rip), %rdi\n  ret\ntexto: .string "hola"')).toEqual([
      '48 8d 3d 01 00 00 00',
      'c3',
      '68 6f 6c 61 00',
    ]);
  });

  it('pone datos con sus directivas', () => {
    expect(bytesDe('.quad -1\n.long 1, 2\n.byte 0x90\n.zero 3\n.ascii "a#\\n"')).toEqual([
      'ff ff ff ff ff ff ff ff',
      '01 00 00 00 02 00 00 00',
      '90',
      '00 00 00',
      '61 23 0a',
    ]);
  });

  it.each([
    ['movq $1, %rxx', '«%rxx» no es ningún registro.'],
    ['suma %rax, %rbx', 'No conozco ninguna instrucción que se llame «suma».'],
    ['movq %eax, %rbx', '%eax no tiene 8 bytes.'],
    ['movq (%rax), (%rbx)', 'Una instrucción no puede tener dos operandos en la memoria.'],
    ['jmp fin', 'No hay ninguna etiqueta «fin».'],
    ['mov $1, (%rax)', 'No se sabe cuántos bytes hay que tocar. Escribe movb, movw, movl o movq.'],
    [
      'addq $4294967296, %rax',
      '4294967296 no cabe: el número que va dentro de la instrucción es de 32 bits.',
    ],
    ['movq (%rax,%rbx,3), %rcx', 'La escala solo puede ser 1, 2, 4 u 8, y ahí pone «3».'],
    ['movq (%eax), %rcx', 'Dentro de los paréntesis van registros de 64 bits, y %eax no lo es.'],
    ['leaq %rax, %rbx', 'lea calcula una dirección escrita entre paréntesis y la deja en un registro.'],
    ['pushl %eax', 'No conozco ninguna instrucción que se llame «pushl».'],
    ['push %eax', 'En la pila se guardan registros de 64 bits.'],
    ['a: nop\na: ret', 'La etiqueta «a» ya está puesta en otra línea.'],
    ['.word 3', 'No conozco la directiva .word.'],
    ['movq , %rax', 'Falta un operando.'],
    ['movq a, a\na: ret', 'Una instrucción no puede tener dos operandos en la memoria.'],
    ['movq nada, %rax', 'No hay ninguna etiqueta «nada».'],
    // GNU tampoco admite estas, y con otro registro serían otra instrucción.
    ['movsbq %al, %ebx', '%ebx no tiene 8 bytes.'],
    ['movzbl %ax, %ebx', '%ax no tiene 1 byte.'],
    ['movslq %rax, %rbx', '%rax no tiene 4 bytes.'],
    ['movslq %eax, %ebx', '%ebx no tiene 8 bytes.'],
    ['movswl (%rcx), %bx', '%bx no tiene 4 bytes.'],
    [
      'fin: jmpq fin',
      'jmpq va a la dirección que haya en un sitio, con un asterisco. A una etiqueta se salta con jmp.',
    ],
    ['movb $300, %bl', '300 no cabe en 1 byte.'],
    ['movw $70000, %bx', '70000 no cabe en 2 bytes.'],
    ['movq $4294967296, (%rax)', '4294967296 no cabe en los 32 bits que admite mov.'],
  ])('explica qué hay mal en «%s»', (texto, motivo) => {
    const ensamblado = ensamblar(texto, 0);
    expect(ensamblado.tipo === 'con-errores' ? ensamblado.errores.map((uno) => uno.motivo) : []).toEqual([
      motivo,
    ]);
  });

  // Con REX delante, los bits de ah, ch, dh y bh quieren decir spl, bpl, sil y dil. GNU también se niega.
  it.each([
    ['movb %ah, %sil', '%ah'],
    ['addb %sil, %ch', '%ch'],
    ['movzbq %dh, %rax', '%dh'],
    ['movb %bh, %r8b', '%bh'],
    ['movb %ah, (%r8)', '%ah'],
    ['movb %ah, (%rax,%r9)', '%ah'],
    ['movb (%r8), %ah', '%ah'],
  ])('no deja escribir «%s», que saldría otra instrucción', (texto, viejo) => {
    expect(bytesDe(texto)).toEqual([
      `1: ${viejo} no se puede juntar con un registro de 64 bits, con %sil, %dil, %spl o %bpl, ni con los de %r8 en adelante.`,
    ]);
  });
  it('sin REX, ah, ch, dh y bh son los que dicen ser', () => {
    expect(bytesDe('movb %ah, (%rax)\nmovb %bh, %cl\nmovzbl %dh, %eax\naddb $1, %ch')).toEqual([
      '88 20',
      '88 f9',
      '0f b6 c6',
      '80 c5 01',
    ]);
  });

  it('una etiqueta sin paréntesis es el sitio de la memoria que lleva ese nombre', () => {
    expect(bytesDe('movq tabla, %rax\naddl $1, tabla\ntabla: .quad 1').slice(0, 2)).toEqual([
      '48 8b 04 25 10 10 40 00',
      '83 04 25 10 10 40 00 01',
    ]);
  });

  it('escribe en una tabla las direcciones de unas etiquetas', () => {
    const texto = 'a: nop\nb: ret\n.quad b, a, 7';
    const ensamblado = ensamblar(texto, 0x401000);
    const bytes = ensamblado.tipo === 'listo' ? (ensamblado.lineas.at(-1)?.bytes ?? []) : [];
    expect(bytes).toEqual([
      1, 0x10, 0x40, 0, 0, 0, 0, 0, 0, 0x10, 0x40, 0, 0, 0, 0, 0, 7, 0, 0, 0, 0, 0, 0, 0,
    ]);
  });
  it('avisa si una tabla nombra una etiqueta que no está', () => {
    const ensamblado = ensamblar('nop\n.quad falta', 0);
    expect(ensamblado).toEqual({
      tipo: 'con-errores',
      errores: [{ numero: 2, motivo: 'No hay ninguna etiqueta «falta».' }],
    });
  });
});
