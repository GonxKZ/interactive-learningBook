#include <stdio.h>
#include <time.h>

enum { ESCRITURAS = 100'000'000 };

int main(void) {
    static volatile int contador;
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    for (int i = 0; i < ESCRITURAS; i++) contador = i;
    clock_gettime(CLOCK_MONOTONIC, &despues);
    double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
    printf("%.2f ns por escritura; en el contador queda %d\n", ns / ESCRITURAS, contador);
}
