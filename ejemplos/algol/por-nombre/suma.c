#include <stdio.h>

// region: programa
/* Las variables del bloque que llama. */
struct activacion {
  int i;
  double v[5];
};

static int veces;

/* real procedure suma(k, x, n); value n; integer k, n; real x; */
static double suma(int *k, double (*x)(const struct activacion *), int n,
                   const struct activacion *quien_llama) {
  double s = 0;
  for (*k = 1; *k <= n; ++*k) s = s + x(quien_llama);
  return s;
}
// endregion

// region: thunks
/* Un trozo de código por cada argumento que se pasa por nombre. */
static double elemento(const struct activacion *a) {
  ++veces;
  return a->v[a->i];
}

static double cuadrado(const struct activacion *a) {
  ++veces;
  return a->i * a->i;
}
// endregion

// region: por-valor
/* real procedure suma(k, x, n); value x, n; */
static double suma_por_valor(int *k, double x, int n) {
  double s = 0;
  for (*k = 1; *k <= n; ++*k) s = s + x;
  return s;
}
// endregion

int main(void) {
  struct activacion a = {.i = 3, .v = {0, 10, 20, 30, 40}};

  printf("suma(i, v[i], 4) por valor:  %g\n", suma_por_valor(&a.i, a.v[a.i], 4));
  a.i = 3;
  printf("suma(i, v[i], 4) por nombre: %g", suma(&a.i, elemento, 4, &a));
  printf(", y el argumento se ha calculado %d veces\n", veces);
  printf("suma(i, i * i, 4) por nombre: %g\n", suma(&a.i, cuadrado, 4, &a));
}
