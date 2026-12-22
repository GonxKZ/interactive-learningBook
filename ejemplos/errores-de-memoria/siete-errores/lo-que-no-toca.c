#include <stdlib.h>
#include <string.h>

int main(void) {
    char *copia = malloc(5);
    strcpy(copia, "hola");
    copia++;
    free(copia);
}
