#include <stdio.h>

int lista[] = {5, 3, 1, 4, 2};

void sumar(int pasos_por_copia) {
    unsigned registro = 0;
    printf("cada %d pasos:", pasos_por_copia);
    for (int i = 0; i < 5; i++) {
        unsigned a = registro, b = lista[i], acarreos = 0, salida = 0;
        for (int paso = 0; paso < pasos_por_copia; paso++) {
            salida = (a ^ b ^ acarreos) & 15u;
            unsigned mayoria = (a & b) | (a & acarreos) | (b & acarreos);
            acarreos = (mayoria << 1) & 15u;
        }
        registro = salida;
        printf(" %u", registro);
    }
    printf("\n");
}

int main(void) {
    sumar(4);
    sumar(3);
    return 0;
}
