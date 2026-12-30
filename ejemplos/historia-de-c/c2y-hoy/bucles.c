#include <stdio.h>

int main(void) {
filas:
    for (int i = 1; i < 10; i++)
        for (int j = 1; j < 10; j++)
            if (i * j == 42) {
                printf("%d x %d\n", i, j);
                break filas;
            }
}
