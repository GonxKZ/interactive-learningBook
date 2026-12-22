    .syntax unified
    .thumb
    .text

    .global SVC_Handler
    .thumb_func
SVC_Handler:                    @ la primera tarea: solo hay que cargar
    ldr   r3, =actual
    b     cargar

    .global PendSV_Handler
    .thumb_func
PendSV_Handler:
    mrs   r0, psp               @ la pila de la tarea que sale
    stmdb r0!, {r4-r11, lr}     @ encima de lo que apiló el procesador
    ldr   r3, =actual
    ldr   r2, [r3]
    str   r0, [r2]              @ actual->cima = r0
    bl    elegir                @ actual pasa a ser otra
    ldr   r3, =actual
cargar:
    ldr   r2, [r3]
    ldr   r0, [r2]              @ r0 = actual->cima
    ldmia r0!, {r4-r11, lr}
    msr   psp, r0
    bx    lr                    @ EXC_RETURN: el procesador saca el resto
