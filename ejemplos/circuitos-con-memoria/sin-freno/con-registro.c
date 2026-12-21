#include <stdio.h>
#include <stdlib.h>

int main(int argc, char *argv[]) {
    int periodo = argc > 1 ? atoi(argv[1]) : 4;
    unsigned lista[] = {5, 3, 1, 4, 2};
    unsigned registro = 0;
    for (int i = 0; i < 5; i++) {
        unsigned a = registro, b = lista[i], acarreos = 0, suma = 0;
        for (int paso = 0; paso < periodo; paso++) {
            suma = (a ^ b ^ acarreos) & 15u;
            unsigned mayoria = (a & b) | (a & acarreos) | (b & acarreos);
            acarreos = (mayoria << 1) & 15u;
        }
        registro = suma;
        printf("+%u = %u\n", b, registro);
    }
    return 0;
}
