#include <pthread.h>
#include <time.h>

static void *gira(void *) {
    time_t fin = time(nullptr) + 3;
    while (time(nullptr) < fin) ;
    return nullptr;
}

int main(void) {
    pthread_t hilos[3];
    for (int i = 0; i < 3; i++) pthread_create(&hilos[i], nullptr, gira, nullptr);
    for (int i = 0; i < 3; i++) pthread_join(hilos[i], nullptr);
    return 0;
}
