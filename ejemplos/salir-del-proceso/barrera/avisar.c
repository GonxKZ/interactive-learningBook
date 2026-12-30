#include <stdatomic.h>

struct peticion { long operacion, fd; };

extern struct peticion hueco[8];
extern unsigned cola;
extern _Atomic unsigned cola_atomica;

void sin_barrera(long operacion, long fd) {
    unsigned c = cola;
    hueco[c & 7].operacion = operacion;
    hueco[c & 7].fd = fd;
    cola = c + 1;
}

void con_barrera(long operacion, long fd) {
    unsigned c = atomic_load_explicit(&cola_atomica, memory_order_relaxed);
    hueco[c & 7].operacion = operacion;
    hueco[c & 7].fd = fd;
    atomic_store_explicit(&cola_atomica, c + 1, memory_order_release);
}
