#include <stdbool.h>

int tres(bool socio) {
  int x = 1;
  int y = 2;
  if (socio) {
    x = 2;
    y = 1;
  }
  return x + y;
}
