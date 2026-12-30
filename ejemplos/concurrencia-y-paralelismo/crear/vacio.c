#include <pthread.h>

static void *nada(void *dato) { return dato; }

int main(void) {
    pthread_t hilo;
    pthread_create(&hilo, nullptr, nada, nullptr);
    pthread_join(hilo, nullptr);
}
