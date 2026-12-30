#include <stdio.h>

struct ficha { char apodo[8]; int *saldo; };

alignas(256) static int saldos[64] = {[0] = 10, [16] = 5000};

int main(int, char **palabra) {
    struct ficha ficha = {.saldo = &saldos[0]};
    printf("saldo: %d\n", *ficha.saldo);

    // Una copia que no mira si cabe.
    char *destino = (char *)&ficha;
    for (int i = 0; palabra[1][i] != '\0'; i += 1)
        destino[i] = palabra[1][i];
    printf("saldo: %d\n", *ficha.saldo);
}
