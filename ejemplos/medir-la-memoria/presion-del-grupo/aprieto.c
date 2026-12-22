#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>
#include <unistd.h>

enum { MIB = 1024 * 1024 };

static double segundos() {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec + (double)t.tv_nsec / 1e9;
}

// #region esperado
static double esperado() {
    char ruta[512];
    long micros = 0;
    snprintf(ruta, sizeof ruta, "%s/memory.pressure", getenv("GRUPO"));
    FILE *presion = fopen(ruta, "r");
    if (presion == nullptr) return 0;
    if (fscanf(presion, "some avg10=%*f avg60=%*f avg300=%*f total=%ld", &micros) != 1) micros = 0;
    fclose(presion);
    return (double)micros / 1e6;
}
// #endregion esperado

// #region leer
enum { PAGINA = 4096, LECTURAS = 200'000 };

static void leer_al_azar(int datos, int mib) {
    static char trozo[MIB];
    for (long i = 0; i < mib; i++) (void)!pread(datos, trozo, MIB, i * MIB);  // que esté ya en la memoria

    double t0 = segundos(), p0 = esperado();
    srandom(1);
    for (int i = 0; i < LECTURAS; i++)
        if (pread(datos, trozo, PAGINA, random() % (mib * 256) * PAGINA) != PAGINA) return;
    double dura = segundos() - t0, espera = esperado() - p0;
    printf("en %3d MiB: %6.2f s, y %6.2f s esperando memoria (%2.0f %%)\n", mib, dura, espera,
           100 * espera / dura);
}
// #endregion leer

int main() {
    int datos = open("datos", O_RDONLY);
    if (datos < 0 || getenv("GRUPO") == nullptr) return 1;
    int tamanos[] = {60, 90, 120, 150};
    for (int i = 0; i < 4; i++) leer_al_azar(datos, tamanos[i]);
}
