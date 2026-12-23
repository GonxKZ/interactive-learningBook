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

"g.21.calcula":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L21_0:
  lea rsi, "v.fn.20"[rip]
  mov rax, rsi
  mov "g.DOBLE"[rip], rax
  leave
  ret

"g.25.calcula":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L25_0:
  mov rax, 7
  mov rcx, 2
  cqo
  idiv rcx
  mov rsi, rax
  mov rax, rsi
  mov "g.ENTRE"[rip], rax
  leave
  ret

"fn.20":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L20_0:
  add rsi, rsi
  jo .L20_p1_2_44
  mov rax, rsi
  leave
  ret
.L20_p1_2_44:
  mov edi, 1
  mov esi, 2
  mov edx, 44
  call l_error

"f.cuentas":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L59_0:
  mov r9, rsi
  mov r8, rdx
  mov rsi, r8
  imul rsi, 3
  jo .L59_p1_5_17
  mov rax, r9
  sub rax, rsi
  mov rsi, rax
  jo .L59_p1_5_13
  neg rsi
  jo .L59_p1_6_7
  mov rax, rsi
  mov rcx, r8
  test rcx, rcx
  je .L59_p2_6_10
  cmp rcx, -1
  jne .L59_i1
  neg rax
  jo .L59_p1_6_10
  jmp .L59_i2
.L59_i1:
  cqo
  idiv rcx
.L59_i2:
  mov rsi, rax
  mov rax, rsi
  mov rcx, 5
  cqo
  idiv rcx
  mov rsi, rdx
  mov rax, rsi
  mov rcx, rax
  neg rax
  jo .L59_p1_7_12
  cmovs rax, rcx
  mov rdi, rax
  mov rax, r9
  mov rcx, r8
  cmp rax, rcx
  cmovg rax, rcx
  mov rsi, rax
  add rdi, rsi
  jo .L59_p1_7_19
  mov rax, r9
  mov rcx, r8
  cmp rax, rcx
  cmovl rax, rcx
  mov rsi, rax
  mov rax, rdi
  sub rax, rsi
  mov rsi, rax
  jo .L59_p1_7_31
  mov rax, rsi
  leave
  ret
.L59_p1_5_17:
  mov edi, 1
  mov esi, 5
  mov edx, 17
  call l_error
.L59_p1_5_13:
  mov edi, 1
  mov esi, 5
  mov edx, 13
  call l_error
.L59_p1_6_7:
  mov edi, 1
  mov esi, 6
  mov edx, 7
  call l_error
.L59_p2_6_10:
  mov edi, 2
  mov esi, 6
  mov edx, 10
  call l_error
.L59_p1_6_10:
  mov edi, 1
  mov esi, 6
  mov edx, 10
  call l_error
.L59_p1_7_12:
  mov edi, 1
  mov esi, 7
  mov edx, 12
  call l_error
.L59_p1_7_19:
  mov edi, 1
  mov esi, 7
  mov edx, 19
  call l_error
.L59_p1_7_31:
  mov edi, 1
  mov esi, 7
  mov edx, 31
  call l_error

"f.reales":
  push rbp
  mov rbp, rsp
  sub rsp, 48
.L99_0:
  movsd [rbp - 24], xmm0
  movsd [rbp - 32], xmm1
  movsd xmm0, [rbp - 24]
  movapd xmm14, xmm0
  xorpd xmm14, .Lsigno[rip]
  movapd xmm1, xmm14
  movsd xmm0, [rbp - 32]
  mulsd xmm0, .Ln0[rip]
  addsd xmm0, xmm1
  movsd [rbp - 40], xmm0
  movsd xmm0, [rbp - 24]
  movsd xmm1, .Ln1[rip]
  divsd xmm1, xmm0
  movsd xmm0, [rbp - 32]
  movapd xmm15, xmm0
  movapd xmm0, xmm1
  movapd xmm1, xmm15
  call fmod@PLT
  movsd xmm1, [rbp - 40]
  movapd xmm14, xmm1
  subsd xmm14, xmm0
  movapd xmm0, xmm14
  movapd xmm14, xmm0
  andpd xmm14, .Lsin_signo[rip]
  movapd xmm1, xmm14
  movsd xmm0, [rbp - 24]
  sqrtsd xmm0, xmm0
  movapd xmm14, xmm1
  movapd xmm15, xmm0
  call l_menor_n
  movapd xmm2, xmm14
  movsd xmm0, [rbp - 32]
  roundsd xmm1, xmm0, 9
  movsd xmm0, [rbp - 24]
  comisd xmm0, .Ln2[rip]
  jb .L99_p3_11_53
  comisd xmm0, .Ln3[rip]
  jae .L99_p3_11_53
  cvttsd2si rsi, xmm0
  xorps xmm0, xmm0
  cvtsi2sd xmm0, rsi
  movapd xmm14, xmm1
  movapd xmm15, xmm0
  call l_mayor_n
  movapd xmm0, xmm14
  addsd xmm0, xmm2
  leave
  ret
.L99_p3_11_53:
  mov edi, 3
  mov esi, 11
  mov edx, 53
  call l_error

"f.textos":
  push rbp
  mov rbp, rsp
  sub rsp, 48
  mov [rbp - 24], rbx
  mov [rbp - 32], r12
  mov [rbp - 40], r13
.L139_0:
  movsd [rbp - 48], xmm0
  mov r13, rsi
  mov rbx, rdx
  mov r12, rcx
  mov rdi, r13
  lea rsi, .Lt0[rip]
  mov edx, 14
  mov ecx, 8
  call l_iguales
  movzx esi, al
  test esi, esi
  je .L139_3
.L139_5:
  jmp .L139_4
.L139_3:
  mov rsi, r13
  lea rdi, .Lt1[rip]
  mov edx, 14
  mov ecx, 25
  call l_une
  mov rsi, rax
  mov rdi, r13
  mov edx, 14
  mov ecx, 18
  call l_iguales
  movzx esi, al
  mov rax, rsi
  xor eax, 1
  mov rsi, rax
.L139_4:
  test esi, esi
  je .L139_2
.L139_1:
  mov rax, rbx
  lea rcx, l_cierto[rip]
  test eax, eax
  lea rax, l_falso[rip]
  cmovne rax, rcx
  mov rbx, rax
  movsd xmm0, [rbp - 48]
  call l_texto_n
  mov rsi, rax
  mov rdi, rbx
  mov edx, 14
  mov ecx, 49
  call l_une
  mov rsi, rax
  mov rdi, rsi
  mov esi, 14
  mov edx, 32
  call l_escribe
.L139_2:
  mov rdi, r12
  call l_texto_e
  mov rsi, rax
  mov rdi, r13
  mov edx, 15
  mov ecx, 21
  call l_une
  mov rsi, rax
  mov rax, rsi
  mov rbx, [rbp - 24]
  mov r12, [rbp - 32]
  mov r13, [rbp - 40]
  leave
  ret

"f.ordenes":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L205_0:
  mov rdi, rdx
  cmp rsi, 1
  sete al
  movzx r8d, al
  test r8d, r8d
  je .L205_9
.L205_23:
  jmp .L205_10
.L205_9:
  cmp rsi, 2
  setne al
  movzx r8d, al
.L205_10:
  test r8d, r8d
  je .L205_7
.L205_24:
  jmp .L205_8
.L205_7:
  cmp rsi, 3
  setl al
  movzx r8d, al
.L205_8:
  test r8d, r8d
  je .L205_5
.L205_25:
  jmp .L205_6
.L205_5:
  cmp rsi, 4
  setle al
  movzx r8d, al
.L205_6:
  test r8d, r8d
  je .L205_3
.L205_26:
  jmp .L205_4
.L205_3:
  cmp rsi, 5
  setg al
  movzx r8d, al
.L205_4:
  test r8d, r8d
  je .L205_1
.L205_27:
  jmp .L205_2
.L205_1:
  cmp rsi, 6
  setge al
  movzx r8d, al
.L205_2:
  ucomisd xmm0, .Ln4[rip]
  sete al
  setnp cl
  and al, cl
  movzx esi, al
  test esi, esi
  jne .L205_19
.L205_28:
  jmp .L205_20
.L205_19:
  ucomisd xmm0, .Ln5[rip]
  setne al
  setp cl
  or al, cl
  movzx esi, al
.L205_20:
  test esi, esi
  jne .L205_17
.L205_29:
  jmp .L205_18
.L205_17:
  movsd xmm14, .Ln6[rip]
  comisd xmm14, xmm0
  seta al
  movzx esi, al
.L205_18:
  test esi, esi
  jne .L205_15
.L205_30:
  jmp .L205_16
.L205_15:
  movsd xmm14, .Ln7[rip]
  comisd xmm14, xmm0
  setae al
  movzx esi, al
.L205_16:
  test esi, esi
  jne .L205_13
.L205_31:
  jmp .L205_14
.L205_13:
  comisd xmm0, .Ln8[rip]
  seta al
  movzx esi, al
.L205_14:
  test esi, esi
  jne .L205_11
.L205_32:
  jmp .L205_12
.L205_11:
  comisd xmm0, .Ln9[rip]
  setae al
  movzx esi, al
.L205_12:
  cmp r8, rsi
  sete al
  movzx esi, al
  test esi, esi
  jne .L205_21
.L205_33:
  jmp .L205_22
.L205_21:
  cmp rdi, 1
  sete al
  movzx esi, al
.L205_22:
  mov rax, rsi
  leave
  ret

"f.ramas_vacias":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L212_0:
.L212_1:
  jmp .L212_3
.L212_2:
.L212_3:
  leave
  ret

"f.ramas":
  push rbp
  mov rbp, rsp
  sub rsp, 32
  mov [rbp - 24], rbx
.L245_0:
  mov rbx, rsi
  cmp rbx, 0
  jge .L245_2
.L245_1:
  xor eax, eax
  mov rbx, [rbp - 24]
  leave
  ret
.L245_2:
  cmp rbx, 1
  jge .L245_5
.L245_4:
  cmp qword ptr l_presupuesto[rip], 0
  je .L245_p4_24_44
  sub qword ptr l_presupuesto[rip], 1
  cmp qword ptr l_niveles[rip], 4
  jb .L245_p5_24_44
  sub qword ptr l_niveles[rip], 4
  xor edi, edi
  call "f.ramas_vacias"
  add qword ptr l_niveles[rip], 4
  jmp .L245_6
.L245_5:
  mov rax, 2
  mov rbx, [rbp - 24]
  leave
  ret
.L245_6:
.L245_3:
  cmp rbx, 7
  jle .L245_8
.L245_7:
  mov rax, 1
  mov rbx, [rbp - 24]
  leave
  ret
.L245_8:
  mov rax, 3
  mov rbx, [rbp - 24]
  leave
  ret
.L245_p4_24_44:
  mov edi, 4
  mov esi, 24
  mov edx, 44
  call l_error
.L245_p5_24_44:
  mov edi, 5
  mov esi, 24
  mov edx, 44
  call l_error

"f.bucles":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L294_0:
  mov r9, rsi
  mov eax, 8
  call l_pide
  mov qword ptr [rax], 0
  mov r10, rax
  xor esi, esi
.L294_1:
  cmp rsi, r9
  jge .L294_3
.L294_2:
  cmp qword ptr l_presupuesto[rip], 0
  je .L294_p4_29_3
  sub qword ptr l_presupuesto[rip], 1
  mov rdi, rsi
  mov r8, r9
.L294_4:
  cmp rdi, r8
  jge .L294_6
.L294_5:
  cmp qword ptr l_presupuesto[rip], 0
  je .L294_p4_29_23
  sub qword ptr l_presupuesto[rip], 1
  mov r11, [r10]
  add r11, rdi
  jo .L294_p1_29_55
  mov [r10], r11
  add rdi, 1
  jmp .L294_4
.L294_6:
  add rsi, 1
  jmp .L294_1
.L294_3:
  xor esi, esi
  mov rdi, 1
.L294_7:
  cmp rsi, rdi
  jge .L294_9
.L294_8:
  cmp qword ptr l_presupuesto[rip], 0
  je .L294_p4_30_3
  sub qword ptr l_presupuesto[rip], 1
  mov eax, 8
  call l_pide
  mov [rax], rsi
  mov rsi, rax
  mov eax, 24
  call l_pide
  lea rcx, "fn.272"[rip]
  mov [rax], rcx
  mov qword ptr [rax + 8], 4
  mov [rax + 16], rsi
  mov rsi, rax
  mov rax, rsi
  leave
  ret
.L294_9:
  mov eax, 24
  call l_pide
  lea rcx, "fn.291"[rip]
  mov [rax], rcx
  mov qword ptr [rax + 8], 7
  mov [rax + 16], r10
  mov rsi, rax
  mov rax, rsi
  leave
  ret
.L294_p4_29_3:
  mov edi, 4
  mov esi, 29
  mov edx, 3
  call l_error
.L294_p4_29_23:
  mov edi, 4
  mov esi, 29
  mov edx, 23
  call l_error
.L294_p1_29_55:
  mov edi, 1
  mov esi, 29
  mov edx, 55
  call l_error
.L294_p4_30_3:
  mov edi, 4
  mov esi, 30
  mov edx, 3
  call l_error

"fn.272":
  push rbp
  mov rbp, rsp
  sub rsp, 16
  mov [rbp - 8], rdi
.L272_0:
  mov rax, [rbp - 8]
  mov rsi, [rax + 16]
  mov rsi, [rsi]
  mov rax, rsi
  leave
  ret

"fn.291":
  push rbp
  mov rbp, rsp
  sub rsp, 16
  mov [rbp - 8], rdi
.L291_0:
  mov rax, [rbp - 8]
  mov rsi, [rax + 16]
  mov rsi, [rsi]
  add rsi, 1
  jo .L291_p1_31_38
  mov rax, [rbp - 8]
  mov rdi, [rax + 16]
  mov [rdi], rsi
  mov rax, [rbp - 8]
  mov rsi, [rax + 16]
  mov eax, 24
  call l_pide
  lea rcx, "fn.285"[rip]
  mov [rax], rcx
  mov qword ptr [rax + 8], 4
  mov [rax + 16], rsi
  mov rsi, rax
  mov rax, rsi
  mov [rbp - 16], rax
  mov dword ptr l_linea[rip], 31
  mov dword ptr l_columna[rip], 97
  mov rcx, [rax + 8]
  test rcx, rcx
  je .L291_i1
  cmp qword ptr l_presupuesto[rip], 0
  je .L291_p4_31_97
  sub qword ptr l_presupuesto[rip], 1
  cmp l_niveles[rip], rcx
  jb .L291_p5_31_97
  sub l_niveles[rip], rcx
.L291_i1:
  mov rdi, [rbp - 16]
  call [rdi]
  mov rcx, [rbp - 16]
  mov rcx, [rcx + 8]
  add l_niveles[rip], rcx
  mov rsi, rax
  mov rax, rsi
  leave
  ret
.L291_p1_31_38:
  mov edi, 1
  mov esi, 31
  mov edx, 38
  call l_error
.L291_p4_31_97:
  mov edi, 4
  mov esi, 31
  mov edx, 97
  call l_error
.L291_p5_31_97:
  mov edi, 5
  mov esi, 31
  mov edx, 97
  call l_error

"fn.285":
  push rbp
  mov rbp, rsp
  sub rsp, 16
  mov [rbp - 8], rdi
.L285_0:
  mov rax, [rbp - 8]
  mov rsi, [rax + 16]
  mov rsi, [rsi]
  mov rax, rsi
  leave
  ret

"f.ent_de":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L301_0:
  mov rax, rsi
  leave
  ret

"f.valores":
  push rbp
  mov rbp, rsp
  sub rsp, 32
  mov [rbp - 24], rbx
.L345_0:
  mov r9, rsi
  mov r8, rdx
  mov rsi, [r8 + 0]
  mov rax, rsi
  xor eax, 1
  mov rdi, rax
  mov rsi, "g.DOBLE"[rip]
  mov eax, 32
  call l_pide
  mov [rax + 0], rdi
  mov rcx, [r8 + 8]
  mov [rax + 8], rcx
  mov [rax + 16], rsi
  mov rcx, [r8 + 24]
  mov [rax + 24], rcx
  mov rsi, rax
  mov rbx, [rsi + 24]
  movsd xmm0, [r8 + 8]
  mov rax, r9
  mov [rbp - 16], rax
  mov dword ptr l_linea[rip], 36
  mov dword ptr l_columna[rip], 57
  mov rcx, [rax + 8]
  test rcx, rcx
  je .L345_i1
  cmp qword ptr l_presupuesto[rip], 0
  je .L345_p4_36_57
  sub qword ptr l_presupuesto[rip], 1
  cmp l_niveles[rip], rcx
  jb .L345_p5_36_57
  sub l_niveles[rip], rcx
.L345_i1:
  mov rdi, [rbp - 16]
  call [rdi]
  mov rcx, [rbp - 16]
  mov rcx, [rcx + 8]
  add l_niveles[rip], rcx
  mov eax, 32
  call l_pide
  mov qword ptr [rax + 0], 0
  movsd [rax + 8], xmm0
  lea rcx, "v.f.ent_de"[rip]
  mov [rax + 16], rcx
  mov [rax + 24], rbx
  mov rbx, rax
  lea rsi, "v.n.raiz"[rip]
  movsd xmm0, [rbx + 8]
  mov rax, rsi
  mov [rbp - 16], rax
  mov dword ptr l_linea[rip], 38
  mov dword ptr l_columna[rip], 3
  mov rcx, [rax + 8]
  test rcx, rcx
  je .L345_i2
  cmp qword ptr l_presupuesto[rip], 0
  je .L345_p4_38_3
  sub qword ptr l_presupuesto[rip], 1
  cmp l_niveles[rip], rcx
  jb .L345_p5_38_3
  sub l_niveles[rip], rcx
.L345_i2:
  mov rdi, [rbp - 16]
  call [rdi]
  mov rcx, [rbp - 16]
  mov rcx, [rcx + 8]
  add l_niveles[rip], rcx
  mov rsi, [rbx + 16]
  mov rax, rsi
  mov [rbp - 16], rax
  mov dword ptr l_linea[rip], 39
  mov dword ptr l_columna[rip], 12
  mov rcx, [rax + 8]
  test rcx, rcx
  je .L345_i3
  cmp qword ptr l_presupuesto[rip], 0
  je .L345_p4_39_12
  sub qword ptr l_presupuesto[rip], 1
  cmp l_niveles[rip], rcx
  jb .L345_p5_39_12
  sub l_niveles[rip], rcx
.L345_i3:
  mov rsi, 1
  mov rdi, [rbp - 16]
  call [rdi]
  mov rcx, [rbp - 16]
  mov rcx, [rcx + 8]
  add l_niveles[rip], rcx
  mov rsi, rax
  mov rax, rsi
  mov rbx, [rbp - 24]
  leave
  ret
.L345_p4_36_57:
  mov edi, 4
  mov esi, 36
  mov edx, 57
  call l_error
.L345_p5_36_57:
  mov edi, 5
  mov esi, 36
  mov edx, 57
  call l_error
.L345_p4_38_3:
  mov edi, 4
  mov esi, 38
  mov edx, 3
  call l_error
.L345_p5_38_3:
  mov edi, 5
  mov esi, 38
  mov edx, 3
  call l_error
.L345_p4_39_12:
  mov edi, 4
  mov esi, 39
  mov edx, 12
  call l_error
.L345_p5_39_12:
  mov edi, 5
  mov esi, 39
  mov edx, 12
  call l_error

"f.quieta":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L362_0:
  mov rdi, rsi
  movsd xmm0, l_lado[rip]
  subsd xmm0, l_radio[rip]
  mov rsi, [rdi + 40]
  mov eax, 48
  call l_pide
  mov rcx, [rdi + 0]
  mov [rax + 0], rcx
  movsd [rax + 8], xmm0
  mov rcx, [rdi + 16]
  mov [rax + 16], rcx
  mov rcx, [rdi + 24]
  mov [rax + 24], rcx
  mov rcx, [rdi + 32]
  mov [rax + 32], rcx
  mov [rax + 40], rsi
  mov rsi, rax
  mov rax, rsi
  leave
  ret

"f.principal":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L388_0:
  cmp qword ptr l_presupuesto[rip], 0
  je .L388_p4_42_18
  sub qword ptr l_presupuesto[rip], 1
  cmp qword ptr l_niveles[rip], 10
  jb .L388_p5_42_18
  sub qword ptr l_niveles[rip], 10
  mov rsi, 3
  xor edi, edi
  call "f.bucles"
  add qword ptr l_niveles[rip], 10
  mov rsi, rax
  mov rax, rsi
  mov [rbp - 16], rax
  mov dword ptr l_linea[rip], 42
  mov dword ptr l_columna[rip], 18
  mov rcx, [rax + 8]
  test rcx, rcx
  je .L388_i1
  cmp qword ptr l_presupuesto[rip], 0
  je .L388_p4_42_18
  sub qword ptr l_presupuesto[rip], 1
  cmp l_niveles[rip], rcx
  jb .L388_p5_42_18
  sub l_niveles[rip], rcx
.L388_i1:
  mov rdi, [rbp - 16]
  call [rdi]
  mov rcx, [rbp - 16]
  mov rcx, [rcx + 8]
  add l_niveles[rip], rcx
  mov rsi, rax
  lea rdi, "v.fn.375"[rip]
  mov rsi, "g.DOBLE"[rip]
  mov eax, 32
  call l_pide
  mov qword ptr [rax + 0], 1
  mov rcx, .Ln4[rip]
  mov [rax + 8], rcx
  mov [rax + 16], rsi
  mov qword ptr [rax + 24], 3
  mov rsi, rax
  cmp qword ptr l_presupuesto[rip], 0
  je .L388_p4_42_31
  sub qword ptr l_presupuesto[rip], 1
  cmp qword ptr l_niveles[rip], 8
  jb .L388_p5_42_31
  sub qword ptr l_niveles[rip], 8
  mov rdx, rsi
  mov rsi, rdi
  xor edi, edi
  call "f.valores"
  add qword ptr l_niveles[rip], 8
  mov rsi, rax
  leave
  ret
.L388_p4_42_18:
  mov edi, 4
  mov esi, 42
  mov edx, 18
  call l_error
.L388_p5_42_18:
  mov edi, 5
  mov esi, 42
  mov edx, 18
  call l_error
.L388_p4_42_31:
  mov edi, 4
  mov esi, 42
  mov edx, 31
  call l_error
.L388_p5_42_31:
  mov edi, 5
  mov esi, 42
  mov edx, 31
  call l_error

"fn.375":
  push rbp
  mov rbp, rsp
  sub rsp, 16
.L375_0:
  leave
  ret

.section .data.rel.ro, "aw"
.balign 8
"v.fn.20": .quad "fn.20", 5
"v.f.cuentas": .quad "f.cuentas", 7
"v.f.reales": .quad "f.reales", 8
"v.f.textos": .quad "f.textos", 9
"v.f.ordenes": .quad "f.ordenes", 10
"v.f.ramas_vacias": .quad "f.ramas_vacias", 4
"v.f.ramas": .quad "f.ramas", 8
"v.f.bucles": .quad "f.bucles", 10
"v.fn.272": .quad "fn.272", 4
"v.fn.291": .quad "fn.291", 7
"v.fn.285": .quad "fn.285", 4
"v.f.ent_de": .quad "f.ent_de", 4
"v.f.valores": .quad "f.valores", 8
"v.f.quieta": .quad "f.quieta", 7
"v.f.principal": .quad "f.principal", 8
"v.fn.375": .quad "fn.375", 4
"v.n.escribe": .quad "n.escribe", 0
"v.n.raiz": .quad "n.raiz", 0
"v.n.suelo": .quad "n.suelo", 0
"v.n.num": .quad "n.num", 0
"v.n.ent": .quad "n.ent", 0
.globl l_declaraciones, l_principal, l_reglas, l_cuantas_declaraciones, l_cuantas_reglas
l_declaraciones:
  .quad "g.21.calcula"
  .quad "g.25.calcula"
l_principal:
  .quad .Lt3, "f.principal", 8
  .long 42, 4
l_reglas:
  .quad .Lt2, "f.quieta", 7
  .long 41, 7
l_cuantas_declaraciones: .quad 2
l_cuantas_reglas: .quad 1
.section .rodata
.balign 16
.Lsigno: .quad 0x8000000000000000, 0
.Lsin_signo: .quad 0x7fffffffffffffff, 0
.Ln0: .quad 0x3fb999999999999a
.Ln1: .quad 0x4004000000000000
.Ln2: .quad 0xc3e0000000000000
.Ln3: .quad 0x43e0000000000000
.Ln4: .quad 0x3ff0000000000000
.Ln5: .quad 0x4000000000000000
.Ln6: .quad 0x4008000000000000
.Ln7: .quad 0x4010000000000000
.Ln8: .quad 0x4014000000000000
.Ln9: .quad 0x4018000000000000
.balign 8
.Lt0: .quad 0
.balign 8
.Lt1: .quad 2
  .byte 195, 161
.balign 8
.Lt2: .quad 6
  .byte 113, 117, 105, 101, 116, 97
.balign 8
.Lt3: .quad 9
  .byte 112, 114, 105, 110, 99, 105, 112, 97, 108
.data
.balign 8
"g.DOBLE": .quad 0
"g.ENTRE": .quad 0

.section .note.GNU-stack, "", @progbits
