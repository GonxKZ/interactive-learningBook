// Un cronómetro que cuenta en ciclos del núcleo.
#include <stdint.h>
#include <time.h>

static inline double nanosegundos(void) {
    struct timespec t;
    timespec_get(&t, TIME_UTC);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// Un ciclo es lo que tarda cada suma de una cadena en la que ninguna puede
// empezar hasta que acaba la anterior.
static inline double un_ciclo(void) {
    static volatile uint64_t sitio = 1;
    double menor = 1e12;
    for (int vez = 0; vez < 200; vez++) {
        double antes = nanosegundos();
        uint64_t a = sitio, b = a;
        for (int i = 0; i < 50000; i++) {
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
