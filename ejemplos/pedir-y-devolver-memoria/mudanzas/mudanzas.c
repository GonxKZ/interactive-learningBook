// De 16 bytes a 16 MiB duplicando, y qué hace la dirección cada vez.
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  size_t mide = 16;
  char *p = malloc(mide);
  while (p != nullptr && mide < 16 * 1024 * 1024) {
    uintptr_t antes = (uintptr_t)p;
    mide *= 2;
    char *mayor = realloc(p, mide);
    if (mayor == nullptr) {
      break;
    }
    p = mayor;
    bool igual = (uintptr_t)p == antes;
    printf("%8zu %s\n", mide, igual ? "sigue ahi" : "se ha mudado");
  }
  free(p);
  return 0;
}
