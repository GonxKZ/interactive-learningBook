#include <stdio.h>
#include <string.h>

// Busca la primera coma y escribe lo que hay detrás. Si no hay coma, strchr devuelve NULL.
int main(void) {
    const char *linea = "sin separador";
    const char *coma = strchr(linea, ',');
    printf("campo: %s\n", coma + 1);
    printf("primer carácter: %c\n", *coma);
    return 0;
}
