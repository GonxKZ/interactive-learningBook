// Peterson con volatile en vez de atómicas. No lo hagas.
#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdio.h>

alignas(64) volatile int bandera[2];
alignas(64) volatile int turno;
alignas(64) volatile int contador;

void *hilo(void *cual) {
    int yo = *(int *)cual, otro = 1 - yo;
    cpu_set_t esta;
    CPU_ZERO(&esta);
    CPU_SET(2 + 2 * yo, &esta);
    sched_setaffinity(0, sizeof esta, &esta);
    for (int i = 0; i < 10'000'000; i++) {
        bandera[yo] = 1;
        turno = otro;
        while (bandera[otro] == 1 && turno == otro) {}
        contador = contador + 1;
        bandera[yo] = 0;
    }
    return nullptr;
}

int main(void) {
    int cero = 0, uno = 1;
    pthread_t a, b;
    pthread_create(&a, nullptr, hilo, &cero);
    pthread_create(&b, nullptr, hilo, &uno);
    pthread_join(a, nullptr);
    pthread_join(b, nullptr);
    printf("faltan %d\n", 20'000'000 - contador);
}
