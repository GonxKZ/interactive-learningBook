#include "cabecera.h"
#include <stdio.h>
#include <string.h>

int main(int cuantas, char *cabeceras[]) {
    for (int i = 1; i < cuantas; i++)
        printf("%-10s %d\n", cabeceras[i], parametros(cabeceras[i], strlen(cabeceras[i])));
}
