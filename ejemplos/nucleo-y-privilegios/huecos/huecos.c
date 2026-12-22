#include <stdio.h>
#include <sys/resource.h>
#include <time.h>

static long ahora(void) { // en nanosegundos
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1000000000L + t.tv_nsec;
}

int main(void) {
    long inicio = ahora(), antes = inicio;
    long huecos = 0, perdido = 0, mayor = 0;
    while (antes - inicio < 1000000000L) { // un segundo mirando la hora
        long t = ahora();
        long hueco = t - antes;
        if (hueco > 1000) { // más de un microsegundo sin mirarla
            huecos++;
            perdido += hueco;
            if (hueco > mayor) mayor = hueco;
        }
        antes = t;
    }
    struct rusage cuenta;
    getrusage(RUSAGE_SELF, &cuenta); // lo que el sistema ha ido apuntando
    printf("%ld huecos que suman %ld us; el mayor, %ld us\n", huecos, perdido / 1000, mayor / 1000);
    printf("me han quitado el procesador %ld veces\n", cuenta.ru_nivcsw);
}
