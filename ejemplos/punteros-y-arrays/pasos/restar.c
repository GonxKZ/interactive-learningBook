// Restar dos punteros da elementos, no bytes.
#include <stddef.h>
#include <stdio.h>

int main(void) {
  double medidas[10] = {0};
  double *p = &medidas[2];
  double *q = &medidas[7];
  ptrdiff_t entre = q - p;
  printf("%p\n%p\n", (void *)p, (void *)q);
  printf("q - p = %td, p - q = %td\n", entre, p - q);
  return 0;
}
