#include <stdio.h>

int main(void) {
    int v[] = {3, -1, 4, -1, 5, -9, 2, -6};
    int i = 0;
    int suma = 0;
otra:
    if (i == 8) goto fin;
    if (v[i] <= 0) goto siguiente;
    suma += v[i] * v[i];
siguiente:
    i++;
    goto otra;
fin:
    printf("%d\n", suma);
}
