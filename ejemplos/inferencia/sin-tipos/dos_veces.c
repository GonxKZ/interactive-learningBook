#include <stdio.h>
#include <string.h>

// region: dos-veces
void invierte_enteros(int *v, int n) {
  for (int i = 0; i < n / 2; i++) {
    int guardado = v[i];
    v[i] = v[n - 1 - i];
    v[n - 1 - i] = guardado;
  }
}

void invierte_reales(double *v, int n) {
  for (int i = 0; i < n / 2; i++) {
    double guardado = v[i];
    v[i] = v[n - 1 - i];
    v[n - 1 - i] = guardado;
  }
}
// endregion

// region: una-vez
void invierte(void *v, int n, size_t ancho) {
  char *bytes = v, guardado[16];
  for (int i = 0; i < n / 2; i++) {
    memcpy(guardado, bytes + i * ancho, ancho);
    memcpy(bytes + i * ancho, bytes + (n - 1 - i) * ancho, ancho);
    memcpy(bytes + (n - 1 - i) * ancho, guardado, ancho);
  }
}
// endregion

static void escribe(const double *v) { printf("%g %g %g\n", v[0], v[1], v[2]); }

int main(void) {
  // region: usos
  double notas[] = {7.5, 4.25, 9};
  invierte_reales(notas, 3);
  escribe(notas);
  invierte(notas, 3, sizeof(double));
  escribe(notas);
  invierte(notas, 3, sizeof(int));
  escribe(notas);
  // endregion
}
