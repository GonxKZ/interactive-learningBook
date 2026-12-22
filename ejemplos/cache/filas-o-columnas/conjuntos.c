#include <stdio.h>

/* En qué conjuntos de la L1 de datos caen las líneas de una columna de una matriz de n × n enteros. */
int main(void) {
    for (int n = 500; n <= 512; n += 12) {
        int lineas[64] = {0}, distintos = 0, mayor = 0;
        for (int fila = 0; fila < n; fila++) {
            int conjunto = fila * n * 4 / 64 % 64;
            if (lineas[conjunto]++ == 0) distintos++;
            if (lineas[conjunto] > mayor) mayor = lineas[conjunto];
        }
        printf("n = %d: la columna usa %2d conjuntos, y en el más lleno caen %3d líneas\n", n, distintos, mayor);
    }
}
