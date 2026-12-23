#include <stdio.h>

// region: fija
/* Un solo sitio para `n` y otro para `resto`, los mismos en todas las llamadas. */
int con_sitio_fijo(int m) {
  static int n, resto;
  n = m;
  if (n == 0) return 1;
  resto = con_sitio_fijo(n - 1);
  return n * resto;
}
// endregion

// region: nueva
/* Cada llamada tiene su `n` y su `resto`. */
int con_sitio_nuevo(int m) {
  int n, resto;
  n = m;
  if (n == 0) return 1;
  resto = con_sitio_nuevo(n - 1);
  return n * resto;
}
// endregion

int main(void) {
  printf("con un sitio fijo: %d\n", con_sitio_fijo(5));
  printf("con un sitio nuevo en cada llamada: %d\n", con_sitio_nuevo(5));
}
