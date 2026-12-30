// Un cronómetro que cuenta en ciclos, que son los mismos aunque el
// procesador vaya más deprisa o más despacio.
#include <stdint.h>
#include <time.h>

static double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_MONOTONIC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Un ciclo es lo que tarda cada suma de una cadena, en la que ninguna puede
// empezar antes que la anterior. Es `volatile` para que no se quite el bucle.
static double un_ciclo(void) {
    static volatile uint64_t sitio = 1;
    double menor = 1e12;
    for (int vez = 0; vez < 50; vez++) {
        double antes = nanosegundos();
        uint64_t a = sitio, b = a;
        for (int i = 0; i < 100000; i += 2) {
            a += b;
            b += a;
        }
        sitio = b;
        double tarda = nanosegundos() - antes;
        if (tarda < menor)
            menor = tarda;
    }
    return menor / 100000;
}
