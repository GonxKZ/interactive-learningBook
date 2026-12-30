.code16
inicio:
    mov $(mensaje - inicio), %si  # dónde empieza el texto
otra:
    lodsb                         # carga en al el byte de si, y avanza
    test %al, %al
    jz fin                        # un cero: se ha acabado
    out %al, $0xe9
    jmp otra
fin:
    hlt
mensaje:
    .asciz "hola desde dentro\n"
