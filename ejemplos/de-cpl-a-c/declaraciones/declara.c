#include <stdio.h>

static int siete = 7;
static int *da_un_puntero(void) { return &siete; }
static int da_un_siete(void) { return 7; }

#define TIPO(e)                                                                                    \
  _Generic((e), int: "int", int *: "int *", int (*)(void): "función que da int",                   \
           int (*)[10]: "puntero a array de 10", int **: "int **", int *(*)(void): "función que da int *")

int main(void) {
  // region: pareja
  int *f(void);        /* *f() es un int */
  int (*pf)(void);     /* (*pf)() es un int */
  int *api[10];        /* *api[3] es un int */
  int (*pai)[10];      /* (*pai)[3] es un int */
  // endregion

  printf("f    %-24s api  %-24s\n", TIPO(f), TIPO(api));
  printf("pf   %-24s pai  %-24s\n", TIPO(pf), TIPO(pai));
  printf("sizeof api %zu, sizeof pai %zu\n", sizeof api, sizeof pai);

  int diez[10] = {0, 10, 20, 30};
  for (int i = 0; i < 10; ++i) api[i] = &siete;
  pf = da_un_siete;
  pai = &diez;
  printf("*f() %d, (*pf)() %d, *api[3] %d, (*pai)[3] %d\n", *f(), (*pf)(), *api[3], (*pai)[3]);
}

int *f(void) { return da_un_puntero(); }
