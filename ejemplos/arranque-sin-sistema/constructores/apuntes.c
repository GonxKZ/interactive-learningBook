#include "apuntes.h"

char apuntes[4];
static int cuantos;

void apuntar(char letra) {
  apuntes[cuantos++] = letra;
}
