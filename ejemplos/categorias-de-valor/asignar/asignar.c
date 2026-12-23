#include <stdio.h>

int main(void) {
    int a = 1, b = 2;
    ++a = 5;
    (a > b ? a : b) = 7;
    (a = b) = 9;
    printf("%d %d\n", a, b);
}
