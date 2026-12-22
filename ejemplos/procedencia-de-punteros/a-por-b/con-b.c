#include <stdint.h>
#include <stdio.h>

int y = 2, x = 1;

int main(void) {
    uintptr_t a = (uintptr_t)(&x + 1);
    uintptr_t b = (uintptr_t)&y;
    if (a == b) {
        int *p = (int *)b;
        *p = 11;
        printf("y=%d *p=%d\n", y, *p);
    } else {
        puts("no son vecinos");
    }
}
