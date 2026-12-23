#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

static uintptr_t con_etiqueta(uintptr_t direccion, uintptr_t etiqueta) {
    return direccion | etiqueta << 56;
}
static uintptr_t sin_etiqueta(uintptr_t numero) {
    return numero << 8 >> 8; // borra los ocho bits de arriba
}

int main(void) {
    int *caja = malloc(sizeof *caja);
    *caja = 42;
    uintptr_t uno = con_etiqueta((uintptr_t)caja, 3);
    uintptr_t otro = con_etiqueta((uintptr_t)caja, 9);

    printf("¿iguales? %s\n", uno == otro ? "sí" : "no");
    printf("del uno al otro van %#zx bytes\n", otro - uno);
    printf("sin etiqueta, ¿iguales? %s\n",
           sin_etiqueta(uno) == sin_etiqueta(otro) ? "sí" : "no");
    printf("y ahí hay un %d\n", *(int *)sin_etiqueta(uno));
    fflush(stdout);
    printf("con ella hay un %d\n", *(int *)uno);
}
