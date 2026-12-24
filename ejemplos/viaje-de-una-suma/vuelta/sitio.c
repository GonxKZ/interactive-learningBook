#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/resource.h>

static long fallos(void) {
    struct rusage uso;
    getrusage(RUSAGE_SELF, &uso);
    return uso.ru_minflt;
}

int main(void) {
    int n = 1 << 24;
    float *x = malloc(n * sizeof(float));
    long antes = fallos();
    for (int i = 0; i < n; i++) x[i] = 1;
    printf("fallos de página al escribir la lista: %ld\n", fallos() - antes);
    uintptr_t sitio = (uintptr_t)&x[10'000'000];
    printf("x[10000000] está en el byte %ju de su página y en el %ju de su línea\n", sitio % 4096, sitio % 64);
}
