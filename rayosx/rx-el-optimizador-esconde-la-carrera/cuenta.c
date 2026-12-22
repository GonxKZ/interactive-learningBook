#include <pthread.h>
#include <stdio.h>

static int contador = 0;

static void *suma(void *) {
    for (int i = 0; i < 10000000; i++) contador++;
    return nullptr;
}

int main(void) {
    pthread_t a, b;
    pthread_create(&a, nullptr, suma, nullptr);
    pthread_create(&b, nullptr, suma, nullptr);
    pthread_join(a, nullptr);
    pthread_join(b, nullptr);
    printf("%d\n", contador);
    return 0;
}
