#include <stdio.h>

extern int saldo;
void retirar(int cuanto);

static int intentos = 99;

int main(void) {
    retirar(30);
    printf("saldo %d, intentos %d\n", saldo, intentos);
}
