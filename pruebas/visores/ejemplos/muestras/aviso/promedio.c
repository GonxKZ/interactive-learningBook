#include <stdio.h>

// La media de unas notas. Falta dar valor inicial a la suma.
static double promedio(const int *notas, int cuantas) {
    int suma;
    for (int i = 0; i < cuantas; i++) {
        suma += notas[i];
    }
    return (double)suma / cuantas;
}

int main(void) {
    const int notas[] = {7, 9, 5, 8};
    printf("media: %.2f\n", promedio(notas, 4));
    return 0;
}
