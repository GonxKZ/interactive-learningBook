#include <fcntl.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/mman.h>
#include <time.h>
#include <unistd.h>

enum { MIB = 1024 * 1024, PAGINA = 4096, LECTURAS = 100'000 };

static double segundos() {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec + (double)t.tv_nsec / 1e9;
}

// region: esperado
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
// endregion: esperado

// region: leer
static long leer_al_azar(const char *datos, int mib) {
    long suma = 0, paginas = mib * 256L;
    for (long i = 0; i < paginas; i++) suma += datos[i * PAGINA];  // que esté ya en la memoria

    double t0 = segundos(), p0 = esperado();
    srandom(1);
    for (int i = 0; i < LECTURAS; i++) suma += datos[random() % paginas * PAGINA];
    double dura = segundos() - t0, espera = esperado() - p0;
    printf("en %3d MiB: %7.3f s, y %6.3f s esperando memoria (%2.0f %%)\n", mib, dura, espera,
           100 * espera / dura);
    return suma;
}
// endregion: leer

int main() {
    int archivo = open("datos", O_RDONLY);
    if (archivo < 0 || getenv("GRUPO") == nullptr) return 1;
    const char *datos = mmap(nullptr, 150 * MIB, PROT_READ, MAP_SHARED, archivo, 0);
    if (datos == MAP_FAILED) return 1;
    int tamanos[] = {60, 90, 120, 150};
    long suma = 0;
    for (int i = 0; i < 4; i++) suma += leer_al_azar(datos, tamanos[i]);
    return suma == 42;  // así el compilador no puede quitar las lecturas
}
