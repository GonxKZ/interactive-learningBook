#include <stdio.h>
#include <stdlib.h>

// El número de cada letra. Lo sabe quien compila esto.
static int numero(int letra) {
  if (letra == 'n') return @n;
  if (letra == 'a') return @a;
  if (letra == 'v') return 11;
  fprintf(stderr, "no conozco esa letra: %c\n", letra);
  exit(1);
}

int main(void) {
  static char texto[1 << 16];
  fread(texto, 1, sizeof texto - 1, stdin);
  for (const char *t = texto; *t; t++) {
    if (*t == @a) {
      printf("%d", numero(*++t));
    } else {
      putchar(*t);
    }
  }
}
