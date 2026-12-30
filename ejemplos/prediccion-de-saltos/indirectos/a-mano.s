# Las mismas cuatro funciones, cada una donde le digamos. B, C y D son lo
# que hay desde el principio de `suma` hasta el de las otras tres.
.intel_syntax noprefix
.section .note.GNU-stack, "", @progbits
.text
.globl suma, mezcla, triplica, voltea
.p2align 8
suma:     lea rax, [rdi + 7]
          ret
.org suma + B
mezcla:   mov rax, rdi
          xor rax, 5
          ret
.org suma + C
triplica: lea rax, [rdi + rdi * 2]
          ret
.org suma + D
voltea:   mov rax, rdi
          not rax
          ret
