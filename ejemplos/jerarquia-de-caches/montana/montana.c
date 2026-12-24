#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { PASADAS = 7 };
static const size_t MENOR = 16 << 10, MAYOR = 256 << 20;
static const int pasos[] = {1, 2, 4, 8, 16};
static volatile uint64_t guarda;

// region: recorrer
/* Suma uno de cada «paso» números, de cuatro en cuatro para que el bucle estorbe poco. */
static uint64_t recorrer(const uint64_t *datos, size_t cuantos, size_t paso) {
    uint64_t a = 0, b = 0, c = 0, d = 0;
    for (size_t i = 0; i < cuantos; i += 4 * paso) {
        a += datos[i];
        b += datos[i + paso];
        c += datos[i + 2 * paso];
        d += datos[i + 3 * paso];
    }
    return a + b + c + d;
}
// endregion

/* Gigabytes leídos por segundo en la mejor de diez tandas. */
static double gigabytes_por_segundo(const uint64_t *datos, size_t cuantos, int paso) {
    double menor = 1e18;
    size_t vueltas = cuantos >= 1 << 17 ? 1 : (1 << 17) / cuantos;
    for (int tanda = 0; tanda < 10; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (size_t vuelta = 0; vuelta < vueltas; vuelta++)
            guarda = recorrer(datos, cuantos, paso);
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    return vueltas * (cuantos / paso) * sizeof(uint64_t) / menor;
}

int main(void) {
    static double medida[5][16][PASADAS];
    uint64_t *datos = aligned_alloc(4096, MAYOR);
    if (datos == NULL) return 1;
    for (size_t i = 0; i < MAYOR / 8; i++) datos[i] = i;
    for (int pasada = 0; pasada < PASADAS; pasada++)
        for (int p = 0; p < 5; p++) {
            int t = 0;
            for (size_t bytes = MENOR; bytes <= MAYOR; bytes *= 2)
                medida[p][t++][pasada] = gigabytes_por_segundo(datos, bytes / 8, pasos[p]);
        }
    for (int p = 0; p < 5; p++) {
        int t = 0;
        for (size_t bytes = MENOR; bytes <= MAYOR; bytes *= 2) {
            printf("%d %zu", pasos[p], bytes / 1024);
            for (int pasada = 0; pasada < PASADAS; pasada++) printf(" %.2f", medida[p][t][pasada]);
            puts("");
            t++;
        }
    }
    free(datos);
}
