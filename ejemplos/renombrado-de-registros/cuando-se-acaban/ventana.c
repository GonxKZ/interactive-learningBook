#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/mman.h>
#include <time.h>

#define PRUEBAS 16
#define VUELTAS 50
#define TANDAS 10000
#define LINEA 64
#define CASILLAS (2u << 20)

typedef void prueba(void *a, void *b, long vueltas);
extern prueba *const tabla_suma[PRUEBAS], *const tabla_cero[PRUEBAS];   // en ventana.s

struct casilla {
    struct casilla *siguiente;
    char hueco[LINEA - sizeof(void *)];
};

static uint32_t semilla = 2026;
static uint32_t azar(uint32_t tope) {
    semilla ^= semilla << 13;
    semilla ^= semilla >> 17;
    semilla ^= semilla << 5;
    return semilla % tope;
}

// 128 MiB de casillas enlazadas en un solo círculo y al azar: la siguiente nunca está cerca.
static struct casilla *circulo(void) {
    size_t bytes = CASILLAS * sizeof(struct casilla);
    struct casilla *c = aligned_alloc(2 << 20, bytes);
    uint32_t *orden = malloc(CASILLAS * sizeof *orden);
    if (c == nullptr || orden == nullptr) exit(1);
    madvise(c, bytes, MADV_HUGEPAGE);
    memset(c, 0, bytes);
    for (uint32_t i = 0; i < CASILLAS; i++) orden[i] = i;
    for (uint32_t i = CASILLAS - 1; i > 0; i--) {
        uint32_t j = azar(i + 1), t = orden[i];
        orden[i] = orden[j];
        orden[j] = t;
    }
    for (uint32_t i = 0; i < CASILLAS; i++)
        c[orden[i]].siguiente = &c[orden[(i + 1) % CASILLAS]];
    free(orden);
    return c;
}

static double cronometrar(prueba *p, struct casilla **a, struct casilla **b) {
    struct timespec antes, despues;
    clock_gettime(CLOCK_MONOTONIC, &antes);
    p(*a, *b, VUELTAS);
    clock_gettime(CLOCK_MONOTONIC, &despues);
    for (int i = 0; i < VUELTAS + 10; i++) {    // la próxima tanda empieza donde nadie ha leído
        *a = (*a)->siguiente;
        *b = (*b)->siguiente;
    }
    return ((despues.tv_sec - antes.tv_sec) * 1e9 + (despues.tv_nsec - antes.tv_nsec)) / VUELTAS;
}

int main(void) {
    struct casilla *a = circulo(), *b = circulo();
    double suma[PRUEBAS], cero[PRUEBAS];
    for (int i = 0; i < PRUEBAS; i++) suma[i] = cero[i] = 1e9;
    for (int t = 0; t < TANDAS; t++)
        for (int i = 0; i < PRUEBAS; i++) {
            double s = cronometrar(tabla_suma[i], &a, &b), c = cronometrar(tabla_cero[i], &a, &b);
            if (s < suma[i]) suma[i] = s;
            if (c < cero[i]) cero[i] = c;
        }
    puts("instrucciones     lea r8, [r9 + 1]    xor r8d, r8d    veces");
    for (int i = 0; i < PRUEBAS; i++)
        printf("%13d %17.0f ns %12.0f ns %8.1f\n", 100 + 10 * i, suma[i], cero[i], suma[i] / cero[i]);
}
