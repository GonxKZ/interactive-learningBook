#include <stdio.h>

int main(void) {
    double suma = 0;
    for (int i = 0; i < 10; i++) suma = suma + 0.1;
    printf("%.17g\n", suma);
    printf("igual a 1: %d\n", suma == 1);
}
