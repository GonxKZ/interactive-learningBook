#include <stdio.h>
#include <stdlib.h>

const int constante = 7;
int con_valor = 7;
int sin_valor;

// Copia /proc/self/maps en la salida, sin las columnas que no se miran aquí.
void escribe_mapa(void) {
    FILE *mapa = fopen("/proc/self/maps", "r");
    char linea[256], tramo[40], permisos[8], nombre[200];
    while (fgets(linea, sizeof linea, mapa)) {
        nombre[0] = '\0';
        sscanf(linea, "%39s %7s %*s %*s %*s %199s", tramo, permisos, nombre);
        printf("%-33s  %s  %s\n", tramo, permisos, nombre);
    }
    fclose(mapa);
}

// region: main
int main(void) {
    int local = 7;
    int *pedido = malloc(sizeof *pedido);
    printf("main       %12lx\n", (unsigned long)main);
    printf("constante  %12lx\n", (unsigned long)&constante);
    printf("con_valor  %12lx\n", (unsigned long)&con_valor);
    printf("sin_valor  %12lx\n", (unsigned long)&sin_valor);
    printf("*pedido    %12lx\n", (unsigned long)pedido);
    printf("printf     %12lx\n", (unsigned long)printf);
    printf("local      %12lx\n\n", (unsigned long)&local);
    escribe_mapa();
    free(pedido);
    return 0;
}
// endregion
