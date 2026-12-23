#include <stdio.h>

static int a[8] = {0, 30, 10, 20}; /* a[1] a a[m] */
static int b[8];                   /* cuántas veces se ha buscado cada uno */
static int m = 3;

// region: salto
static void busca(int x) {
  int i;
  for (i = 1; i <= m; ++i)
    if (a[i] == x) goto encontrado;

  m = i; /* no estaba: se añade al final */
  a[i] = x;
  b[i] = 0;

encontrado:
  b[i] = b[i] + 1;
}
// endregion

int main(void) {
  busca(10);
  busca(50);
  busca(10);
  for (int i = 1; i <= m; ++i) printf("%d buscado %d veces\n", a[i], b[i]);
}
