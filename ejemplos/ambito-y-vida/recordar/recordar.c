#include <stdio.h>

// region: recordar
static int *ultimo;

int *recordar(int v) {
    static int copia;
    copia = v;
    ultimo = &copia;
    return ultimo;
}
// endregion

int main(void) {
    // region: dos-veces
    int *a = recordar(1);
    int *b = recordar(2);
    printf("%d %d\n", *a, *b);
    // endregion
}
