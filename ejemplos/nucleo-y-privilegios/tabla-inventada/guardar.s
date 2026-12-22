        .globl  guardar_tabla, guardar_nivel
# region: funciones
guardar_tabla:
        sidt    (%rdi)          # la dirección de la tabla de puertas
        ret
guardar_nivel:
        movw    %cs, (%rdi)     # el nivel, para comparar
        ret
# endregion
        .section .note.GNU-stack, "", @progbits
