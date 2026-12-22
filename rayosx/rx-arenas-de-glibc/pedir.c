#include <stdatomic.h>

struct bloque { struct bloque *siguiente; };

struct arena {
    atomic_int cerrojo;
    struct bloque *libres;
};

thread_local struct arena *mi_arena;      // la que le ha tocado a este hilo
thread_local struct bloque *a_mano;       // unos pocos bloques, solo de este hilo

struct bloque *pedir_a_la_arena(void) {
    struct arena *a = mi_arena;
    while (atomic_exchange_explicit(&a->cerrojo, 1, memory_order_acquire) == 1) {}
    struct bloque *b = a->libres;
    a->libres = b->siguiente;
    atomic_store_explicit(&a->cerrojo, 0, memory_order_release);
    return b;
}

struct bloque *pedir_a_la_cache(void) {
    struct bloque *b = a_mano;
    a_mano = b->siguiente;
    return b;
}
