#include <stdio.h>
#include <stdlib.h>

int main(void) {
    int *a = malloc(4 * sizeof *a);
    int *b = malloc(2 * sizeof *b);
    if (a == NULL || b == NULL) return EXIT_FAILURE;
    for (int i = 0; i < 4; i++) a[i] = (i + 1) * 11;
    b[0] = 5;
    b[1] = 6;
    free(a);
    int *c = malloc(3 * sizeof *c);
    if (c == NULL) return EXIT_FAILURE;
    c[0] = 700;
    printf("%s\n", a == c ? "el mismo sitio" : "otro sitio");
    free(b);
    free(c);
    return 0;
}
