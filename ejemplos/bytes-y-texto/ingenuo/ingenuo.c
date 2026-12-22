#include <stdio.h>
#include <string.h>

int main(void) {
    const char pedido[] = "\xc0\xae\xc0\xae/claves.txt";

    if (strstr(pedido, "..") != nullptr) {
        printf("rechazado\n");
        return 1;
    }
    printf("aceptado, y ahora lo descodifico: ");
    for (int i = 0; pedido[i] != 0; i++) {
        unsigned char b = pedido[i];
        if (b >= 0xc0) {
            i++;
            b = (b & 0x1f) << 6 | (pedido[i] & 0x3f);
        }
        putchar(b);
    }
    putchar('\n');
}
