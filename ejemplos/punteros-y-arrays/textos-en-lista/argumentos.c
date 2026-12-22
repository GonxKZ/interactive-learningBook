// argv: un array de direcciones, y los textos en otra parte.
#include <stdio.h>

int main(int argc, char *argv[]) {
  for (int i = 0; i < argc; i++) {
    printf("argv[%d], guardado en %p, apunta a %p: %s\n",
           i, (void *)&argv[i], (void *)argv[i], argv[i]);
  }
  printf("argv[%d] == nullptr: %d\n", argc, argv[argc] == nullptr);
  return 0;
}
