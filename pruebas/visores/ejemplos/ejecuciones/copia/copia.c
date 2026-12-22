#include <stdio.h>

static void copiar(char *hasta, const char *desde) {
    while (*desde != '\0') {
        *hasta = *desde;
        hasta++;
        desde++;
    }
    *hasta = '\0';
}

int main(void) {
    char nombre[8] = "Dennis";
    char copia[8];
    copiar(copia, nombre);
    copia[0] = 'T';
    printf("%s %s\n", nombre, copia);
    return 0;
}
