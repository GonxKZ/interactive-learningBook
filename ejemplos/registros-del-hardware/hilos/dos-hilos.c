#include <pthread.h>
#include <stdio.h>

int dato;
volatile int listo;

static void *escribir(void *) {
    dato = 42;
    listo = 1;
    return nullptr;
}

int main(void) {
    pthread_t otro;
    pthread_create(&otro, nullptr, escribir, nullptr);
    while (listo == 0) {
    }
    printf("dato = %d\n", dato);
    pthread_join(otro, nullptr);
}
