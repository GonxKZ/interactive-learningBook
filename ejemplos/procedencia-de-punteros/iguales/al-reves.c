#include <stdio.h>
#include <string.h>

int x = 1, y = 2;

int main(void) {
    int *p = &x + 1;
    int *q = &y;
    printf("mismos bytes: %d, p == q: %d\n", memcmp(&p, &q, sizeof p) == 0, p == q);
}
