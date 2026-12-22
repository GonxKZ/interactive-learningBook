#include <pthread.h>
#include <stdint.h>
#include <stdio.h>

static uintptr_t sitio[2];
static pthread_barrier_t estan_los_dos;

static void *donde(void *cual) {
    char local = 0;
    sitio[*(int *)cual] = (uintptr_t)&local;
    pthread_barrier_wait(&estan_los_dos);
    return nullptr;
}

int main(void) {
    pthread_t a, b;
    int cero = 0, uno = 1;
    pthread_barrier_init(&estan_los_dos, nullptr, 2);
    pthread_create(&a, nullptr, donde, &cero);
    pthread_create(&b, nullptr, donde, &uno);
    pthread_join(a, nullptr);
    pthread_join(b, nullptr);
    printf("la local del primer hilo:  %p\n", (void *)sitio[0]);
    printf("la local del segundo hilo: %p\n", (void *)sitio[1]);
    printf("de una a otra hay %ju bytes\n", (uintmax_t)(sitio[0] - sitio[1]));
    return 0;
}
