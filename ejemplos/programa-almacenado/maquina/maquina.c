#include <stdio.h>

unsigned char memoria[16] = {
    0x1A, 0x6F, 0x39, 0x29, 0x10, 0x38, 0x20, 0x50,
    1, 0, 5, 3, 1, 4, 2, 0,
};

int main(void) {
    int contador = 0, acumulador = 0, ordenes = 0, datos = 0;
    int parada = 0;

    while (!parada) {
        int instruccion = memoria[contador];
        contador = (contador + 1) & 15;
        ordenes++;

        int codigo = instruccion >> 4;
        int direccion = instruccion & 15;
        if (codigo >= 1 && codigo <= 4)
            datos++;

        switch (codigo) {
        case 0: parada = 1; break;
        case 1: acumulador = memoria[direccion]; break;
        case 2: memoria[direccion] = (unsigned char)acumulador; break;
        case 3: acumulador = (acumulador + memoria[direccion]) & 255; break;
        case 4: acumulador &= memoria[direccion]; break;
        case 5: contador = direccion; break;
        case 6: if (acumulador == 0) contador = direccion; break;
        default: printf("ninguna orden tiene el código %d\n", codigo); return 1;
        }
    }

    printf("suma: %d\n", memoria[9]);
    printf("celda 0: 0x%02X\n", memoria[0]);
    printf("%d órdenes y %d datos cruzaron el tubo\n", ordenes, datos);
    return 0;
}
