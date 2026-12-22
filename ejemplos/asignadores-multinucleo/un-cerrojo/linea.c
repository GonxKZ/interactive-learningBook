// Dos hilos, cada uno con su contador. Lo que cambia es quién ha dado la memoria.
#include "medir.h"

constexpr int SUMAS = 20'000;

// region: fila
alignas(64) static char zona[4096];
static size_t avance;
static pthread_mutex_t cerrojo = PTHREAD_MUTEX_INITIALIZER;

// Un asignador para todos los hilos, que reparte casillas seguidas de 16 bytes.
static void *de_la_fila(size_t n) {
    pthread_mutex_lock(&cerrojo);
    void *p = zona + avance;
    avance += (n + 15) / 16 * 16;
    pthread_mutex_unlock(&cerrojo);
    return p;
}
// endregion

static volatile uint64_t *contador[2];
static void *(*pedir)(size_t);
static bool pide_main;

static void sumar(void) {
    if (contador[yo] == nullptr) contador[yo] = pedir(sizeof *contador[yo]);
    volatile uint64_t *mio = contador[yo];
    for (int i = 0; i < SUMAS; i++) *mio = *mio + 1;
}

static void probar(const char *nombre, void *(*a_quien)(size_t), bool los_pide_main) {
    pedir = a_quien;
    pide_main = los_pide_main;
    for (int i = 0; i < 2; i++) contador[i] = pide_main ? pedir(sizeof *contador[i]) : nullptr;
    double ns = medir(2, sumar) / SUMAS;
    uintptr_t a = (uintptr_t)contador[0], b = (uintptr_t)contador[1];
    printf("%-36s %-12s %5.2f ns por suma\n", nombre, a / 64 == b / 64 ? "la misma" : "distintas", ns);
}

int main(void) {
    puts("quién pide, y a quién                línea de caché");
    probar("cada hilo, a la fila de todos", de_la_fila, false);
    probar("cada hilo, a malloc", malloc, false);
    free(malloc(8));   // malloc ya está en marcha cuando main pide los dos
    probar("main pide los dos, a malloc", malloc, true);
}
