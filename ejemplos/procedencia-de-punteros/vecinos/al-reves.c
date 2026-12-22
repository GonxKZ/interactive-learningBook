#include <stdio.h>
#include <string.h>

int x = 1, y = 2;

int main(void) {
    int *p = &x + 1;
    int *q = &y;
    if (memcmp(&p, &q, sizeof p) == 0) {
        *p = 11;
        printf("y=%d *p=%d *q=%d\n", y, *p, *q);
    } else {
        puts("no son vecinos");
    }
}
