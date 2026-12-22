#include <pthread.h>
#include <stdio.h>

static void *escribe(void *) {
    puts("aquí estoy");
    return nullptr;
}

int main(void) {
    pthread_t h;
    pthread_create(&h, nullptr, escribe, nullptr);
    return 0;
}
