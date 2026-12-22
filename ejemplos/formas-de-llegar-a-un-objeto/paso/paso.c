#include <stdint.h>
#include <stdio.h>

struct particula {
    int x, v;
};

int main(void) {
    struct particula caja[3] = {{0, 3}, {10, 3}, {20, 3}};

    // region: tres
    struct particula *p = caja;
    unsigned char *byte = (unsigned char *)caja;
    uintptr_t numero = (uintptr_t)caja;
    // endregion

    printf("p + 1 está %ju bytes más allá\n", (uintptr_t)(p + 1) - numero);
    printf("byte + 1, %ju\n", (uintptr_t)(byte + 1) - numero);
    printf("numero + 1, %ju\n", (numero + 1) - numero);
}
