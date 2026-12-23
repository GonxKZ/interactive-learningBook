// Cuatro letras y un cero: lo que mide el array y lo que cuenta strlen.
#include <stdio.h>
#include <string.h>

int main(void) {
  char justo[] = "hola";
  char holgado[10] = "hola";
  printf("justo:   sizeof %zu, strlen %zu\n", sizeof justo, strlen(justo));
  printf("holgado: sizeof %zu, strlen %zu\n", sizeof holgado, strlen(holgado));
  justo[2] = '\0';
  printf("justo[2] = 0: sizeof %zu, strlen %zu, %s\n",
         sizeof justo, strlen(justo), justo);
  return 0;
}
