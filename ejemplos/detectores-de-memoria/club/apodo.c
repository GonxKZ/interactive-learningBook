#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[]) {
    char *apodo = malloc(24);
    strcpy(apodo, argv[1]);
    printf("hola, %s\n", apodo);
    free(apodo);
}
