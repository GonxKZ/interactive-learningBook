#include <stdio.h>

int main(void) {
    unsigned u = 0b00010110;
    printf("22 << 3 = %u\n", u << 3);
    printf("22 >> 2 = %u\n", u >> 2);

    int x = -7;
    printf("-7 >> 1 = %d\n", x >> 1);
    printf("-7 / 2  = %d\n", x / 2);
}
