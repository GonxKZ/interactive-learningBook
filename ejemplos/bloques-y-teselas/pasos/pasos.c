// Suma uno a un número de cada `paso`, en un array de dos millones.
#include <stdio.h>
#include <stdlib.h>

enum { CUANTOS = 1 << 21 };
static int a[CUANTOS] __attribute__((aligned(4096)));

// region: vuelta
__attribute__((noinline)) void vuelta(int paso) {
    for (int i = 0; i < CUANTOS; i += paso) a[i] += 1;
}
// endregion

int main(int cuantos, char **palabras) {
    if (cuantos < 2) return 1;
    int paso = atoi(palabras[1]);
    if (paso < 1) return 1;
    for (int i = 0; i < 10; i += 1) vuelta(paso);
    printf("%d\n", a[0]);
}
