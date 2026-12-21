#include <pthread.h>
#include <stdio.h>

static void *saludar(void *nada) {
    printf("hola desde el otro hilo\n");
    return nada;
}

int main(void) {
    pthread_t h;
    pthread_create(&h, NULL, saludar, NULL);
    pthread_join(h, NULL);
}
