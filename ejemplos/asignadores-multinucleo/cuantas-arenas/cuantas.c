#include <malloc.h>
#include <pthread.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <sys/sysinfo.h>

constexpr int MAXIMO = 400;

static pthread_barrier_t reunion;
static uintptr_t arena[MAXIMO];

static void *pedir_uno(void *dato) {
    void *p = malloc(1000);
    arena[(intptr_t)dato] = (uintptr_t)p / (64 << 20);
    pthread_barrier_wait(&reunion);
    free(p);
    return nullptr;
}

int main(void) {
    printf("%d procesadores en marcha\n", get_nprocs());
    for (int hilos = 8; hilos <= MAXIMO; hilos = hilos < 128 ? hilos * 4 : hilos + 136) {
        pthread_t hilo[MAXIMO];
        pthread_barrier_init(&reunion, nullptr, (unsigned)hilos);
        for (int i = 0; i < hilos; i++) pthread_create(&hilo[i], nullptr, pedir_uno, (void *)(intptr_t)i);
        for (int i = 0; i < hilos; i++) pthread_join(hilo[i], nullptr);
        int distintas = 0;
        for (int i = 0; i < hilos; i++) {
            bool nueva = true;
            for (int j = 0; j < i; j++) nueva = nueva && arena[j] != arena[i];
            distintas += nueva;
        }
        printf("%3d hilos a la vez, bloques de %3d sitios distintos\n", hilos, distintas);
        pthread_barrier_destroy(&reunion);
    }
}
