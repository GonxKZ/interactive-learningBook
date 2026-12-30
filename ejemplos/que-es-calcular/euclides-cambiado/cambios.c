// La misma receta con un solo cambio cada vez. Contesta mal, y nada avisa.
#include <stdio.h>

int sin_guardar_el_resto(int a, int b) {
  while (b != 0) {
    a = b;
    b = a % b;
  }
  return a;
}

int al_cambiar_de_orden(int a, int b) {
  while (b != 0) {
    int resto = a % b;
    b = resto;
    a = b;
  }
  return a;
}

int con_return_en_el_bucle(int a, int b) {
  while (b != 0) {
    int resto = a % b;
    a = b;
    b = resto;
    return a;
  }
  return a;
}

int mirando_si_es_mayor(int a, int b) {
  while (b > 0) {
    int resto = a % b;
    a = b;
    b = resto;
  }
  return a;
}

int main() {
  printf("sin guardar el resto: %d\n", sin_guardar_el_resto(1071, 462));
  printf("al cambiar de orden: %d y %d\n", al_cambiar_de_orden(1071, 462), al_cambiar_de_orden(12, 18));
  printf("con return en el bucle: %d\n", con_return_en_el_bucle(1071, 462));
  printf("mirando si es mayor: %d y %d\n", mirando_si_es_mayor(1071, 462), mirando_si_es_mayor(12, -18));
}
