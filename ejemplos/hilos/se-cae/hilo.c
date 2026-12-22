#include <pthread.h>
#include <stdio.h>
#include <unistd.h>

static void *falla(void *) {
    int *nada = nullptr;
    *nada = 1;
    return nullptr;
}

int main(void) {
    pthread_t h;
    pthread_create(&h, nullptr, falla, nullptr);
    sleep(1);
    puts("main sigue vivo");
    return 0;
}
