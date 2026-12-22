// Dejar una vuelta a medias, salir de un bucle y preguntar al final.
#include <stdio.h>

int main(void) {
  for (int i = 0; i < 10; i++) {
    if (i == 2) {
      continue;
    }
    if (i == 5) {
      break;
    }
    printf("%d ", i);
  }
  int quedan = 0;
  do {
    printf("quedan %d\n", quedan);
  } while (quedan > 0);
  return 0;
}
