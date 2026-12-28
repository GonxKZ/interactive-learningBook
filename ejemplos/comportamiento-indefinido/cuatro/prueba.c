#include <limits.h>
#include <stdint.h>
#include <stdio.h>
#include <string.h>

#include "casos.h"

int main(int, char *argumentos[]) {
    const char *caso = argumentos[1];
    int hueco;
    if (strcmp(caso, "crece") == 0) {
        printf("%d\n", crece(INT_MAX));
    } else if (strcmp(caso, "da_la_vuelta") == 0) {
        printf("%d\n", da_la_vuelta((const char *)UINTPTR_MAX, 16));
    } else if (strcmp(caso, "apaga") == 0) {
        printf("%d\n", apaga(nullptr));
    } else {
        printf("%d\n", relee(&hueco, (float *)&hueco));
    }
}
