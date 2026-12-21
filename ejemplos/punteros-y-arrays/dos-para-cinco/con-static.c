// Con static, el 5 es un compromiso de quien llama, y Clang lo comprueba si puede.
#include <stdio.h>

int suma(int v[static 5]) {
  int s = 0;
  for (int i = 0; i < 5; i++) {
    s += v[i];
  }
  return s;
}

int main(void) {
  int dos[2] = {10, 20};
  printf("%d\n", suma(dos));
  return 0;
}
