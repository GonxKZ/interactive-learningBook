#include <stdio.h>
#include <stdlib.h>

int menor_primero(const void *a, const void *b) {
    double x = *(const double *)a;
    double y = *(const double *)b;
    return (x > y) - (x < y);
}

int main(void) {
    int notas[] = {5, 3, 9, 1, 7, 2, 8, 4};
    qsort(notas, 8, sizeof notas[0], menor_primero);
    for (int i = 0; i < 8; i++)
        printf("%d ", notas[i]);
    puts("");
}
