#include "tornasol.h"

// region: variables
// Las dos, pegadas en la misma línea.
alignas(64) static struct {
  atomic_int x;
  atomic_int y;
} linea;
// endregion

static void limpiar(void) {
  atomic_store(&linea.x, 0);
  atomic_store(&linea.y, 0);
}

// region: hilos
static void hilo_0(void) {
  atomic_store_explicit(&linea.x, 1, memory_order_relaxed);
  r1 = atomic_load_explicit(&linea.y, memory_order_relaxed);
}

static void hilo_1(void) {
  atomic_store_explicit(&linea.y, 1, memory_order_relaxed);
  r2 = atomic_load_explicit(&linea.x, memory_order_relaxed);
}
// endregion

int main(void) {
  int const buscado[] = {0, 0};
  probar(hilo_0, hilo_1, 2, buscado);
}
