#include <stdatomic.h>

// region: aviso
void preparar(atomic_int *dato, atomic_int *listo) {
  atomic_store_explicit(dato, 42, memory_order_relaxed);
  atomic_thread_fence(memory_order_release);
  atomic_store_explicit(listo, 1, memory_order_relaxed);
}
// endregion
