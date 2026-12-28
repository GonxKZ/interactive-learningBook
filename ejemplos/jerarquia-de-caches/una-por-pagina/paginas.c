#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

enum { CASOS = 8, MAYOR = 64 << (CASOS - 1), PASADAS = 40, TANDAS = 20, PASOS = 20'000, LINEA = 64, PAGINA = 4096 };

static void *volatile ultimo;

// region: sitio
/* Dónde va la línea número `i`: detrás de la anterior, o en una página para ella sola. En ese caso
   cada una empieza un poco más allá que la de la página de antes, para no caer todas en el mismo
   conjunto de la caché. */
static size_t sitio(size_t i, bool una_por_pagina) {
    if (!una_por_pagina) return i * LINEA;
    return i * PAGINA + i * LINEA % PAGINA;
}
// endregion

/* Une las líneas en un círculo que pasa por todas en un orden al azar. */
static void **enlazar(char *memoria, size_t lineas, bool una_por_pagina) {
    static uint64_t azar = 2026;
    static size_t orden[MAYOR];
    for (size_t i = 0; i < lineas; i++) orden[i] = i;
    for (size_t i = lineas - 1; i > 0; i--) {
        azar ^= azar << 13, azar ^= azar >> 7, azar ^= azar << 17;
        size_t j = azar % (i + 1), otro = orden[i];
        orden[i] = orden[j];
        orden[j] = otro;
    }
    for (size_t i = 0; i < lineas; i++)
        *(void **)(memoria + sitio(orden[i], una_por_pagina)) =
            memoria + sitio(orden[(i + 1) % lineas], una_por_pagina);
    return (void **)(memoria + sitio(orden[0], una_por_pagina));
}

static double nanosegundos_por_paso(void **aqui) {
    double menor = 1e9;
    for (int tanda = 0; tanda < TANDAS; tanda++) {
        struct timespec antes, despues;
        clock_gettime(CLOCK_MONOTONIC, &antes);
        for (int paso = 0; paso < PASOS; paso++)
            aqui = *aqui;
        clock_gettime(CLOCK_MONOTONIC, &despues);
        double ns = (despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec);
        if (ns < menor) menor = ns;
    }
    ultimo = aqui;
    return menor / PASOS;
}

int main(void) {
    size_t todo = (size_t)MAYOR * PAGINA;
    char *memoria = aligned_alloc(PAGINA, todo);
    if (memoria == NULL || madvise(memoria, todo, MADV_NOHUGEPAGE) != 0) return 1;
    memset(memoria, 1, todo);

    /* Se da la vuelta entera muchas veces y de cada caso vale la más rápida, por si a ratos otro programa
       ocupa las cachés. */
    double menor[CASOS][2];
    for (int pasada = 0; pasada < PASADAS; pasada++)
        for (int caso = 0; caso < CASOS; caso++)
            for (int sueltas = 0; sueltas < 2; sueltas++) {
                double ns = nanosegundos_por_paso(enlazar(memoria, (size_t)64 << caso, sueltas == 1));
                if (pasada == 0 || ns < menor[caso][sueltas]) menor[caso][sueltas] = ns;
            }

    /* Con 64 líneas todo está en la L1, que contesta en cuatro ciclos. De ahí sale lo que dura uno. */
    double ciclo = menor[0][0] / 4;
    puts("líneas  seguidas  una por página  (ciclos por salto)");
    for (int caso = 0; caso < CASOS; caso++)
        printf("%6d  %8.0f  %14.0f\n", 64 << caso, menor[caso][0] / ciclo, menor[caso][1] / ciclo);
    free(memoria);
}
