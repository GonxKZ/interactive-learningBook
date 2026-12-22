#include <stdio.h>

// Escribe un texto por palabra hasta el cero, y dice dónde sigue lo demás.
static int recorrer(char **pila, int i, const char *que) {
    for (; pila[i] != nullptr; i++)
        printf("palabra %2d  %s  %s\n", i, que, pila[i]);
    printf("palabra %2d  cero\n", i);
    return i + 1;
}

int main(int argc, char *argv[]) {
    printf("argc vale %d y justo antes de argv hay un %lu\n", argc,
           (unsigned long)argv[-1]);
    int i = recorrer(argv, 0, "argumento");
    i = recorrer(argv, i, "entorno  ");
    for (; argv[i] != nullptr; i += 2)
        printf("palabra %2d  auxiliar   tipo %2lu, valor %lx\n", i,
               (unsigned long)argv[i], (unsigned long)argv[i + 1]);
    printf("palabra %2d  auxiliar   tipo  0, fin\n", i);
}
