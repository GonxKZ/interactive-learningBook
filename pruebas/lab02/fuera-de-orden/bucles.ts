/**
 * Doce bucles pequeños escritos dos veces, en RISC-V para nuestro modelo y en x86-64 para `llvm-mca` y para
 * la máquina. Cada uno hace lo mismo en los dos: las mismas operaciones con las mismas dependencias.
 *
 * El final de la vuelta son dos instrucciones en RISC-V (`addi` y `bnez`). En x86-64 son tres, `add`, `test`
 * y `jnz`, pero Zen 4 junta las dos últimas en una (AMD, 57647, apartado 2.9.3), así que cuentan igual.
 */
export interface Bucle {
  readonly id: string;
  readonly que: string;
  readonly riscv: readonly string[];
  readonly x86: readonly string[];
  /** Por qué la máquina o `llvm-mca` se apartan de nosotros más de un 10 %, si se apartan. */
  readonly porque?: string;
}

const seis = [1, 2, 3, 4, 5, 6] as const;

export const BUCLES: readonly Bucle[] = [
  {
    id: 'sumas-en-cadena',
    que: 'Cuatro sumas, cada una con el resultado de la anterior',
    riscv: Array.from({ length: 4 }, () => 'add a0, a0, a1'),
    x86: Array.from({ length: 4 }, () => 'addl %esi, %eax'),
  },
  {
    id: 'sumas-sueltas',
    que: 'Ocho sumas que no se necesitan entre sí',
    riscv: ['a0', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 's2'].map((donde) => `add ${donde}, ${donde}, a1`),
    x86: ['eax', 'ebx', 'edx', 'edi', 'r8d', 'r9d', 'r10d', 'r11d'].map((donde) => `addl %esi, %${donde}`),
    porque:
      '`llvm-mca` no junta `test` y `jnz` en una sola operación, y a las cuatro ALU les llega una más en cada vuelta. Sin esa pareja le sale lo mismo que a nosotros.',
  },
  {
    id: 'desplazamientos-sueltos',
    que: 'Ocho desplazamientos que no se necesitan entre sí',
    riscv: ['a0', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7', 's2'].map((donde) => `slli ${donde}, ${donde}, 1`),
    x86: ['eax', 'ebx', 'edx', 'edi', 'r8d', 'r9d', 'r10d', 'r11d'].map((donde) => `shll $1, %${donde}`),
  },
  {
    id: 'productos-en-cadena',
    que: 'Tres productos, cada uno con el resultado del anterior',
    riscv: Array.from({ length: 3 }, () => 'mul a0, a0, a1'),
    x86: Array.from({ length: 3 }, () => 'imull %esi, %eax'),
  },
  {
    id: 'productos-sueltos',
    que: 'Cuatro productos que no se necesitan entre sí',
    riscv: ['a0', 'a2', 'a3', 'a4'].map((donde) => `mul ${donde}, ${donde}, a1`),
    x86: ['eax', 'ebx', 'edx', 'edi'].map((donde) => `imull %esi, %${donde}`),
  },
  {
    id: 'flotantes-en-cadena',
    que: 'Tres sumas de coma flotante en una sola cuenta',
    riscv: Array.from({ length: 3 }, () => 'fadd.s fa0, fa0, ft0'),
    x86: Array.from({ length: 3 }, () => 'addss %xmm15, %xmm0'),
  },
  {
    id: 'flotantes-en-seis-cuentas',
    que: 'Seis sumas de coma flotante, cada una en su cuenta',
    riscv: seis.map((cual) => `fadd.s fa${String(cual)}, fa${String(cual)}, ft0`),
    x86: seis.map((cual) => `addss %xmm15, %xmm${String(cual)}`),
  },
  {
    id: 'producto-y-suma',
    que: 'Dos cuentas de coma flotante que multiplican y luego suman',
    riscv: ['fmul.s fa1, fa1, ft1', 'fadd.s fa1, fa1, ft0', 'fmul.s fa2, fa2, ft1', 'fadd.s fa2, fa2, ft0'],
    x86: ['mulss %xmm14, %xmm1', 'addss %xmm15, %xmm1', 'mulss %xmm14, %xmm2', 'addss %xmm15, %xmm2'],
  },
  {
    id: 'seguir-punteros',
    que: 'Dos cargas, cada una en la dirección que ha leído la anterior',
    riscv: ['lw s0, 0(s0)', 'lw s0, 0(s0)'],
    x86: ['movq (%r12), %r12', 'movq (%r12), %r12'],
    porque:
      '`llvm-mca` cuenta 5 ciclos por carga. AMD publica 4 si la dirección es un registro más un número pequeño (57647, pág. 40), y es lo que mide la máquina.',
  },
  {
    id: 'cargar-y-sumar',
    que: 'Tres cargas de sitios fijos y tres sumas con lo cargado',
    riscv: [
      'lw t1, 0(s1)',
      'lw t2, 4(s1)',
      'lw t3, 8(s1)',
      'add a0, a0, t1',
      'add a2, a2, t2',
      'add a3, a3, t3',
    ],
    x86: [
      'movl (%r13), %r8d',
      'movl 4(%r13), %r9d',
      'movl 8(%r13), %r10d',
      'addl %r8d, %eax',
      'addl %r9d, %ebx',
      'addl %r10d, %edx',
    ],
  },
  {
    id: 'guardar-y-leer',
    que: 'Guardar un número, volver a leerlo y sumarle uno',
    riscv: ['sw a0, 16(s1)', 'lw a0, 16(s1)', 'add a0, a0, a1'],
    x86: ['movl %eax, 16(%r13)', 'movl 16(%r13), %eax', 'addl %esi, %eax'],
    porque:
      'Nosotros pasamos el dato por la cola: 1 ciclo del almacenamiento, 4 de la carga y 1 de la suma. Zen 4 reconoce que se lee lo que se acaba de guardar y da el registro directamente, sin esperar a la memoria (Agner Fog, «The microarchitecture of Intel, AMD, and VIA CPUs», pág. 253). `llvm-mca` supone que una carga y un almacenamiento no van nunca a la misma dirección, y no ve la dependencia.',
  },
  {
    id: 'divisiones-en-cadena',
    que: 'Una división por 1, con el resultado de la anterior',
    riscv: ['div a0, a0, a5', 'or a0, a0, a5'],
    x86: ['cltd', 'idivl %r14d', 'orl %r14d, %eax'],
    porque:
      'La duración de una división depende del cociente: 8 ciclos y uno más por cada 9 bits (AMD, 57647, pág. 33). Nuestra cifra es la de un cociente de 32 bits, y aquí tiene 20.',
  },
];

const VUELTA = 'bucle';

/** El programa de RISC-V que da `vueltas` vueltas. */
export const enRiscv = ({ riscv }: Bucle, vueltas: number): string =>
  [`li t0, ${String(vueltas)}`, `${VUELTA}:`, ...riscv, 'addi t0, t0, -1', `bnez t0, ${VUELTA}`].join('\n');

/** El cuerpo del bucle en x86-64, como lo escriben GCC y LLVM. */
export const enX86 = ({ x86 }: Bucle, etiqueta: string): readonly string[] => [
  `${etiqueta}:`,
  ...x86,
  'addl $-1, %ecx',
  'testl %ecx, %ecx',
  `jnz ${etiqueta}`,
];
