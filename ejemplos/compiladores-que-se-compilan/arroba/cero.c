#include <stdio.h>
#include <stdlib.h>

// El número de cada letra, mirado en una tabla.
static int numero(int letra) {
  if (letra == 'n') return 10;
  if (letra == 'a') return 64;
  fprintf(stderr, "no conozco esa letra: %c\n", letra);
  exit(1);
}

int main(void) {
  static char texto[1 << 16];
  fread(texto, 1, sizeof texto - 1, stdin);
  for (const char *t = texto; *t; t++) {
    if (*t == 64) {
      printf("%d", numero(*++t));
    } else {
      putchar(*t);
    }
  }
}
