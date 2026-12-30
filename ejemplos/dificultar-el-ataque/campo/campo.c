#include <stdio.h>
#include <string.h>

struct ficha { char apodo[8]; int administrador; };

int main(int palabras, char **palabra) {
    struct ficha ficha = {};
    if (palabras != 3) return 2;
    if (strcmp(palabra[1], "memcpy") == 0)
        memcpy(ficha.apodo, palabra[2], strlen(palabra[2]) + 1);
    else
        strcpy(ficha.apodo, palabra[2]);
    printf("%s, administrador: %d\n", ficha.apodo, ficha.administrador);
}
