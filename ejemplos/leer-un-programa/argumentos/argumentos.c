// Lo que recibe main: cuántos textos hay detrás del nombre del programa, y cuáles son.
#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
  printf("argc = %d\n", argc);
  for (int i = 0; i < argc; i++) {
    printf("argv[%d] = %s\n", i, argv[i]);
  }
  if (argc > 1) {
    int n = atoi(argv[1]);
    printf("%d mas uno = %d\n", n, n + 1);
  }
  return 0;
}
