#include <stdlib.h>

struct particula {
  int x;
  int v;
};

struct particula *con_malloc(size_t n) {
  return malloc(n * sizeof(struct particula));
}

struct particula *con_calloc(size_t n) {
  return calloc(n, sizeof(struct particula));
}

struct particula *con_pregunta(size_t n) {
  size_t bytes = 0;
  if (__builtin_mul_overflow(n, sizeof(struct particula), &bytes)) {
    return nullptr;
  }
  return malloc(bytes);
}
