#include <limits.h>
#include <stdio.h>

int main(int argc, char *argv[]) {
    int notas[4] = {7, 8, 9, 10};
    char bytes[8] = {};
    double enorme = 1e10;

    int mayor = INT_MAX + argc;
    int corrido = 1 << (31 + argc);
    int fuera = notas[3 + argc];
    int torcido = *(int *)(bytes + argc);
    int recortado = (int)enorme;
    printf("%d %d %d %d %d\n", mayor, corrido, fuera, torcido, recortado);
}
