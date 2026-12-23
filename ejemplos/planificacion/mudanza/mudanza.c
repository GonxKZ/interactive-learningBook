#define _GNU_SOURCE
#include <sched.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { LINEAS = 8192, VUELTAS = 201 };

struct linea {
    alignas(64) struct linea *siguiente;
    int numero;
};
static struct linea datos[LINEAS];

/* Una sola cadena que pasa por todas las líneas, en desorden. */
static void enlaza(void) {
    static int orden[LINEAS];
    for (int i = 0; i < LINEAS; i++) orden[i] = i;
    for (int i = LINEAS - 1; i > 0; i--) {
        int j = rand() % (i + 1), t = orden[i];
        orden[i] = orden[j];
        orden[j] = t;
    }
    for (int i = 0; i < LINEAS; i++)
        datos[orden[i]].siguiente = &datos[orden[(i + 1) % LINEAS]];
}

static void a_la_cpu(int n) {
    cpu_set_t una;
    CPU_ZERO(&una);
    CPU_SET(n, &una);
    sched_setaffinity(0, sizeof una, &una);
}

// region: recorre
static double recorre(void) {
    struct timespec a, b;
    clock_gettime(CLOCK_MONOTONIC, &a);
    struct linea *esta = datos;
    for (int i = 0; i < LINEAS; i++) {
        esta->numero++;
        esta = esta->siguiente;
    }
    clock_gettime(CLOCK_MONOTONIC, &b);
    return (b.tv_sec - a.tv_sec) * 1e6 + (b.tv_nsec - a.tv_nsec) / 1e3;
}
// endregion

static int compara(const void *a, const void *b) {
    double x = *(const double *)a, y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(void) {
    static double llega[VUELTAS], sigue[VUELTAS];
    enlaza();
    // region: mide
    for (int i = 0; i < VUELTAS; i++) {
        a_la_cpu(2 + i % 2);
        llega[i] = recorre();
        sigue[i] = recorre();
    }
    // endregion
    qsort(llega, VUELTAS, sizeof llega[0], compara);
    qsort(sigue, VUELTAS, sizeof sigue[0], compara);
    printf("recién llegado:  %4.0f us\n", llega[VUELTAS / 2]);
    printf("otra vez:        %4.0f us\n", sigue[VUELTAS / 2]);
    return 0;
}
