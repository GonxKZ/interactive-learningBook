#include <stdio.h>
#include <string.h>

int main(void) {
    // region: comparar
    int a = 1;
    int b = 256;
    printf("a < b da %d\n", a < b);
    printf("memcmp(&a, &b) < 0 da %d\n", memcmp(&a, &b, sizeof a) < 0);
    // endregion
}
