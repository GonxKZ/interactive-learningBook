#include <stdint.h>
#include <stdio.h>

// region: entre-siete
uint32_t entre_siete(uint32_t x) {
    return x / 7;
}
// endregion

// region: a-mano
uint32_t a_mano(uint32_t x) {
    uint32_t q = (uint64_t)x * 0x24924925 >> 32;
    return (((x - q) >> 1) + q) >> 2;
}
// endregion

// region: entre-ocho
int entre_ocho(int x) {
    return x / 8;
}
// endregion

// region: cuenta-unos
int cuenta_unos(uint64_t x) {
    int unos = 0;
    for (; x != 0; x &= x - 1) ++unos;
    return unos;
}
// endregion

int main() {
    uint32_t x = 0, distintos = 0;
    do distintos += entre_siete(x) != a_mano(x);
    while (++x != 0);
    printf("%u distintos\n", distintos);
    printf("-1 / 8 es %d, y -1 >> 3 es %d\n", entre_ocho(-1), -1 >> 3);
}
