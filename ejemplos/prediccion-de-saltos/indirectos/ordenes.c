#include <stdint.h>

uint64_t suma(uint64_t x) { return x + 7; }
uint64_t mezcla(uint64_t x) { return x ^ 5; }
uint64_t triplica(uint64_t x) { return x * 3; }
uint64_t voltea(uint64_t x) { return ~x; }

// Cuatro punteros a función. ordenes[i] dice a cuál se llama.
uint64_t (*const tabla[])(uint64_t) = {suma, mezcla, triplica, voltea};

uint64_t aplica(const uint8_t *ordenes, int n) {
    uint64_t x = 1;
    for (int i = 0; i < n; i++)
        x = tabla[ordenes[i]](x);
    return x;
}
