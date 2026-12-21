#include <stdio.h>

int main(void) {
    float suma = 0;
    for (int i = 0; i < 10000000; i++) suma = suma + 0.1f;
    printf("%.4f\n", suma);
}
