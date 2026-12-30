#include "conjunto.h"
#include <stdio.h>

int main(void) {
  conjunto *anios = conjunto_nuevo();
  printf("¿ha metido el 1967? %s\n", conjunto_mete(anios, 1967) ? "sí" : "no");
  int metidos = 0;
  while (metidos < 1000 && conjunto_mete(anios, metidos)) metidos++;
  printf("empezando por el 0, ha metido %d más\n", metidos);
  conjunto_suelta(anios);
}
