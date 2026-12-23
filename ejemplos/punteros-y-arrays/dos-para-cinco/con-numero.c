// El 5 de los corchetes no obliga a nada: le pasamos dos y compila.
#include <stdio.h>

int suma(int v[5]) {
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
