#include <stdio.h>

int main(int argc, char *argv[]) {
    char **palabra = argv;
    int i = 0;
    printf("argc vale %d y justo antes de argv hay un %lu\n", argc, (unsigned long)argv[-1]);
    for (; palabra[i] != nullptr; i++) printf("palabra %2d  argumento  %s\n", i, palabra[i]);
    printf("palabra %2d  cero\n", i++);
    for (; palabra[i] != nullptr; i++) printf("palabra %2d  entorno    %s\n", i, palabra[i]);
    printf("palabra %2d  cero\n", i++);
    for (; palabra[i] != nullptr; i += 2)
        printf("palabra %2d  auxiliar   tipo %2lu, valor %lx\n", i, (unsigned long)palabra[i],
               (unsigned long)palabra[i + 1]);
    printf("palabra %2d  auxiliar   tipo  0, fin\n", i);
}
