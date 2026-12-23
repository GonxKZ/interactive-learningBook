#include <stdio.h>
#include <stdlib.h>

int main() {
    char *nota = malloc(24);
    free(nota);
    free(nota);
    puts("fin");
}
