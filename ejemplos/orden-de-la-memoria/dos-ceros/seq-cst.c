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
  atomic_store(&x, 1);
  r1 = atomic_load(&y);
}

static void hilo_1(void) {
  atomic_store(&y, 1);
  r2 = atomic_load(&x);
}
// endregion

int main(void) {
  int const buscado[] = {0, 0};
  probar(hilo_0, hilo_1, 2, buscado);
}
