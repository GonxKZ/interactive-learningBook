#include <stdio.h>

int main(void) {
    int administrador = 0;
    char apodo[24] = "";
    long distancia = (char *)&administrador - apodo;
    printf("administrador está a %+ld bytes de apodo\n", distancia);
    printf("%s%d\n", apodo, administrador);
}
