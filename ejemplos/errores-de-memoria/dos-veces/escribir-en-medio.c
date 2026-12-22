#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(void) {
    char *nota = malloc(24);
    free(nota);
    strcpy(nota, "comprar pan");
    free(nota);

    char *a = malloc(24);
    char *b = malloc(24);
    puts(a == b ? "a y b son la misma dirección" : "a y b son distintas");
}
