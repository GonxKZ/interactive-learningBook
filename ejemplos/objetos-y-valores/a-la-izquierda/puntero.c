#include <stdio.h>

int main(void) {
    int a = 5, b = 3;
    int j = 0, k = 0;
    *(a > b ? &j : &k) = 10;
    printf("j = %d, k = %d\n", j, k);
}
