#include <stdint.h>
#include <stdio.h>

enum color : uint8_t { ROJO, VERDE, AZUL };

int main(void) {
    unsigned _BitInt(12) pagina = 0xfff;
    pagina++;
    printf("%u, en %zu bytes\n", (unsigned)pagina, sizeof pagina);
    printf("%zu byte\n", sizeof(enum color));
    printf("%d %b\n", 1'000'000, 0b1010'0101u);
}
