#include <stdatomic.h>

#define LEE(p) atomic_load_explicit(p, memory_order_relaxed)
#define PON(p, v) atomic_store_explicit(p, v, memory_order_relaxed)

int por_puntero(_Atomic(atomic_int *) *aviso) {
    atomic_int *dato = LEE(aviso);
    return LEE(dato);
}

int por_truco(atomic_int *aviso, atomic_int *dato) {
    int r1 = LEE(aviso);
    return LEE(dato + (r1 ^ r1));
}

void por_if(atomic_int *aviso, atomic_int *otra) {
    if (LEE(aviso)) PON(otra, 1);
}

void por_if_igual(atomic_int *aviso, atomic_int *otra) {
    if (LEE(aviso)) PON(otra, 1);
    else PON(otra, 1);
}
