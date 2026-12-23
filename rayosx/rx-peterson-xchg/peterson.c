#include <stdatomic.h>

extern atomic_int bandera[2], turno;

#ifndef GUARDAR
#define GUARDAR memory_order_release
#define MIRAR memory_order_acquire
#endif

void entra(void) {
    atomic_store_explicit(&bandera[0], 1, GUARDAR);
    atomic_store_explicit(&turno, 1, GUARDAR);
#ifdef VALLA
    atomic_thread_fence(memory_order_seq_cst);
#endif
    while (atomic_load_explicit(&bandera[1], MIRAR) == 1 &&
           atomic_load_explicit(&turno, MIRAR) == 1) {}
}
