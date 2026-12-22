// Una lista de renglones. Cada nudo y cada texto se piden por separado.
#include <stdio.h>

struct nudo {
  char *texto;
  struct nudo *siguiente;
};

bool leer(FILE *f, struct nudo **lista);
void liberar(struct nudo *lista);
