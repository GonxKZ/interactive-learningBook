#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include "lienzo.h"

typedef void (*funcion)(struct lienzo *, uint8_t);

static double ns_por_byte(funcion f, struct lienzo *l) {
    double mejor = 1e9;
    for (int intento = 0; intento < 20; intento++) {
        struct timespec a, b;
        timespec_get(&a, TIME_MONOTONIC);
        for (int vez = 0; vez < 200; vez++)
            f(l, (uint8_t)vez);
        timespec_get(&b, TIME_MONOTONIC);
        double ns = (double)(b.tv_sec - a.tv_sec) * 1e9 + (double)(b.tv_nsec - a.tv_nsec);
        if (ns < mejor) mejor = ns;
    }
    return mejor / 200 / l->largo;
}

int main(void) {
    struct lienzo l = {malloc(16384), 16384};
    if (l.datos == nullptr) return 1;
    printf("pintar            %.3f ns por byte\n", ns_por_byte(pintar, &l));
    printf("pintar_con_copia  %.3f ns por byte\n", ns_por_byte(pintar_con_copia, &l));
    free(l.datos);
}
