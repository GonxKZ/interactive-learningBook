    .intel_syntax noprefix
    .text
    .globl cambiar
# void cambiar(uint64_t **mia, uint64_t *la_otra);
cambiar:
    push rbp                # estos seis los promete conservar
    push rbx                # toda función que se llama
    push r12
    push r13
    push r14
    push r15
    mov  [rdi], rsp         # apunto dónde queda mi pila
    mov  rsp, rsi           # y desde aquí la pila es la otra
    pop  r15
    pop  r14
    pop  r13
    pop  r12
    pop  rbx
    pop  rbp
    ret                     # vuelve a donde lo dejó la otra

    .section .note.GNU-stack, "", @progbits
