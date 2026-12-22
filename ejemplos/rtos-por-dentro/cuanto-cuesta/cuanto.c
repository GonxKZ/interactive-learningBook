#include <stdint.h>
#include <stdio.h>
#include <time.h>
#include <ucontext.h>

void cambiar(uint64_t **mia, uint64_t *la_otra);

#ifndef VUELTAS
#define VUELTAS 1000000
#endif
enum { TANDAS = 5, PALABRAS = 8192 };
static _Alignas(16) uint64_t sitio_a[PALABRAS], sitio_b[PALABRAS];
static uint64_t *pila_main, *pila_otra;
static ucontext_t en_main, en_otra;

// region: a-mano
static void otra_a_mano(void) {
    for (;;) cambiar(&pila_otra, pila_main);
}
// endregion

// region: con-glibc
static void otra_con_glibc(void) {
    for (;;) swapcontext(&en_otra, &en_main);
}
// endregion

static double ahora_ns(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return t.tv_sec * 1e9 + t.tv_nsec;
}

int main(void) {
    uint64_t *cima = sitio_a + PALABRAS;
    *--cima = 0;
    *--cima = (uint64_t)otra_a_mano;
    pila_otra = cima - 6;

    getcontext(&en_otra);
    en_otra.uc_stack.ss_sp = sitio_b;
    en_otra.uc_stack.ss_size = sizeof sitio_b;
    makecontext(&en_otra, otra_con_glibc, 0);

    puts("tanda   a mano   swapcontext   (ns por cambio)");
    for (int tanda = 1; tanda <= TANDAS; tanda++) {
        double t0 = ahora_ns();
        for (int i = 0; i < VUELTAS; i++) cambiar(&pila_main, pila_otra);
        double t1 = ahora_ns();
        for (int i = 0; i < VUELTAS; i++) swapcontext(&en_main, &en_otra);
        double t2 = ahora_ns();
        printf("%5d %8.1f %13.1f\n", tanda, (t1 - t0) / (2.0 * VUELTAS), (t2 - t1) / (2.0 * VUELTAS));
    }
    printf("un ucontext_t ocupa %zu bytes; lo que guarda cambiar, %zu\n", sizeof(ucontext_t), 7 * sizeof(uint64_t));
}
