#include "tornasol.h"

// region: variables
alignas(64) static atomic_int x;
// endregion

static void limpiar(void) {
  atomic_store(&x, 0);
}

// region: hilos
static void hilo_0(void) {
  atomic_store_explicit(&x, 1, memory_order_relaxed);
}

static void hilo_1(void) {
  r1 = atomic_load_explicit(&x, memory_order_relaxed);
  r2 = atomic_load_explicit(&x, memory_order_relaxed);
}
// endregion

int main(void) {
  int const buscado[] = {1, 0};
  probar(hilo_0, hilo_1, 2, buscado);
}
