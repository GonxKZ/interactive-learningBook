#include <stdio.h>

static int nand(int a, int b) { return !(a && b); }

/* Ocho sumadores completos, uno por vuelta.
   El acarreo de una vuelta entra en la siguiente. */
static int sumar(int a, int b) {
    int acarreo = 0, resultado = 0;
    for (int i = 0; i < 8; i++) {
        int x = (a >> i) & 1, y = (b >> i) & 1;
        int n1 = nand(x, y);
        int media = nand(nand(x, n1), nand(n1, y));
        int n5 = nand(media, acarreo);
        int suma = nand(nand(media, n5), nand(n5, acarreo));
        acarreo = nand(n1, n5);
        resultado |= suma << i;
    }
    return resultado + 256 * acarreo;
}

int main(void) {
    int mal = 0;
    for (int a = 0; a < 256; a++)
        for (int b = 0; b < 256; b++)
            if (sumar(a, b) != a + b) mal++;
    int total = sumar(200, 100);
    printf("200 + 100: quedan %d y sale un acarreo de %d\n",
           total % 256, total / 256);
    printf("parejas de bytes: %d, sumas mal hechas: %d\n", 256 * 256, mal);
}
