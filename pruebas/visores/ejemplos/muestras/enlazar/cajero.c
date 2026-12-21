#include <stdio.h>

// Error: esto define otro saldo, no declara el de banco.c.
int saldo = 50;

int consultar(void);
int retirar(int cantidad);

int main(void) {
    retirar(20);
    printf("saldo: %d\n", consultar());
    return 0;
}
