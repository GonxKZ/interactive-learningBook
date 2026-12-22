// Dos hilos suman en el mismo contador. ¿Falta alguna suma?
#include "medir.h"

#define SUMAS 20000

// region: dos-maneras
alignas(64) static _Atomic uint64_t comun;
alignas(64) static uint64_t hechas;  // las que ha pedido el hilo 0, que son la mitad

static void en_dos_pasos(int hilo) {
    for (int i = 0; i < SUMAS; i++) {
        uint64_t leido = atomic_load(&comun);
        atomic_store(&comun, leido + 1);
    }
    if (hilo == 0) hechas += SUMAS;
}

static void en_uno(int hilo) {
    for (int i = 0; i < SUMAS; i++)
        atomic_fetch_add(&comun, 1);
    if (hilo == 0) hechas += SUMAS;
}
// endregion

static void probar(const char *manera, void (*suma)(int)) {
    atomic_store(&comun, 0);
    hechas = 0;
    medir(2, suma);
    uint64_t faltan = 2 * hechas - atomic_load(&comun);
    printf("%s: ", manera);
    if (faltan == 0) puts("no falta ninguna");
    else printf("faltan %.0f de cada 100\n", 100.0 * faltan / (2 * hechas));
}

int main(void) {
    probar("leer y luego escribir", en_dos_pasos);
    probar("atomic_fetch_add", en_uno);
}
