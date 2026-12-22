// Un strlen hecho a mano que lleva la cuenta de los bytes que mira.
#include <stdio.h>

unsigned long mirados = 0;

// region: largo
size_t largo(const char *s) {
  const char *p = s;
  mirados++;
  while (*p != '\0') {
    p++;
    mirados++;
  }
  return p - s;
}
// endregion

int main(void) {
  char texto[1001];
  for (int i = 0; i < 1000; i++) {
    texto[i] = 'a';
  }
  texto[1000] = '\0';

  // region: dos-bucles
  for (size_t i = 0; i < largo(texto); i++) {
    texto[i] = 'b';
  }
  printf("llamando en cada vuelta: %lu bytes mirados\n", mirados);

  mirados = 0;
  size_t n = largo(texto);
  for (size_t i = 0; i < n; i++) {
    texto[i] = 'c';
  }
  printf("llamando una vez:        %lu bytes mirados\n", mirados);
  // endregion
  return 0;
}
