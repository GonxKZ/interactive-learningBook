// La misma función, con una sola salida mala que lo deshace todo.
#include <string.h>
#include "lista.h"
#include "pedir.h"

void liberar(struct nudo *lista) {
  while (lista != nullptr) {
    struct nudo *siguiente = lista->siguiente;
    free(lista->texto);
    free(lista);
    lista = siguiente;
  }
}

// region: leer
bool leer(FILE *f, struct nudo **lista) {
  char renglon[80];
  struct nudo *primero = nullptr;
  while (fgets(renglon, sizeof renglon, f) != nullptr) {
    struct nudo *n = pedir(sizeof *n);
    if (n == nullptr) {
      goto mal;
    }
    n->texto = nullptr;
    n->siguiente = primero;
    primero = n;
    n->texto = pedir(strlen(renglon) + 1);
    if (n->texto == nullptr) {
      goto mal;
    }
    strcpy(n->texto, renglon);
    if (renglon[0] == '!') {
      goto mal;
    }
  }
  *lista = primero;
  return true;

mal:
  liberar(primero);
  return false;
}
// endregion
