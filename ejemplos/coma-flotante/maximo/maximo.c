#include <math.h>
#include <stdio.h>

double maximo(const double *lista, int cuantos) {
    double mayor = lista[0];
    for (int i = 1; i < cuantos; i++) {
        if (lista[i] > mayor) mayor = lista[i];
    }
    return mayor;
}

int main(void) {
    double en_medio[] = {3, NAN, 5};
    double al_principio[] = {NAN, 3, 5};
    printf("con el NaN en medio: %g\n", maximo(en_medio, 3));
    printf("con el NaN al principio: %g\n", maximo(al_principio, 3));
}
