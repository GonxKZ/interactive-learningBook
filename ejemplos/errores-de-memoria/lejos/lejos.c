#include <stdio.h>
#include <stdlib.h>
#include <string.h>

int main(int argc, char *argv[]) {
    char *apodo = malloc(24);
    char *lema = malloc(24);
    char *saldo = malloc(24);
    strcpy(saldo, "1000 monedas");
    strcpy(apodo, argv[1]);
    free(lema);

    char *aviso = malloc(100);
    strcpy(aviso, "Has ganado el torneo de primavera del reino.");
    printf("tu saldo: %s\n", saldo);
}
