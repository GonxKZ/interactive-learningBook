// Seis llamadas sueltas. Unas valen y otras no.
#include <stdio.h>
#include <stdlib.h>

int main(void) {
  free(nullptr);
  int *a = realloc(nullptr, 4 * sizeof *a);
  printf("realloc de nulo: %s\n", a == nullptr ? "nulo" : "da memoria");
  size_t menos_uno = (size_t)-1;
  void *b = malloc(menos_uno);
  printf("malloc de -1:    %s\n", b == nullptr ? "nulo" : "da memoria");
  if (a != nullptr) {
    free(a + 1);
  }
  return 0;
}
