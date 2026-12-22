#include <stdatomic.h>

// region: barrera
int avisa_y_mira(atomic_int *mia, atomic_int *suya) {
  atomic_store_explicit(mia, 1, memory_order_relaxed);
  atomic_thread_fence(memory_order_seq_cst);
  return atomic_load_explicit(suya, memory_order_relaxed);
}
// endregion
