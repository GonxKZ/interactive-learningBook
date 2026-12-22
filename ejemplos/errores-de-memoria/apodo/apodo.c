#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[]) {
    char *apodo = malloc(24);
    char *lema = malloc(24);
    strcpy(apodo, argv[1]);
    strcpy(lema, "Siempre a tope");
    free(lema);
    free(apodo);
    puts("ficha guardada");
}
