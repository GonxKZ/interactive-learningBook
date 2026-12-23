#include <stdio.h>

int main(void) {
    float suma = 0, techo = 16384;
    int sumandos = 0;
    printf("  hasta     sumandos  cada 0,1 suma\n");
    while (sumandos < 10000000) {
        float antes = suma;
        int desde = sumandos;
        while (suma < techo && sumandos < 10000000) {
            suma = suma + 0.1f;
            sumandos = sumandos + 1;
        }
        printf("%8.0f  %10d     %.6f\n", suma, sumandos, (suma - antes) / (sumandos - desde));
        techo = techo * 2;
    }
}
