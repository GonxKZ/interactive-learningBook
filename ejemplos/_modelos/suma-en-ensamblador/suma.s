# int suma(int a, int b), según el convenio de llamada System V de x86-64:
# el primer argumento llega en edi, el segundo en esi y el resultado se deja en eax.
        .text
        .globl  suma
        .type   suma, @function
suma:
        leal    (%rdi,%rsi), %eax
        ret
        .size   suma, .-suma

# Sin esta sección, el enlazador supone que el código necesita una pila ejecutable y avisa.
        .section .note.GNU-stack,"",@progbits
