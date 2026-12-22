// Tres peticiones, y una salida que se olvida de liberar.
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
  c->v = pedir(n * sizeof *c->v);
  if (c->x == nullptr || c->v == nullptr) {
    free(c);
    return nullptr;
  }
  return c;
}
// endregion

// region: destruir
void destruir(struct caja *c) {
  if (c == nullptr) {
    return;
  }
  free(c->v);
  free(c->x);
  free(c);
}
// endregion
