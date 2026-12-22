// Lee renglones y los guarda. Tiene tres salidas malas.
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
      return false;
    }
    n->texto = pedir(strlen(renglon) + 1);
    if (n->texto == nullptr) {
      return false;
    }
    strcpy(n->texto, renglon);
    if (renglon[0] == '!') {
      return false;
    }
    n->siguiente = primero;
    primero = n;
  }
  *lista = primero;
  return true;
}
// endregion
