#include <pthread.h>
#include <stdatomic.h>
#include <stdio.h>

enum { VECES = 2000000 };
struct peticion { long operacion, fd; };
struct peticion hueco[8];
unsigned cola;
_Atomic unsigned cabeza;
long a_medias;

[[gnu::noinline]] void sin_barrera(long operacion, long fd) {
    unsigned c = cola;
    hueco[c & 7].operacion = operacion;
    hueco[c & 7].fd = fd;
    cola = c + 1;
}

void *leer(void *) {
    for (unsigned c = 0; c < VECES; c++) {
        while (__atomic_load_n(&cola, __ATOMIC_ACQUIRE) == c) {}
        if (hueco[c & 7].operacion != c || hueco[c & 7].fd != c) a_medias++;
        atomic_store_explicit(&cabeza, c + 1, memory_order_release);
    }
    return nullptr;
}

int main(void) {
    pthread_t lector;
    pthread_create(&lector, nullptr, leer, nullptr);
    for (unsigned c = 0; c < VECES; c++) {
        while (c - atomic_load_explicit(&cabeza, memory_order_acquire) == 8) {}
        sin_barrera(c, c);
    }
    pthread_join(lector, nullptr);
    printf("%d peticiones, %ld leídas a medias\n", VECES, a_medias);
}
