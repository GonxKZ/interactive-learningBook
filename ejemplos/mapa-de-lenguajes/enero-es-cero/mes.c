#include <stdio.h>
#include <time.h>

int main(void) {
  struct tm dia = {.tm_year = 126, .tm_mon = 0, .tm_mday = 15};
  char texto[16];
  strftime(texto, sizeof texto, "%d/%m/%Y", &dia);
  printf("%d %d, que es el %s\n", dia.tm_mon, dia.tm_year, texto);
}
