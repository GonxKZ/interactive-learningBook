#include <stdio.h>

int main(void) {
    const int *p = (const int *)0xffffffff81000000;
    printf("voy a leer en %p\n", (const void *)p);
    fflush(stdout);
    printf("hay un %d\n", *p);
    return 0;
}
