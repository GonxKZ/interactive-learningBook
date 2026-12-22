// Pasar un texto a minúsculas de tres maneras y contar los bytes que se miran para medirlo.
#include <ctype.h>
#include <stdio.h>
#include <string.h>

unsigned long mirados = 0;

size_t largo(const char *s) {
  const char *p = s;
  mirados++;
  while (*p != '\0') {
    p++;
    mirados++;
  }
  return p - s;
}

void a_minusculas(char *s) {
  for (size_t i = 0; i < largo(s); i++) {
    s[i] = tolower((unsigned char)s[i]);
  }
}

// region: soluciones
void con_una_llamada(char *s) {
  size_t n = largo(s);
  for (size_t i = 0; i < n; i++) {
    s[i] = tolower((unsigned char)s[i]);
  }
}

void sin_llamadas(char *s) {
  for (char *p = s; *p != '\0'; p++) {
    *p = tolower((unsigned char)*p);
  }
}
// endregion

void probar(const char *cual, void (*pasar)(char *)) {
  static char texto[10001];
  memset(texto, 'A', 10000);
  mirados = 0;
  pasar(texto);
  printf("%-17s %9lu bytes, acaba en \"%s\"\n", cual, mirados, texto + 9997);
}

int main(void) {
  probar("en cada vuelta:", a_minusculas);
  probar("una sola llamada:", con_una_llamada);
  probar("ninguna:", sin_llamadas);
  return 0;
}
