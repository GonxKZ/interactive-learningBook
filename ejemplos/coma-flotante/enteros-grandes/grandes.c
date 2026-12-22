#include <stdint.h>
#include <stdio.h>

int main(void) {
    int64_t limite = (int64_t)1 << 53;
    for (int64_t n = limite - 1; n <= limite + 5; n++)
        printf("%ld -> %.0f\n", n, (double)n);
}
