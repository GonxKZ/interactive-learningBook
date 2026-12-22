#include <stdio.h>

int main(void) {
    int x = 3;
    int y = 8;
    int *p = &x;
    *p = 50;
    p = &y;
    *p = 1;
    printf("x = %d, y = %d\n", x, y);
}
