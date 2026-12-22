#include <pthread.h>
#include <stdio.h>

static void *saluda(void *p) {
    int cual = *(int *)p;
    printf("soy el hilo %d\n", cual);
    return nullptr;
}

int main(void) {
    pthread_t hilos[4];
    int numeros[4] = {0, 1, 2, 3};
    for (int i = 0; i < 4; i++) pthread_create(&hilos[i], nullptr, saluda, &numeros[i]);
    for (int i = 0; i < 4; i++) pthread_join(hilos[i], nullptr);
    return 0;
}
