#include <limits.h>
#include <stdio.h>

int media(int a, int b) {
    // Bien en papel; mal si a + b no cabe en un int.
    return (a + b) / 2;
}

int main(void) {
    printf("%d\n", media(INT_MAX, INT_MAX - 2));
    return 0;
}
