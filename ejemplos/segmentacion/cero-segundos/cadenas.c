#include <stdint.h>

uint64_t una(uint64_t k, long veces) {
    uint64_t a = 1;
    for (long i = 0; i < veces; i++)
        a = a * k;
    return a;
}

uint64_t cuatro(uint64_t k, long veces) {
    uint64_t a = 1, b = 1, c = 1, d = 1;
    for (long i = 0; i < veces; i += 4) {
        a = a * k;
        b = b * k;
        c = c * k;
        d = d * k;
    }
    return a ^ b ^ c ^ d;
}
