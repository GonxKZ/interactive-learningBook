// a, &a[0] y &a dan la misma dirección. Al sumarles 1 se ve que no son lo mismo.
#include <stdio.h>

int main(void) {
  int a[10] = {0};
  char *principio = (char *)a;
  printf("a       en el byte %td\n", (char *)a - principio);
  printf("&a      en el byte %td\n", (char *)&a - principio);
  printf("a + 1   en el byte %td\n", (char *)(a + 1) - principio);
  printf("&a + 1  en el byte %td\n", (char *)(&a + 1) - principio);
  return 0;
}
