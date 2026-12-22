#include <stdio.h>

int main(void) {
    int menos_uno = -1;
    unsigned cero = 0;
    unsigned short cero_corto = 0;
    printf("-1 < 0, con unsigned:       %d\n", menos_uno < cero);
    printf("-1 < 0, con unsigned short: %d\n", menos_uno < cero_corto);
    printf("-1 < 0, con long y unsigned: %d\n", (long)menos_uno < cero);
}
