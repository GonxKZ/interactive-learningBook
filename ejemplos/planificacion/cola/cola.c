#define _GNU_SOURCE
#include <pthread.h>
#include <sched.h>
#include <stdio.h>
#include <time.h>

enum { TAREAS = 8'000'000, MAXIMO = 8 };

// region: cola
struct cola {
    alignas(64) pthread_mutex_t cerrojo;
    int quedan;
};

static bool saca(struct cola *c) {
    pthread_mutex_lock(&c->cerrojo);
    bool habia = c->quedan > 0;
    if (habia) c->quedan--;
    pthread_mutex_unlock(&c->cerrojo);
    return habia;
}
// endregion

static struct cola colas[MAXIMO];

struct encargo { int cpu; struct cola *de; };

static void *trabaja(void *p) {
    struct encargo *e = p;
    cpu_set_t una;
    CPU_ZERO(&una);
    CPU_SET(e->cpu, &una);
    pthread_setaffinity_np(pthread_self(), sizeof una, &una);
    while (saca(e->de)) ;
    return nullptr;
}

static double reparte(int hilos, int cuantas_colas) {
    for (int i = 0; i < cuantas_colas; i++) {
        pthread_mutex_init(&colas[i].cerrojo, nullptr);
        colas[i].quedan = TAREAS / cuantas_colas;
    }
    pthread_t h[MAXIMO];
    struct encargo e[MAXIMO];
    struct timespec a, b;
    clock_gettime(CLOCK_MONOTONIC, &a);
    for (int i = 0; i < hilos; i++) {
        e[i] = (struct encargo){i, &colas[i % cuantas_colas]};
        pthread_create(&h[i], nullptr, trabaja, &e[i]);
    }
    for (int i = 0; i < hilos; i++) pthread_join(h[i], nullptr);
    clock_gettime(CLOCK_MONOTONIC, &b);
    return (b.tv_sec - a.tv_sec) + (b.tv_nsec - a.tv_nsec) / 1e9;
}

int main(void) {
    printf("1 procesador,   1 cola:   %.2f s\n", reparte(1, 1));
    printf("8 procesadores, 1 cola:   %.2f s\n", reparte(8, 1));
    printf("8 procesadores, 8 colas:  %.2f s\n", reparte(8, 8));
    return 0;
}
