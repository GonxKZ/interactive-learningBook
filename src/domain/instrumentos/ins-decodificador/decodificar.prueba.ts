import { describe, expect, it } from 'vitest';
import { decodificar } from './decodificar.ts';
import type { Isa, Leida } from './tipos.ts';

const bytesDe = (texto: string): readonly number[] => texto.split(' ').map((par) => Number.parseInt(par, 16));

function leer(isa: Isa, texto: string, direccion = 0n): Leida {
  const lectura = decodificar(isa, bytesDe(texto), direccion);
  if (lectura.tipo !== 'instruccion') throw new Error(`${texto}: ${lectura.motivo}`);
  return lectura;
}
const campo = (leida: Leida, id: string): string | undefined =>
  leida.campos.find((uno) => uno.id === id)?.bits;

describe('los mismos cuatro bytes en cada ISA', () => {
  const bytes = '48 03 04 cf';

  it('en x86-64 son una suma con la memoria', () => {
    const leida = leer('x86-64', bytes);
    expect(leida.texto).toBe('addq (%rdi,%rcx,8), %rax');
    expect(leida.largo).toBe(4);
    expect(leida.hace).toBe('Suma a rax los 8 bytes que hay en la dirección rdi + 8·rcx.');
  });

  it('en RISC-V son dos instrucciones de dos bytes', () => {
    expect(leer('riscv64', bytes)).toMatchObject({ largo: 2, texto: 'addi a0, sp, 388' });
    expect(leer('riscv64', '04 cf')).toMatchObject({ largo: 2, texto: 'sw s1, 24(a4)' });
  });

  it('en AArch64 no son nada que se sepa leer', () => {
    expect(decodificar('aarch64', bytesDe(bytes), 0n).tipo).toBe('desconocida');
  });
});

describe('x86-64 por dentro', () => {
  it('separa REX, ModR/M y SIB en sus campos', () => {
    const leida = leer('x86-64', '48 03 04 cf');
    expect(leida.campos.map(({ id, bits }) => [id, bits])).toEqual([
      ['rex', '0100'],
      ['w', '1'],
      ['r', '0'],
      ['x', '0'],
      ['b', '0'],
      ['codigo', '00000011'],
      ['mod', '00'],
      ['reg', '000'],
      ['rm', '100'],
      ['escala', '11'],
      ['indice', '001'],
      ['base', '111'],
    ]);
  });

  it('el bit B de REX cambia la base de rdi a r15', () => {
    expect(leer('x86-64', '49 03 04 cf').texto).toBe('addq (%r15,%rcx,8), %rax');
  });

  it('sin REX, los mismos bytes suman la mitad', () => {
    expect(leer('x86-64', '03 04 cf').texto).toBe('addl (%rdi,%rcx,8), %eax');
  });

  it('calcula a dónde llega un salto hacia atrás', () => {
    expect(leer('x86-64', '75 f4', 0x18n)).toMatchObject({
      texto: 'jne 0xe',
      hace: 'Salta a la dirección 0xe si la bandera ZF vale 0 (no son iguales).',
    });
  });

  it('escribe movabs cuando los ocho bytes del número van dentro, aunque sea pequeño', () => {
    expect(leer('x86-64', '48 b8 07 00 00 00 00 00 00 00').texto).toBe('movabsq $7, %rax');
    expect(leer('x86-64', '48 c7 c0 07 00 00 00').texto).toBe('movq $7, %rax');
  });

  it('cuenta la copia en el sentido en que se mueve el dato', () => {
    expect(leer('x86-64', '89 f8').hace).toBe('Copia edi en eax.');
    expect(leer('x86-64', '89 45 fc').hace).toBe('Copia eax en los 4 bytes que hay en la dirección rbp − 4.');
    expect(leer('x86-64', '8b 45 fc').hace).toBe('Copia en eax los 4 bytes que hay en la dirección rbp − 4.');
    expect(leer('x86-64', 'c7 45 fc 07 00 00 00').hace).toBe(
      'Pone 7 en los 4 bytes que hay en la dirección rbp − 4.',
    );
  });

  it('pone `al` como código, porque también es una palabra', () => {
    expect(leer('x86-64', '00 00')).toMatchObject({
      texto: 'addb %al, (%rax)',
      hace: 'Suma `al` al byte que hay en la dirección rax.',
    });
    expect(leer('x86-64', '66 98')).toMatchObject({ hace: 'Extiende el signo de `al` hasta llenar ax.' });
  });

  it('un salto indirecto va a la dirección que hay escrita, y no al sitio en el que está escrita', () => {
    const casos = [
      ['ff 24 fd 25 10 40 00', 'Salta a donde dicen los 8 bytes que hay en la dirección 0x401025 + 8·rdi.'],
      ['ff e0', 'Salta a la dirección que hay en rax.'],
      ['eb 02', 'Salta a la dirección 0x4.'],
      [
        'ff 17',
        'Guarda en la pila la dirección de la instrucción siguiente y salta a donde dicen los 8 bytes que hay en la dirección rdi.',
      ],
      [
        'ff d0',
        'Guarda en la pila la dirección de la instrucción siguiente y salta a la dirección que hay en rax.',
      ],
      ['e8 00 00 00 00', 'Guarda en la pila la dirección de la instrucción siguiente y salta a 0x5.'],
    ] as const;
    expect(casos.map(([bytes]) => leer('x86-64', bytes).hace)).toEqual(casos.map(([, frase]) => frase));
  });

  it('sin registro base, un número grande es una dirección, y uno pequeño, un número', () => {
    const donde = (bytes: string) => /dirección (.*)\.$/u.exec(leer('x86-64', bytes).hace)?.[1];
    expect(donde('48 8b 04 cd 00 10 00 00')).toBe('0x1000 + 8·rcx');
    expect(donde('48 8b 04 cd ff 0f 00 00')).toBe('8·rcx + 4095');
    expect(donde('48 8b 04 cd f8 ff ff ff')).toBe('8·rcx − 8');
    expect(donde('48 8b 04 25 00 10 40 00')).toBe('0x401000');
    expect(donde('48 8b 04 25 f8 ff ff ff')).toBe('0xfffffffffffffff8');
    expect(donde('48 8b 81 00 10 00 00')).toBe('rcx + 4096');
    expect(donde('64 48 8b 04 25 28 00 00 00')).toBe('fs + 40');
    expect(donde('64 48 8b 04 25 f8 ff ff ff')).toBe('fs − 8');
    expect(donde('64 48 8b 41 08')).toBe('fs + rcx + 8');
  });

  it('no escribe un desplazamiento de cero delante de los paréntesis, como LLVM', () => {
    expect(leer('x86-64', '48 8d 14 c5 00 00 00 00').texto).toBe('leaq (,%rax,8), %rdx');
    expect(leer('x86-64', '48 8b 04 65 00 00 00 00').texto).toBe('movq (,%riz,2), %rax');
    expect(leer('x86-64', '48 8b 04 25 00 00 00 00').texto).toBe('movq 0, %rax');
  });

  it('no repite dos veces la misma dirección', () => {
    expect(leer('x86-64', '21 08').hace).toBe(
      'Hace la Y lógica de los 4 bytes que hay en la dirección rax y ecx, y guarda el resultado ahí mismo.',
    );
  });

  it('acepta quince bytes y rechaza dieciséis', () => {
    const nop = '66 0f 1f 84 00 00 00 00 00';
    expect(leer('x86-64', `${'66 '.repeat(6)}${nop}`).largo).toBe(15);
    expect(decodificar('x86-64', bytesDe(`${'66 '.repeat(7)}${nop}`), 0n)).toEqual({
      tipo: 'desconocida',
      motivo: 'Mide más de 15 bytes, y el procesador se niega a ejecutarla.',
    });
  });

  it('dice que falta un trozo cuando los bytes se acaban', () => {
    expect(decodificar('x86-64', bytesDe('48 03 04'), 0n).tipo).toBe('incompleta');
    expect(decodificar('x86-64', [], 0n).tipo).toBe('incompleta');
  });

  it('reconoce los bytes que en 64 bits dejaron de ser instrucciones', () => {
    expect(decodificar('x86-64', [0x06], 0n)).toEqual({
      tipo: 'desconocida',
      motivo: 'El byte 06 era una instrucción en los x86 de 32 bits y en el modo de 64 dejó de serlo.',
    });
  });
});

describe('RISC-V por dentro', () => {
  it('reparte una instrucción R en sus seis campos', () => {
    const leida = leer('riscv64', '33 86 c6 00');
    expect(leida.texto).toBe('add a2, a3, a2');
    expect(campo(leida, 'rs1')).toBe('01101');
    expect(campo(leida, 'rs2')).toBe('01100');
    expect(campo(leida, 'rd')).toBe('01100');
  });

  it('junta los dos trozos del inmediato de una escritura', () => {
    const leida = leer('riscv64', '23 38 d5 00');
    expect(leida.texto).toBe('sd a3, 16(a0)');
    expect(leida.campos.find(({ id }) => id === 'inmediato')).toMatchObject({
      tramos: [
        { alto: 31, bajo: 25 },
        { alto: 11, bajo: 7 },
      ],
      bits: '000000010000',
    });
  });

  it('todo ceros no es una instrucción, a propósito', () => {
    expect(decodificar('riscv64', [0, 0], 0n)).toEqual({
      tipo: 'desconocida',
      motivo: 'Dieciséis ceros no son una instrucción, para que ejecutar memoria vacía se note enseguida.',
    });
  });
});

describe('AArch64 por dentro', () => {
  it('lee las tres instrucciones del programa del capítulo', () => {
    expect(leer('aarch64', '40 05 80 d2')).toMatchObject({ texto: 'mov x0, #42', hace: 'Pone 42 en x0.' });
    expect(leer('aarch64', 'a8 0b 80 d2').texto).toBe('mov x8, #93');
    expect(leer('aarch64', '01 00 00 d4').texto).toBe('svc #0');
  });

  it('carga y adelanta el puntero en una sola instrucción', () => {
    expect(leer('aarch64', '09 84 40 f8')).toMatchObject({
      texto: 'ldr x9, [x0], #8',
      hace: 'Carga en x9 los 8 bytes que hay en la dirección x0 y después suma 8 a x0.',
    });
  });

  it('necesita cuatro bytes, ni uno menos', () => {
    expect(decodificar('aarch64', [0x40, 0x05, 0x80], 0n)).toEqual({
      tipo: 'incompleta',
      motivo: 'Una instrucción de AArch64 mide 4 bytes y aquí quedan 3.',
    });
  });
});
