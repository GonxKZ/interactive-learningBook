#include <stdio.h>
#include <stdlib.h>
#include <sys/resource.h>

static long excepciones(void) { // las de fallo de página que ha resuelto el núcleo
    struct rusage cuenta;
    getrusage(RUSAGE_SELF, &cuenta);
    return cuenta.ru_minflt;
}

int main(void) {
    char *trozo = malloc(1000000);
    long antes = excepciones();
    for (int i = 0; i < 1000000; i += 4096) trozo[i] = 1; // un byte de cada 4096
    long despues = excepciones();
    printf("%ld excepciones y ningún error\n", despues - antes);
    free(trozo);
}
