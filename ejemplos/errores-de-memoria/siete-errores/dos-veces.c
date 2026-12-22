#include <stdlib.h>

int main(void) {
    char *copia = malloc(5);
    free(copia);
    free(copia);
}
