#include <stdio.h>

struct Particula {
  double x;
  double masa;
};

int main(void) {
  struct Particula todas[] = {{0, 1.5}, {3, 2}, {8, 0.5}};
  double suma = 0;
  for (int i = 0; i < 3; i++) {
    suma += todas[i].masa;
  }
  printf("%g\n", suma);
}
