#include <stdatomic.h>

void en_dos_pasos(atomic_int *contador) {
  int leido = atomic_load_explicit(contador, memory_order_relaxed);
  atomic_store_explicit(contador, leido + 1, memory_order_relaxed);
}

void en_uno(atomic_int *contador) {
  atomic_fetch_add_explicit(contador, 1, memory_order_relaxed);
}
