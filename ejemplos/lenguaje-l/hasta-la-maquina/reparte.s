# reparte.l traducido por el generador del libro, sin optimizar.
.intel_syntax noprefix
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
  push rsi
  push rdi
  push r8
  push r9
  push r10
  push r11
  sub rsp, 120
  movsd [rsp + 0], xmm0
  movsd [rsp + 8], xmm1
  movsd [rsp + 16], xmm2
  movsd [rsp + 24], xmm3
  movsd [rsp + 32], xmm4
  movsd [rsp + 40], xmm5
  movsd [rsp + 48], xmm6
  movsd [rsp + 56], xmm7
  movsd [rsp + 64], xmm8
  movsd [rsp + 72], xmm9
  movsd [rsp + 80], xmm10
  movsd [rsp + 88], xmm11
  movsd [rsp + 96], xmm12
  movsd [rsp + 104], xmm13
  mov rdi, rax
  call l_reserva
  movsd xmm0, [rsp + 0]
  movsd xmm1, [rsp + 8]
  movsd xmm2, [rsp + 16]
  movsd xmm3, [rsp + 24]
  movsd xmm4, [rsp + 32]
  movsd xmm5, [rsp + 40]
  movsd xmm6, [rsp + 48]
  movsd xmm7, [rsp + 56]
  movsd xmm8, [rsp + 64]
  movsd xmm9, [rsp + 72]
  movsd xmm10, [rsp + 80]
  movsd xmm11, [rsp + 88]
  movsd xmm12, [rsp + 96]
  movsd xmm13, [rsp + 104]
  add rsp, 120
  pop r11
  pop r10
  pop r9
  pop r8
  pop rdi
  pop rsi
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
  mov edi, 3
  mov esi, l_linea[rip]
  mov edx, l_columna[rip]
  sub rsp, 8
  call l_error

# region: reparte
"f.reparte":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L34_0:
  mov r8, rsi
  xor edi, edi
  xor esi, esi
  xor esi, esi
  xor esi, esi
.L34_1:
  cmp rsi, r8
  jge .L34_3
.L34_2:
  cmp qword ptr l_presupuesto[rip], 0
  je .L34_p4_5_5
  sub qword ptr l_presupuesto[rip], 1
  mov rax, rsi
  mov rcx, 3
  cqo
  idiv rcx
  mov r9, rdx
  mov rax, rsi
  mov rcx, 3
  cqo
  idiv rcx
  mov r10, rax
  cmp r9, 0
  je .L34_4
.L34_6:
  jmp .L34_5
.L34_4:
  add rdi, r10
  jo .L34_p1_9_27
.L34_5:
  add rsi, 1
  jmp .L34_1
.L34_3:
  mov rax, rdi
  leave
  ret
.L34_p4_5_5:
  mov edi, 4
  mov esi, 5
  mov edx, 5
  call l_error
.L34_p1_9_27:
  mov edi, 1
  mov esi, 9
  mov edx, 27
  call l_error
# endregion

"f.principal":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L44_0:
  cmp qword ptr l_presupuesto[rip], 0
  je .L44_p4_16_19
  sub qword ptr l_presupuesto[rip], 1
  cmp qword ptr l_niveles[rip], 9
  jb .L44_p5_16_19
  sub qword ptr l_niveles[rip], 9
  mov rsi, 10
  xor edi, edi
  call "f.reparte"
  add qword ptr l_niveles[rip], 9
  mov rsi, rax
  mov rdi, rsi
  call l_texto_e
  mov rsi, rax
  mov rdi, rsi
  mov esi, 16
  mov edx, 5
  call l_escribe
  leave
  ret
.L44_p4_16_19:
  mov edi, 4
  mov esi, 16
  mov edx, 19
  call l_error
.L44_p5_16_19:
  mov edi, 5
  mov esi, 16
  mov edx, 19
  call l_error

.section .data.rel.ro, "aw"
.balign 8
"v.f.reparte": .quad "f.reparte", 9
"v.f.principal": .quad "f.principal", 7
"v.n.escribe": .quad "n.escribe", 0
"v.n.raiz": .quad "n.raiz", 0
"v.n.suelo": .quad "n.suelo", 0
"v.n.num": .quad "n.num", 0
"v.n.ent": .quad "n.ent", 0
.globl l_declaraciones, l_principal, l_reglas, l_cuantas_declaraciones, l_cuantas_reglas
l_declaraciones:
l_principal:
  .quad .Lt0, "f.principal", 7
  .long 15, 4
l_reglas:
l_cuantas_declaraciones: .quad 0
l_cuantas_reglas: .quad 0
.section .rodata
.balign 16
.Lsigno: .quad 0x8000000000000000, 0
.Lsin_signo: .quad 0x7fffffffffffffff, 0
.balign 8
.Lt0: .quad 9
  .byte 112, 114, 105, 110, 99, 105, 112, 97, 108

.section .note.GNU-stack, "", @progbits
