/** Los programas de las escenas, tal como los escribiría un compilador. */

const EMPIEZA = `_start:
    call  main
    movl  %eax, %edi
    movl  $60, %eax
    syscall`;

export const RESTA = `_start:
    movq  $10, %rdi
    movq  $3, %rsi
    call  resta
    movq  %rax, %rdi
    movl  $60, %eax
    syscall
resta:
    pushq %rdi
    pushq %rsi
    popq  %rdi
    popq  %rsi
    movq  %rdi, %rax
    subq  %rsi, %rax
    ret`;

export const CUADRADOS = `${EMPIEZA}
main:
    subq  $8, %rsp
    movl  $3, %edi
    movl  $4, %esi
    call  suma_de_cuadrados
    addq  $8, %rsp
    ret
suma_de_cuadrados:
    pushq %rbp
    pushq %rbx
    subq  $8, %rsp
    movq  %rsi, %rbp
    call  cuadrado
    movq  %rax, %rbx
    movq  %rbp, %rdi
    call  cuadrado
    addq  %rbx, %rax
    addq  $8, %rsp
    popq  %rbx
    popq  %rbp
    ret
cuadrado:
    movq  %rdi, %rax
    imulq %rdi, %rax
    ret`;

export const FACTORIAL = `_start:
    movl  $4, %edi
    call  factorial
    movl  %eax, %edi
    movl  $60, %eax
    syscall
factorial:
    cmpq  $1, %rdi
    jle   uno
    pushq %rbx
    movq  %rdi, %rbx
    decq  %rdi
    call  factorial
    imulq %rbx, %rax
    popq  %rbx
    ret
uno:
    movl  $1, %eax
    ret`;

const MAIN_QUE_SALUDA = `${EMPIEZA}
main:
    pushq %rbp
    movq  %rsp, %rbp
    call  saluda
    movl  $0, %eax
    popq  %rbp
    ret`;

/** Hace lo que hacía `gets`: pide la línea entera sin decir cuánto cabe. */
const LEE = `lee:
    movq  %rdi, %rsi          # dónde ponerlo
    xorl  %edi, %edi          # de la entrada
    movl  $4096, %edx         # muchos más de los que caben
    xorl  %eax, %eax          # leer
    syscall
    movb  $0, (%rsi,%rax)     # el cero del final
    ret`;

const NADIE_LA_LLAMA = `nadie_la_llama:
    movl  $42, %edi
    movl  $60, %eax
    syscall`;

export const SALUDA = `${MAIN_QUE_SALUDA}
saluda:
    pushq %rbp
    movq  %rsp, %rbp
    subq  $16, %rsp
    leaq  -16(%rbp), %rdi     # nombre
    call  lee
    leave
    ret
${LEE}
${NADIE_LA_LLAMA}`;

export const SALUDA_CON_CANARIO = `${MAIN_QUE_SALUDA}
saluda:
    pushq %rbp
    movq  %rsp, %rbp
    subq  $32, %rsp
    movq  %fs:40, %rax        # el canario de este proceso
    movq  %rax, -8(%rbp)
    xorl  %eax, %eax
    leaq  -32(%rbp), %rdi     # nombre
    call  lee
    movq  -8(%rbp), %rax
    subq  %fs:40, %rax        # ¿sigue igual?
    je    intacto
    call  canario_roto
intacto:
    leave
    ret
${LEE}
canario_roto:
    movl  $134, %edi
    movl  $60, %eax
    syscall
${NADIE_LA_LLAMA}`;
