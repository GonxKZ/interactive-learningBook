#include "tornasol.h"

// region: variables
// Cada una en su línea.
alignas(64) static atomic_int x;
alignas(64) static atomic_int y;
// endregion

static void limpiar(void) {
  atomic_store(&x, 0);
  atomic_store(&y, 0);
}

// region: hilos
static void hilo_0(void) {
  atomic_store_explicit(&x, 1, memory_order_relaxed);
  r1 = atomic_load_explicit(&x, memory_order_relaxed);
  r2 = atomic_load_explicit(&y, memory_order_relaxed);
}

static void hilo_1(void) {
  atomic_store_explicit(&y, 1, memory_order_relaxed);
  r3 = atomic_load_explicit(&y, memory_order_relaxed);
  r4 = atomic_load_explicit(&x, memory_order_relaxed);
}
// endregion

int main(void) {
  int const buscado[] = {1, 0, 1, 0};
  probar(hilo_0, hilo_1, 4, buscado);
}
