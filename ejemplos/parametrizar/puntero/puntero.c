#include <stdio.h>

int por_entero(const void *a, const void *b) {
    int x = *(const int *)a, y = *(const int *)b;
    return (x > y) - (x < y);
}

void *maximo(void *a, void *b, int (*comparar)(const void *, const void *)) {
    return comparar(a, b) < 0 ? b : a;
}

int main(void) {
    int siete = 7, tres = 3;
    double nueve = 9.0;

    int *mayor = maximo(&tres, &siete, por_entero);
    printf("entre 3 y 7, %d\n", *mayor);

    int *otro = maximo(&siete, &nueve, por_entero);
    printf("entre 7 y 9.0, %d\n", *otro);
}
