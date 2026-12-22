// Las mismas tres peticiones. Cada fallo salta a donde se deshace lo hecho.
#include "caja.h"
#include "pedir.h"

// region: crear
struct caja *crear(size_t n) {
  struct caja *c = pedir(sizeof *c);
  if (c == nullptr) {
    return nullptr;
  }
  c->n = n;
  c->x = pedir(n * sizeof *c->x);
  if (c->x == nullptr) {
    goto sin_x;
  }
  c->v = pedir(n * sizeof *c->v);
  if (c->v == nullptr) {
    goto sin_v;
  }
  return c;

sin_v:
  free(c->x);
sin_x:
  free(c);
  return nullptr;
}
// endregion

void destruir(struct caja *c) {
  if (c == nullptr) {
    return;
  }
  free(c->v);
  free(c->x);
  free(c);
}
