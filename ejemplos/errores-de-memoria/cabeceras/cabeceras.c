#include <pthread.h>
#include <stdio.h>
#include <stdlib.h>

void ver(const char *cual, void *p) {
    size_t cabecera = ((size_t *)p)[-1];
    printf("%-22s %#8zx\n", cual, cabecera);
}

void *otro_hilo(void *) {
    ver("24 bytes, otro hilo", malloc(24));
    return nullptr;
}

int main(void) {
    ver("24 bytes", malloc(24));
    ver("200 000 bytes", malloc(200000));
    pthread_t hilo;
    pthread_create(&hilo, nullptr, otro_hilo, nullptr);
    pthread_join(hilo, nullptr);
}
