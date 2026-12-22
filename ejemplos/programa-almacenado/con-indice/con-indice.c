#include <stdio.h>

const unsigned char programa[16] = {
    0x7A, 0x65, 0x39, 0x29, 0x50, 0x00,
    0, 0, 0, 0, 5, 3, 1, 4, 2, 0,
};

int main(void) {
    unsigned char memoria[16];
    for (int i = 0; i < 16; i++)
        memoria[i] = programa[i];

    int contador = 0, acumulador = 0, indice = 0, viajes = 0;
    int parada = 0;

    while (!parada) {
        int instruccion = programa[contador];
        contador = (contador + 1) & 15;
        viajes++;

        int codigo = instruccion >> 4;
        int direccion = instruccion & 15;
        if ((codigo >= 1 && codigo <= 4) || codigo == 7)
            viajes++;

        switch (codigo) {
        case 0: parada = 1; break;
        case 2: memoria[direccion] = (unsigned char)acumulador; break;
        case 3: acumulador = (acumulador + memoria[direccion]) & 255; break;
        case 5: contador = direccion; break;
        case 6: if (acumulador == 0) contador = direccion; break;
        case 7:
            acumulador = memoria[(direccion + indice) & 15];
            indice = (indice + 1) & 15;
            break;
        default: printf("ninguna orden tiene el código %d\n", codigo); return 1;
        }
    }

    printf("suma: %d\n%d viajes\n", memoria[9], viajes);
    return 0;
}
