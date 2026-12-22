// Lo que cuesta sumar uno con 1, 2, 4 y 8 hilos a la vez.
#include "medir.h"

#define SUMAS 5000

// region: datos
// Una casilla por línea: ningún hilo pisa la línea de otro.
struct aparte {
    alignas(64) volatile uint64_t normal;
    alignas(64) _Atomic uint64_t atomica;
};
static struct aparte propio[HILOS];
alignas(64) static _Atomic uint64_t comun;
// endregion

// region: trabajos
static void normal_en_la_mia(int hilo) {
    for (int i = 0; i < SUMAS; i++)
        propio[hilo].normal = propio[hilo].normal + 1;
}

static void atomica_en_la_mia(int hilo) {
    for (int i = 0; i < SUMAS; i++)
        atomic_fetch_add(&propio[hilo].atomica, 1);
}

static void atomica_en_la_comun(int) {
    for (int i = 0; i < SUMAS; i++)
        atomic_fetch_add(&comun, 1);
}
// endregion

int main(void) {
    puts("ns por suma   normal, la suya   atómica, la suya   atómica, la común");
    for (int hilos = 1; hilos <= HILOS; hilos *= 2)
        printf("%d hilo%s %18.2f %18.2f %19.2f\n", hilos, hilos == 1 ? " " : "s",
               medir(hilos, normal_en_la_mia) / SUMAS,
               medir(hilos, atomica_en_la_mia) / SUMAS,
               medir(hilos, atomica_en_la_comun) / SUMAS);
}
