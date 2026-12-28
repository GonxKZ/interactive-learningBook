#include <stdio.h>

static size_t mide(int masas[10]) {
  return sizeof masas / sizeof masas[0];
}

int main(void) {
  int veinte[20] = {0};
  printf("%zu\n", mide(veinte));
  return 0;
}
