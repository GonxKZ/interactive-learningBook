#include <stdlib.h>
#include <string.h>

void guardar(const char *elegido) {
    char *apodo = malloc(24);
    char *lema = malloc(24);
    strcpy(apodo, elegido);
    strcpy(lema, "Siempre a tope");
    free(lema);
    free(apodo);
}
