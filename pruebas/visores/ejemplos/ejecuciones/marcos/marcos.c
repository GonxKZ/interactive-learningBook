#include <stdio.h>

static void intercambiar(int *a, int *b) {
    int auxiliar = *a;
    *a = *b;
    *b = auxiliar;
}

static int sumar(const int numeros[], int cuantos) {
    int total = 0;
    for (int i = 0; i < cuantos; i++) total += numeros[i];
    return total;
}

int main(void) {
    int x = 3;
    int y = 8;
    intercambiar(&x, &y);
    int numeros[5] = {4, 8, 15, 16, 23};
    int total = sumar(numeros, 5);
    printf("x=%d y=%d total=%d\n", x, y, total);
    return 0;
}
