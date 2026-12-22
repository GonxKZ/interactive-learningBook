#include <limits.h>
#include <stdio.h>

int main(void) {
    unsigned grande = UINT_MAX;
    printf("el mayor:   %u\n", grande);
    printf("uno más:    %u\n", grande + 1);
    printf("0 menos 1:  %u\n", 0u - 1u);

    unsigned a = 4000000000u;
    unsigned b = 1000000000u;
    unsigned suma = a + b;
    printf("suma:       %u\n", suma);
    if (suma < a) {
        printf("la suma no cabía\n");
    }
}
