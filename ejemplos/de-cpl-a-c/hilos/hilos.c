#include <stdio.h>

// region: lista
/* El programa es una lista de direcciones. Cada una es de un trozo de código, o un dato para él. */
typedef union pieza pieza;
typedef void trozo(const pieza *sigue, long *pila, long *marco);
union pieza {
  trozo *codigo;
  long dato;
};
// endregion

// region: trozos
void direccion(const pieza *sigue, long *pila, long *marco) {
  pila[0] = sigue[0].dato;
  [[gnu::musttail]] return sigue[1].codigo(sigue + 2, pila + 1, marco);
}
void valor(const pieza *sigue, long *pila, long *marco) {
  pila[0] = marco[sigue[0].dato];
  [[gnu::musttail]] return sigue[1].codigo(sigue + 2, pila + 1, marco);
}
void numero(const pieza *sigue, long *pila, long *marco) {
  pila[0] = sigue[0].dato;
  [[gnu::musttail]] return sigue[1].codigo(sigue + 2, pila + 1, marco);
}
void mas(const pieza *sigue, long *pila, long *marco) {
  pila[-2] = pila[-2] + pila[-1];
  [[gnu::musttail]] return sigue[0].codigo(sigue + 1, pila - 1, marco);
}
void guarda(const pieza *sigue, long *pila, long *marco) {
  marco[pila[-2]] = pila[-1];
  [[gnu::musttail]] return sigue[0].codigo(sigue + 1, pila - 2, marco);
}
void acaba(const pieza *, long *, long *) {}
// endregion

// region: programa
/* a = x + 100, con `a` en la celda 0 del marco y `x` en la 1. */
static const pieza programa[] = {
    {direccion}, {.dato = 0}, {valor}, {.dato = 1}, {numero}, {.dato = 100}, {mas}, {guarda}, {acaba},
};
// endregion

void directo(long *marco) { marco[0] = marco[1] + 100; }

int main(void) {
  long pila[8], marco[2] = {0, 7};
  programa[0].codigo(programa + 1, pila, marco);
  printf("con la lista: %ld\n", marco[0]);
  marco[0] = 0;
  directo(marco);
  printf("con instrucciones: %ld\n", marco[0]);
}
