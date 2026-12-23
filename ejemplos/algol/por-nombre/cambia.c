#include <stdio.h>

struct activacion {
  int i;
  int v[5];
};

/* Un argumento al que se le dan valores se pasa como un thunk que dice dónde está. */
typedef int *(*lugar)(struct activacion *);

static int *la_i(struct activacion *a) { return &a->i; }
static int *elemento(struct activacion *a) { return &a->v[a->i]; }

static void con_x_primero(lugar x, lugar y, struct activacion *a) {
  int t = *x(a);
  *x(a) = *y(a);
  *y(a) = t;
}

static void con_y_primero(lugar x, lugar y, struct activacion *a) {
  int t = *y(a);
  *y(a) = *x(a);
  *x(a) = t;
}

// region: pasa
/* integer procedure pasa; begin pasa := x; x := y end */
static int pasa(lugar x, lugar y, struct activacion *a) {
  int antes = *x(a);
  *x(a) = *y(a);
  return antes;
}

/* y := pasa, en el orden del informe: el sitio, la expresión y la asignación. */
static void con_pasa(lugar x, lugar y, struct activacion *a) {
  int *sitio = y(a);
  int valor = pasa(x, y, a);
  *sitio = valor;
}
// endregion

static void prueba(const char *nombre, void (*cambia)(lugar, lugar, struct activacion *)) {
  struct activacion a = {.i = 2, .v = {0, 4, 3, 2, 1}};
  cambia(la_i, elemento, &a);
  printf("%-10s cambia(i, v[i]): i = %d, v = %d %d %d %d", nombre, a.i, a.v[1], a.v[2], a.v[3], a.v[4]);
  a = (struct activacion){.i = 2, .v = {0, 4, 3, 2, 1}};
  cambia(elemento, la_i, &a);
  printf("   cambia(v[i], i): i = %d, v = %d %d %d %d\n", a.i, a.v[1], a.v[2], a.v[3], a.v[4]);
}

int main(void) {
  puts("antes      i = 2, v = 4 3 2 1");
  prueba("x primero", con_x_primero);
  prueba("y primero", con_y_primero);
  prueba("con pasa", con_pasa);
}
