#include <stdio.h>

int main(void) {
    unsigned _BitInt(4) x = 0;
    for (int i = 0; i < 20; i++) {
        printf("%u ", (unsigned)x);
        x = x + 1;
    }
    printf("\n");
}
