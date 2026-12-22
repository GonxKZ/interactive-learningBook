/** Lo que va delante de cualquier programa de L traducido a x86-64: las pocas ayudas que usa el código generado. */
import { CLASES_DE_FALLO } from '../fallos.ts';

const CONVERSION = CLASES_DE_FALLO.indexOf('conversion-invalida') + 1;
const DE_PASO = ['rsi', 'rdi', 'r8', 'r9', 'r10', 'r11'];
const REALES = Array.from({ length: 14 }, (_, i) => i);

export const PRELUDIO_DE_X86 = `.intel_syntax noprefix
.section .rodata
.balign 8
l_cierto: .quad 6
  .ascii "cierto"
.balign 8
l_falso: .quad 5
  .ascii "falso"
.balign 8
.Lmenos_dos_a_la_63: .quad 0xc3e0000000000000
.Ldos_a_la_63: .quad 0x43e0000000000000
.text

# Pide tantos bytes como diga rax y deja ahí la dirección. No toca los registros que se reparten.
l_pide:
${DE_PASO.map((registro) => `  push ${registro}`).join('\n')}
  sub rsp, 120
${REALES.map((i) => `  movsd [rsp + ${8 * i}], xmm${i}`).join('\n')}
  mov rdi, rax
  call l_reserva
${REALES.map((i) => `  movsd xmm${i}, [rsp + ${8 * i}]`).join('\n')}
  add rsp, 120
${DE_PASO.toReversed()
  .map((registro) => `  pop ${registro}`)
  .join('\n')}
  ret

# El menor de xmm14 y xmm15, en xmm14. Con nan da nan, y -0.0 es menor que 0.0.
l_menor_n:
  ucomisd xmm14, xmm15
  jp 2f
  jne 1f
  orpd xmm14, xmm15
  ret
1:
  minsd xmm14, xmm15
  ret
2:
  addsd xmm14, xmm15
  ret

# El mayor de los dos, con las mismas reglas.
l_mayor_n:
  ucomisd xmm14, xmm15
  jp 2f
  jne 1f
  andpd xmm14, xmm15
  ret
1:
  maxsd xmm14, xmm15
  ret
2:
  addsd xmm14, xmm15
  ret

# Las funciones nativas, por si el programa las usa como valor.
"n.escribe":
  mov rdi, rsi
  mov esi, l_linea[rip]
  mov edx, l_columna[rip]
  jmp l_escribe
"n.raiz":
  sqrtsd xmm0, xmm0
  ret
"n.suelo":
  roundsd xmm0, xmm0, 9
  ret
"n.num":
  xorps xmm0, xmm0
  cvtsi2sd xmm0, rsi
  ret
"n.ent":
  comisd xmm0, .Lmenos_dos_a_la_63[rip]
  jb 1f
  comisd xmm0, .Ldos_a_la_63[rip]
  jae 1f
  cvttsd2si rax, xmm0
  ret
1:
  mov edi, ${CONVERSION}
  mov esi, l_linea[rip]
  mov edx, l_columna[rip]
  sub rsp, 8
  call l_error`;
