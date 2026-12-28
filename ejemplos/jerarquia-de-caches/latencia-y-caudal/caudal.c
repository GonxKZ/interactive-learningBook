#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { TANDAS = 30, SALTOS = 50'000 };
static volatile uint64_t guarda;

static double ahora(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

// region: dos-medidas
/* Lo que tarda en llegar un dato: cada línea guarda el número de la siguiente que hay que mirar. */
static uint64_t uno_detras_de_otro(const uint64_t *datos) {
    uint64_t aqui = 0;
    for (int i = 0; i < SALTOS; i++)
        aqui = datos[aqui];
    return aqui;
}

/* Lo que llega por segundo: se suman todos, sin esperar a ninguno para pedir los demás. */
static uint64_t todos_seguidos(const uint64_t *datos, size_t cuantos) {
    uint64_t suma = 0;
    for (size_t i = 0; i < cuantos; i++)
        suma += datos[i];
    return suma;
}
// endregion

int main(void) {
    static const struct { const char *nombre; size_t bytes; int vueltas; } sitios[] = {
        {"L1", 16 << 10, 1000}, {"L2", 512 << 10, 30}, {"memoria", 256 << 20, 1},
    };
    puts("cabe en    un dato tarda   llegan por segundo");
    for (int s = 0; s < 3; s++) {
        size_t cuantos = sitios[s].bytes / 8;
        uint64_t *datos = aligned_alloc(4096, sitios[s].bytes);
        if (datos == NULL) return 1;
        for (size_t i = 0; i < cuantos; i++) datos[i] = i;
        uint64_t azar = 2026;
        for (size_t i = cuantos / 8 - 1; i > 0; i--) {
            azar ^= azar << 13, azar ^= azar >> 7, azar ^= azar << 17;
            size_t j = azar % i;
            uint64_t otro = datos[8 * i];
            datos[8 * i] = datos[8 * j];
            datos[8 * j] = otro;
        }
        double espera = 1e18, pasada = 1e18;
        for (int tanda = 0; tanda < TANDAS; tanda++) {
            double salida = ahora();
            guarda = uno_detras_de_otro(datos);
            double llegada = ahora();
            for (int vuelta = 0; vuelta < sitios[s].vueltas; vuelta++)
                guarda = todos_seguidos(datos, cuantos);
            double final = ahora();
            if (llegada - salida < espera) espera = llegada - salida;
            if (final - llegada < pasada) pasada = final - llegada;
        }
        printf("%-8s %10.1f ns %17.0f GB\n", sitios[s].nombre, espera / SALTOS,
               sitios[s].vueltas * sitios[s].bytes / pasada);
        free(datos);
    }
}
