#include <stdio.h>

struct activacion {
  int i;
  int entregados;
};

/* Suma uno a una variable de quien llama y devuelve lo que ha quedado. */
static double siguiente(struct activacion *a) {
  a->entregados = a->entregados + 1;
  return a->entregados;
}

static double suma(int *k, double (*x)(struct activacion *), int n, struct activacion *quien_llama) {
  double s = 0;
  for (*k = 1; *k <= n; ++*k) s = s + x(quien_llama);
  return s;
}

static double suma_por_valor(int *k, double x, int n) {
  double s = 0;
  for (*k = 1; *k <= n; ++*k) s = s + x;
  return s;
}

static double suma_positivos(int *k, double (*x)(struct activacion *), int n,
                             struct activacion *quien_llama) {
  double s = 0;
  for (*k = 1; *k <= n; ++*k)
    if (x(quien_llama) > 0) s = s + x(quien_llama);
  return s;
}

int main(void) {
  struct activacion a = {0};
  printf("por nombre: %g", suma(&a.i, siguiente, 4, &a));
  printf(", y ha entregado %d\n", a.entregados);
  a = (struct activacion){0};
  printf("por valor: %g", suma_por_valor(&a.i, siguiente(&a), 4));
  printf(", y ha entregado %d\n", a.entregados);
  a = (struct activacion){0};
  printf("comparando antes: %g", suma_positivos(&a.i, siguiente, 4, &a));
  printf(", y ha entregado %d\n", a.entregados);
}
