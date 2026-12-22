#include <stdio.h>

int main(void) {
    int x = 1;
    int *exterior = &x;
    {
        int x = 2;
        *exterior += 100;
        printf("dentro: x = %d, *exterior = %d\n", x, *exterior);
    }
    printf("fuera:  x = %d\n", x);
}
