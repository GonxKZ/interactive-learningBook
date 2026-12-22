        .intel_syntax noprefix
        .text
        .globl  otro_sitio, esperando, donde_se_lee, suma

# region: apuesta
otro_sitio:                             # rdi: vueltas; rsi: dirección de un 0; rdx: un 1
        .p2align 6
otra_en_otro_sitio:
        mov     rcx, [rsi]              # lee siempre lo mismo, un 0
        .rept   10
        imul    rcx, rdx                # treinta ciclos después sigue siendo 0
        .endr
        mov     [rsi + rcx + 64], rdx   # hasta aquí no se sabe dónde escribe
        sub     rdi, 1
        jnz     otra_en_otro_sitio
        ret
# endregion

# region: esperando
esperando:                              # igual, pero la lectura necesita el rcx de la vuelta anterior
        xor     ecx, ecx
        .p2align 6
otra_esperando:
        mov     rcx, [rsi + rcx]
        .rept   10
        imul    rcx, rdx
        .endr
        mov     [rsi + rcx + 64], rdx
        sub     rdi, 1
        jnz     otra_esperando
        ret
# endregion

donde_se_lee:                           # igual que la primera, pero escribe en el sitio que se lee
        .p2align 6
otra_donde_se_lee:
        mov     rcx, [rsi]
        .rept   10
        imul    rcx, rdx
        .endr
        mov     [rsi + rcx], rcx
        sub     rdi, 1
        jnz     otra_donde_se_lee
        ret

suma:                                   # ocho sumas encadenadas: ocho ciclos
        xor     eax, eax
        .p2align 6
otra_suma:
        .rept   8
        add     rax, rsi
        .endr
        sub     rdi, 1
        jnz     otra_suma
        ret

        .section .note.GNU-stack, "", @progbits
