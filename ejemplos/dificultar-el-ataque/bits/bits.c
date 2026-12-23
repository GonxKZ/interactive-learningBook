#define _GNU_SOURCE
#include <stdbit.h>
#include <stdio.h>
#include <stdlib.h>

int global;

int main(int palabras, char **palabra) {
    // Con una palabra detrás, solo dice dónde ha quedado cada cosa.
    if (palabras > 1) {
        printf("%p %p %p %p\n", (void *)&global, malloc(1),
               (void *)puts, (void *)&palabras);
        return 0;
    }
    // Sin ella, se ejecuta cien veces y apunta qué bits cambian.
    const char *que[] = {"global", "malloc", "puts", "pila"};
    unsigned long primera[4], cambian[4] = {};
    char orden[300];
    snprintf(orden, sizeof orden, "%s dime", palabra[0]);
    for (int vez = 0; vez < 100; vez += 1) {
        FILE *otro = popen(orden, "r");
        for (int i = 0; i < 4; i += 1) {
            unsigned long donde;
            if (fscanf(otro, "%lx", &donde) != 1) return 1;
            if (vez == 0) primera[i] = donde;
            cambian[i] |= donde ^ primera[i];
        }
        pclose(otro);
    }
    for (int i = 0; i < 4; i += 1)
        printf("%-7s %016lx  %u bits\n", que[i], cambian[i],
               stdc_count_ones(cambian[i]));
}
