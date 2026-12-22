    .intel_syntax noprefix
    .text
    .globl cambiar
cambiar:
    push rbp
    sub  rsp, 40            # deja el hueco, pero no guarda nada en él
    mov  [rdi], rsp
    mov  rsp, rsi
    add  rsp, 40
    pop  rbp
    ret

    .section .note.GNU-stack, "", @progbits
