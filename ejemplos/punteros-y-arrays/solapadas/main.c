// Dos llamadas: en la primera la promesa es cierta, en la segunda no.
#include <stddef.h>
#include <stdio.h>
#include <string.h>

void copiar(char *restrict destino, const char *restrict origen, size_t n);

int main(void) {
  char texto[] = "abcdefghijklmnopqrstuvwxyz";
  char aparte[27];
  copiar(aparte, texto, sizeof texto);
  printf("aparte:  %s\n", aparte);
  copiar(texto + 1, texto, 20);
  printf("pisado:  %s\n", texto);

  char otro[] = "abcdefghijklmnopqrstuvwxyz";
  memmove(otro + 1, otro, 20);
  printf("memmove: %s\n", otro);
  return 0;
}
