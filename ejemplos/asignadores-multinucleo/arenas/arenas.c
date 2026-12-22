#include <malloc.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

constexpr int HILOS = 8;

static pthread_barrier_t reunion;
static void *bloque[HILOS];

// region: pedir
static void *pedir_uno(void *dato) {
    int cual = (int)(intptr_t)dato;
    bloque[cual] = malloc(1000);
    pthread_barrier_wait(&reunion);   // todos han pedido
    pthread_barrier_wait(&reunion);   // main ya ha mirado
    free(bloque[cual]);
    return nullptr;
}
// endregion

int main(void) {
    pthread_t hilo[HILOS];
    pthread_barrier_init(&reunion, nullptr, HILOS + 1);
    void *de_main = malloc(1000);
    for (int i = 0; i < HILOS; i++) pthread_create(&hilo[i], nullptr, pedir_uno, (void *)(intptr_t)i);
    pthread_barrier_wait(&reunion);
    printf("main     %p\n", de_main);
    for (int i = 0; i < HILOS; i++)
        printf("hilo %d   %p   a %7zu bytes de un múltiplo de 64 MiB\n", i, bloque[i],
               (size_t)((uintptr_t)bloque[i] % (64 << 20)));
    malloc_stats();
    pthread_barrier_wait(&reunion);
    for (int i = 0; i < HILOS; i++) pthread_join(hilo[i], nullptr);
    free(de_main);
}
