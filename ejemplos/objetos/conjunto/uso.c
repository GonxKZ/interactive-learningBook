#include "conjunto.h"
#include <stdio.h>

int main(void) {
  conjunto *dias = conjunto_nuevo();
  conjunto_mete(dias, 3);
  conjunto_mete(dias, 17);
  conjunto_mete(dias, 3);
  printf("hay %d, y el 17 %s\n", conjunto_cuantos(dias), conjunto_tiene(dias, 17) ? "está" : "no está");
  conjunto_suelta(dias);
}
